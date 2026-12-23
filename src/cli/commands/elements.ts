import { parseArgs, CliUsageError } from '../args.js';
import { printJson, readJsonInput } from '../util.js';
import { prepareElement, prepareElementUpdate } from '../../core/normalize.js';
import {
  batchCreateElementsStrict,
  updateElementStrict,
  deleteElementStrict,
  getElementStrict,
  getElements,
  searchElements,
  getCanvasSelection
} from '../../core/canvas-client.js';
import { notFoundMessage } from '../../core/label-ids.js';
import { ensureCanvasRunning } from '../../core/spawn.js';
import { ServerElement } from '../../types.js';

// apply: primary mutation command — {create:[], update:[], delete:[]} in one
// invocation; a bare JSON array is shorthand for {create: [...]}.
function normalizePatchUpdate(update: any): { id: string; updates: Record<string, unknown> } {
  if (!update || typeof update !== 'object' || Array.isArray(update)) {
    throw new CliUsageError('Every update entry must be an object with an "id"');
  }
  if (!update.id) throw new CliUsageError('Every update entry needs an "id"');

  const { id, set, ...rest } = update;
  if (set === undefined) {
    return { id, updates: rest };
  }
  if (!set || typeof set !== 'object' || Array.isArray(set)) {
    throw new CliUsageError('Update entry "set" must be an object');
  }
  if (Object.keys(rest).length > 0) {
    throw new CliUsageError('Use either direct update fields or "set", not both');
  }
  return { id, updates: set };
}

// The first id a patch deletes or updates that will not be there when its turn comes, as an error
// message, or undefined. Deletes run first and take a shape's bound label along (T-025).
function missingFromPatch(
  elements: ServerElement[],
  deletes: string[],
  creates: ServerElement[],
  updates: { id: string }[]
): string | undefined {
  const present = new Set(elements.map(el => el.id));
  const unknown = deletes.find(id => !present.has(id));
  if (unknown !== undefined) return notFoundMessage(unknown, elements);

  const deleted = new Set(deletes);
  const left = elements.filter(el => !deleted.has(el.id) && !(el.containerId && deleted.has(el.containerId)));
  const after = new Set([...left, ...creates].map(el => el.id));
  const gone = updates.find(({ id }) => !after.has(id));
  return gone && notFoundMessage(gone.id, [...left, ...creates]);
}

// `getElementStrict`, whose error names the shape to use when the id is an exported label's.
async function getNamedElement(id: string): Promise<ServerElement> {
  try {
    return await getElementStrict(id);
  } catch (error) {
    const message = notFoundMessage(id, await getElements());
    throw message.includes('It is the label of') ? new Error(message) : error;
  }
}

export async function apply(argv: string[]): Promise<void> {
  const { positionals } = parseArgs(argv, {});
  const input = await readJsonInput(positionals[0], 'patch');

  const patch: { create?: any[]; update?: any[]; delete?: string[] } =
    Array.isArray(input) ? { create: input } : input;

  if (!patch.create?.length && !patch.update?.length && !patch.delete?.length) {
    throw new CliUsageError('Patch has no create/update/delete operations');
  }

  // Read whole before anything is sent: a bad entry or an unknown id stops the patch with the
  // canvas as it was, where it used to stop halfway through (T-033).
  const updates = (patch.update ?? []).map(normalizePatchUpdate);
  const prepared = (patch.create ?? []).map(el => prepareElement(el));

  await ensureCanvasRunning();
  if (updates.length > 0 || patch.delete?.length) {
    const missing = missingFromPatch(await getElements(), patch.delete ?? [], prepared, updates);
    if (missing) throw new Error(`${missing}\nNothing was applied.`);
  }

  // Delete first (T-022): a patch that deletes ids and re-creates them is a replace, and running
  // create first made the delete remove the new elements, silently.
  const deleted = await deleteAll(patch.delete || []);

  let created: ServerElement[] = [];
  if (prepared.length > 0) {
    created = await batchCreateElementsStrict(prepared);
  }

  const updated: ServerElement[] = [];
  if (updates.length > 0) {
    const byId = new Map((await getElements()).map(element => [element.id, element]));
    for (const { id, updates: set } of updates) {
      const element = await updateElementStrict(prepareElementUpdate(id, set, byId.get(id)));
      byId.set(id, element);
      updated.push(element);
    }
  }

  printJson({
    success: true,
    created: created.length,
    updated: updated.length,
    deleted: deleted.length,
    elements: created
  });
}

// add: batch create (alias for apply with a bare array); --one '<json>' for a
// single element without wrapping it in [].
export async function add(argv: string[]): Promise<void> {
  const { positionals, flags } = parseArgs(argv, { one: { takesValue: true } });

  let elements: any[];
  if (typeof flags.one === 'string') {
    try {
      elements = [JSON.parse(flags.one)];
    } catch (error) {
      throw new CliUsageError(`Invalid JSON in --one: ${(error as Error).message}`);
    }
  } else {
    const input = await readJsonInput(positionals[0], 'elements');
    elements = Array.isArray(input) ? input : [input];
  }

  await ensureCanvasRunning();
  const created = await batchCreateElementsStrict(elements.map(el => prepareElement(el)));
  printJson({ success: true, count: created.length, elements: created });
}

export async function update(argv: string[]): Promise<void> {
  const { positionals, flags } = parseArgs(argv, { set: { takesValue: true } });
  const id = positionals[0];
  if (!id) throw new CliUsageError('Usage: update <id> --set \'{"backgroundColor": "#ffc9c9"}\'');

  let updates: Record<string, unknown>;
  if (typeof flags.set === 'string') {
    try {
      updates = JSON.parse(flags.set);
    } catch (error) {
      throw new CliUsageError(`Invalid JSON in --set: ${(error as Error).message}`);
    }
  } else {
    updates = await readJsonInput(positionals[1], 'updates');
  }

  await ensureCanvasRunning();
  // Fetch the real element so text→label conversion skips text elements and
  // a restyle keeps the label it already has
  const existing = await getNamedElement(id);
  const element = await updateElementStrict(prepareElementUpdate(id, updates, existing));
  printJson({ success: true, element });
}

export async function del(argv: string[]): Promise<void> {
  const { positionals } = parseArgs(argv, {});
  if (positionals.length === 0) throw new CliUsageError('Usage: delete <id> [<id> ...]');

  await ensureCanvasRunning();
  const deleted = await deleteAll(positionals);
  printJson({ success: true, deleted, count: deleted.length });
}

// Deletes each id in turn. The server removes a shape's bound label with it (T-025) and says so,
// so a label named later in the same list is already gone: skip it rather than fail on its 404.
// Returns every id removed, labels included.
async function deleteAll(ids: string[]): Promise<string[]> {
  const deleted: string[] = [];
  for (const id of ids) {
    if (deleted.includes(id)) continue;
    const response = await deleteElementStrict(id);
    deleted.push(...(response.deleted?.length ? response.deleted : [id]));
  }
  return deleted;
}

export async function get(argv: string[]): Promise<void> {
  const { positionals } = parseArgs(argv, {});
  const id = positionals[0];
  if (!id) throw new CliUsageError('Usage: get <id>');

  await ensureCanvasRunning();
  printJson(await getNamedElement(id));
}

export async function selection(_argv: string[]): Promise<void> {
  await ensureCanvasRunning();
  const selectedElementIds = await getCanvasSelection();
  printJson({
    success: true,
    selectedElementIds,
    count: selectedElementIds.length
  });
}

// Coerce "true"/"false"/numeric strings so --filter locked=true works against
// real element values (the server search endpoint only compares raw strings).
function coerce(value: string): unknown {
  if (value === 'true') return true;
  if (value === 'false') return false;
  if (value === 'null') return null;
  if (value.trim() !== '' && !Number.isNaN(Number(value))) return Number(value);
  return value;
}

function lookupPath(obj: any, dotPath: string): unknown {
  return dotPath.split('.').reduce((acc, key) => (acc == null ? acc : acc[key]), obj);
}

export async function query(argv: string[]): Promise<void> {
  const { flags } = parseArgs(argv, {
    type: { takesValue: true },
    bbox: { takesValue: true },
    filter: { takesValue: true, repeatable: true },
    'filter-json': { takesValue: true }
  });

  await ensureCanvasRunning();

  // type + bbox filter server-side via the search endpoint
  const queryParams = new URLSearchParams();
  if (typeof flags.type === 'string') queryParams.set('type', flags.type);
  if (typeof flags.bbox === 'string') {
    const parts = flags.bbox.split(',').map(s => Number(s.trim()));
    if (parts.length !== 4 || parts.some(Number.isNaN)) {
      throw new CliUsageError('--bbox expects "x_min,y_min,x_max,y_max"');
    }
    const [xMin, yMin, xMax, yMax] = parts as [number, number, number, number];
    queryParams.set('x_min', String(xMin));
    queryParams.set('y_min', String(yMin));
    queryParams.set('x_max', String(xMax));
    queryParams.set('y_max', String(yMax));
  }

  let results = queryParams.size > 0
    ? await searchElements(queryParams)
    : await getElements();

  // key=value / nested / typed predicates filter client-side. Each k=v pair
  // matches on the coerced value (`locked=true` → boolean) OR the raw string
  // (`id=123` must still find id: "123").
  const predicates: Array<(el: ServerElement) => boolean> = [];
  for (const pair of (flags.filter as string[] | undefined) || []) {
    const eq = pair.indexOf('=');
    if (eq === -1) throw new CliUsageError(`--filter expects key=value, got "${pair}"`);
    const key = pair.slice(0, eq);
    const raw = pair.slice(eq + 1);
    const coerced = coerce(raw);
    predicates.push(el => {
      const actual = lookupPath(el, key);
      if (Array.isArray(actual)) {
        return actual.includes(raw) || actual.includes(coerced as never);
      }
      return actual === coerced || actual === raw;
    });
  }
  if (typeof flags['filter-json'] === 'string') {
    let obj: Record<string, unknown>;
    try {
      obj = JSON.parse(flags['filter-json']);
    } catch (error) {
      throw new CliUsageError(`Invalid JSON in --filter-json: ${(error as Error).message}`);
    }
    for (const [key, expected] of Object.entries(obj)) {
      predicates.push(el => {
        const actual = lookupPath(el, key);
        if (Array.isArray(actual)) return actual.includes(expected as never);
        return actual === expected;
      });
    }
  }

  if (predicates.length > 0) {
    results = results.filter(el => predicates.every(matches => matches(el)));
  }

  printJson(results);
}
