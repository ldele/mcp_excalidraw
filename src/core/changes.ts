import {
  ServerElement,
  ChangeRecord,
  ChangeOrigin,
  ExcalidrawElementType,
  DEFAULT_FONT_FAMILY,
  DEFAULT_STROKE_COLOR
} from '../types.js';
import { Box, boxOf, isUnsizedText, normalizePoints } from './box.js';
import { MarkIntent, markIntent, intentOfColor, legendElementIds } from './markup-intent.js';
import { isApprovalId, isFilled, approvalBoxHolding, screenOfApprovalBox } from './approval.js';

// Box geometry lives in box.ts; re-exported because the reading and the tests import it from here.
export { boxOf, isUnsizedText } from './box.js';
export type { Box } from './box.js';

// ─── Canonical form ────────────────────────────────────────────
//
// Comparing raw elements does not work. Excalidraw renormalizes whatever the
// agent writes: a shape's `label` becomes a separate bound text child, an
// arrow's `start`/`end` become `startBinding`/`endBinding`, and `seed`,
// `versionNonce` and `updated` churn on every internal touch. Diffing raw
// fields would report Excalidraw's own bookkeeping as human design edits.
//
// So every comparison runs over a canonical projection: the properties a
// designer can actually perceive, resolved to one shape regardless of which
// representation produced them.

export interface CanonicalElement {
  [field: string]: unknown;
}

// Bound text children are not tracked in their own right — their content is
// reported as their container's label, so editing a button's caption reads as
// "the button changed", not "an unrelated text element changed".
export function isChangeTracked(el: ServerElement): boolean {
  return !(el.type === 'text' && !!el.containerId);
}

// What a text element says, as its author wrote it. The editor wraps a label
// to the width of its shape and keeps the result in `text` ("Dismis\ns"); the
// words themselves stay in `originalText`. Wrapping is layout, so every label
// is read from `originalText` when the element has one: a label the tab
// re-wrapped is the same label, and the reading prints it on one line (T-010).
export function writtenText(el: ServerElement): string {
  const original = el.originalText;
  const text = typeof original === 'string' && original.trim() ? original : (el.text || '');
  return text.trim();
}

// containerId → text of the bound child, so resolving labels across a whole
// scene stays linear instead of rescanning the context for every element.
export function buildBoundLabelIndex(context: Map<string, ServerElement>): Map<string, string> {
  const index = new Map<string, string>();
  for (const el of context.values()) {
    if (el.type !== 'text' || !el.containerId) continue;
    const text = writtenText(el);
    if (text) index.set(el.containerId, text);
  }
  return index;
}

// The visible text of an element, wherever it happens to live: its own text,
// the agent-format `label`, or a bound text child pointing back at it. A frame's
// is its name, which the editor draws above it at any zoom (ADR-003): renaming a
// frame is then a label change, and a screen drawn as a frame is named by it.
export function effectiveLabel(
  el: ServerElement,
  context: Map<string, ServerElement>,
  boundLabels?: Map<string, string>
): string | undefined {
  if (el.type === 'frame' && typeof el.name === 'string' && el.name.trim()) return el.name.trim();

  const own = el.type === 'text' ? writtenText(el) : el.label?.text;
  if (typeof own === 'string' && own.trim()) return own.trim();

  if (boundLabels) return boundLabels.get(el.id);

  for (const other of context.values()) {
    if (other.type === 'text' && other.containerId === el.id) {
      const text = writtenText(other);
      if (text) return text;
    }
  }
  return undefined;
}

function bindingTarget(binding: unknown, ref: unknown): string | null {
  const fromBinding = (binding as any)?.elementId;
  if (typeof fromBinding === 'string') return fromBinding;
  const fromRef = (ref as any)?.id;
  return typeof fromRef === 'string' ? fromRef : null;
}

// A path as the page stores it: its first point the origin, (x, y) where that point is. The editor
// re-bases a line or an arrow this way on load, moving x and y by the first point, so an agent's
// path whose first point was elsewhere came back from the first sync as "moved, path reshaped, by
// human" though nobody touched it (T-031). Compared re-based, the echo is no edit.
function rebasedPath(
  x: number,
  y: number,
  points: [number, number][] | null
): { x: number; y: number; points: [number, number][] | null } {
  // Rounded as the points are, so the page's sum and the agent's land on one value.
  const round = (n: number): number => Math.round(n * 10) / 10;
  const first = points?.[0];
  if (!points || !first) return { x: round(x), y: round(y), points };
  const [dx, dy] = first;
  return {
    x: round(x + dx),
    y: round(y + dy),
    points: points.map(([px, py]) => [round(px - dx), round(py - dy)] as [number, number])
  };
}

export function canonicalizeElement(
  el: ServerElement,
  context: Map<string, ServerElement>,
  boundLabels?: Map<string, string>
): CanonicalElement {
  const anyEl = el as any;
  // Excalidraw measures a text element's box from its content and font on
  // first render, overwriting whatever width/height the author supplied. That
  // is a hint being corrected, not a resize anyone performed, so text metrics
  // are outside what a designer can be said to have changed.
  const isText = el.type === 'text';
  // An arrow, line or stroke is its `points`; width and height are the box
  // those points span, which the server never stores for an arrow it routed
  // and the editor always sends. Comparing them reported every bound arrow as
  // "resized 0x0 to 284x62" on the first sync (T-007). The path is compared
  // through `points` below, so a real reshaping is still seen.
  const isPath = el.type === 'arrow' || el.type === 'line' || el.type === 'freedraw';
  const sized = !isText && !isPath;
  const path = isPath ? rebasedPath(el.x, el.y, normalizePoints(anyEl.points)) : null;
  return {
    type: el.type,
    x: path ? path.x : el.x,
    y: path ? path.y : el.y,
    width: sized ? (el.width ?? 0) : null,
    height: sized ? (el.height ?? 0) : null,
    angle: el.angle ?? 0,
    points: path ? path.points : normalizePoints(anyEl.points),
    strokeColor: el.strokeColor ?? null,
    backgroundColor: el.backgroundColor ?? null,
    fillStyle: el.fillStyle ?? null,
    strokeWidth: el.strokeWidth ?? null,
    strokeStyle: el.strokeStyle ?? null,
    roughness: el.roughness ?? null,
    opacity: el.opacity ?? null,
    roundness: anyEl.roundness?.type ?? null,
    label: effectiveLabel(el, context, boundLabels) ?? null,
    // Only text has a font. The editor drops these keys from any other element, so a shape the
    // agent drew with one came back from the first sync as "text styling changed, by human"
    // (T-026). A label's typography lives on its bound text, not on the shape.
    fontSize: isText ? (anyEl.fontSize ?? null) : null,
    fontFamily: isText ? (anyEl.fontFamily ?? null) : null,
    textAlign: isText ? (anyEl.textAlign ?? null) : null,
    containerId: el.containerId ?? null,
    groupIds: [...(el.groupIds ?? [])].sort(),
    frameId: el.frameId ?? null,
    startTarget: bindingTarget(anyEl.startBinding, anyEl.start),
    endTarget: bindingTarget(anyEl.endBinding, anyEl.end),
    startArrowhead: anyEl.startArrowhead ?? null,
    // Unset on an arrow means the head the editor draws; `null` means the
    // author took it off. Only an arrow has that default — a line has none.
    endArrowhead: anyEl.endArrowhead === undefined && el.type === 'arrow' ? 'arrow' : (anyEl.endArrowhead ?? null),
    locked: el.locked ?? false,
    link: el.link ?? null
  };
}

// Sub-pixel deltas are float noise from Excalidraw's own maths, not an edit.
const NUMERIC_TOLERANCE = 0.5;

// The room the editor leaves around a bound label, and the smallest box it
// allows a shape around a label of a given size
// (computeContainerDimensionForBoundText, @excalidraw/excalidraw 0.18).
const BOUND_TEXT_PADDING = 5;
function smallestBoxAround(labelDimension: number, containerType: string): number {
  const inner = Math.ceil(labelDimension) + BOUND_TEXT_PADDING * 2;
  if (containerType === 'ellipse') return Math.round((inner / Math.SQRT2) * 2);
  if (containerType === 'diamond') return 2 * inner;
  return inner;
}

// True when `after` is `before` grown by the editor to fit its label: same
// place, neither side smaller, and each side that changed is now exactly the
// smallest the editor allows around the label's measured box. The editor does
// this on its own the first time it lays a label out, to a shape drawn too
// short for it — ten of eleven "edits by human" on a wireframe a person had
// only looked at (T-010). A person dragging a shape to that exact size cannot
// be told apart, and changes nothing a designer would see.
export function grewToFitLabel(
  before: ServerElement,
  after: ServerElement,
  boundText: ServerElement | undefined
): boolean {
  if (!boundText || boundText.type !== 'text') return false;
  if (!['rectangle', 'ellipse', 'diamond'].includes(after.type)) return false;
  if (Math.abs((after.x ?? 0) - (before.x ?? 0)) >= NUMERIC_TOLERANCE) return false;
  if (Math.abs((after.y ?? 0) - (before.y ?? 0)) >= NUMERIC_TOLERANCE) return false;

  let grew = false;
  for (const side of ['width', 'height'] as const) {
    const was = before[side] ?? 0;
    const is = after[side] ?? 0;
    if (Math.abs(is - was) < NUMERIC_TOLERANCE) continue;
    const label = boundText[side];
    if (is < was || typeof label !== 'number') return false;
    if (Math.abs(is - smallestBoxAround(label, after.type)) > 1) return false;
    grew = true;
  }
  return grew;
}

// The size the editor gives text with none; the export and boxOf use the same.
const DEFAULT_FONT_SIZE = 20;

// Style properties the editor fills in when the author left them unset, and
// the value it fills them with. An unset property *renders as* this value, so
// a designer cannot perceive the difference — and the first sync after someone
// opens the canvas in a browser echoes the whole scene back with every one of
// them populated.
//
// Without this, that echo reads as an edit to every element, each gets
// restamped `origin: "human"`, and two things break at once: the change report
// offers normalization as the human's design feedback, and `readWireframe`
// sees no `agent` element left, concludes the origin signal is meaningless,
// and switches markup detection off entirely. Found by the first human markup
// round (ROADMAP PR 1) — no fixture could catch it, because fixtures never
// pass through a browser.
//
// `strokeColor` and `fontFamily` were added on 2026-10-07 (T-012): a shape drawn
// with no stroke colour and text drawn with no font both came back from the
// first sync as edits by human. Keep `fontFamily` equal to DEFAULT_FONT_FAMILY
// in types.ts — export writes that value for an unset font, so the file, the
// canvas and this table agree on what "unset" looks like. `fontSize` followed on 2026-12-23
// (T-032): text drawn with no size came back as 20 and read as a person's markup.
const EDITOR_DEFAULTS: Record<string, unknown> = {
  fillStyle: 'solid',
  strokeStyle: 'solid',
  strokeWidth: 2,
  roughness: 1,
  opacity: 100,
  textAlign: 'left',
  backgroundColor: 'transparent',
  strokeColor: DEFAULT_STROKE_COLOR,
  fontFamily: DEFAULT_FONT_FAMILY,
  fontSize: DEFAULT_FONT_SIZE
};

// Equality for one canonical field. Unset on one side and the editor's own
// default on the other is not a change; unset against any *other* value still
// is, so a human filling a shape red is still reported.
function fieldsEqual(field: string, a: unknown, b: unknown): boolean {
  if (valuesEqual(a, b)) return true;
  if (!(field in EDITOR_DEFAULTS)) return false;
  const filled = EDITOR_DEFAULTS[field];
  if (a == null) return valuesEqual(b, filled);
  if (b == null) return valuesEqual(a, filled);
  return false;
}

function valuesEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  // null and undefined both mean "unset" across the REST/WS boundary
  if (a == null || b == null) return a == null && b == null;
  if (typeof a === 'number' && typeof b === 'number') {
    return Math.abs(a - b) < NUMERIC_TOLERANCE;
  }
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, i) => valuesEqual(item, b[i]));
  }
  if (typeof a === 'object' && typeof b === 'object') {
    const keys = new Set([...Object.keys(a as object), ...Object.keys(b as object)]);
    for (const key of keys) {
      if (!valuesEqual((a as any)[key], (b as any)[key])) return false;
    }
    return true;
  }
  return false;
}

export interface FieldDelta {
  before: Record<string, unknown>;
  after: Record<string, unknown>;
}

// Compare two canonical projections. Returns null when nothing a designer
// would notice has changed.
export function diffCanonical(
  before: CanonicalElement,
  after: CanonicalElement
): FieldDelta | null {
  const beforeDelta: Record<string, unknown> = {};
  const afterDelta: Record<string, unknown> = {};
  let changed = false;

  const fields = new Set([...Object.keys(before), ...Object.keys(after)]);
  for (const field of fields) {
    if (field === 'type') continue;
    if (fieldsEqual(field, before[field], after[field])) continue;
    beforeDelta[field] = before[field];
    afterDelta[field] = after[field];
    changed = true;
  }

  if (!changed) return null;

  // A delta has to be self-describing: reporting "moved down 60px" needs the
  // x that did not move, and "resized" needs the width that stayed put.
  // Without the companion, the report renders an em-dash where a number
  // belongs.
  for (const pair of [['x', 'y'], ['width', 'height']]) {
    if (!pair.some(field => field in afterDelta)) continue;
    for (const field of pair) {
      if (field in afterDelta) continue;
      beforeDelta[field] = before[field];
      afterDelta[field] = after[field];
    }
  }

  return { before: beforeDelta, after: afterDelta };
}

// ─── Labels for display ────────────────────────────────────────

export function buildContext(allElements: ServerElement[]): Map<string, ServerElement> {
  return new Map(allElements.map(el => [el.id, el]));
}

function truncate(text: string, max: number): string {
  const flat = text.replace(/\s+/g, ' ').trim();
  return flat.length <= max ? flat : `${flat.slice(0, max - 1)}…`;
}

function describeElement(
  el: ServerElement | undefined,
  id: string,
  context: Map<string, ServerElement>,
  fallbackType?: ExcalidrawElementType,
  fallbackLabel?: string
): string {
  const type = el?.type ?? fallbackType ?? 'element';
  const label = (el ? effectiveLabel(el, context) : undefined) ?? fallbackLabel;
  const quoted = label ? ` "${truncate(label, 60)}"` : '';
  return `[${id}] ${type}${quoted}`;
}

// ─── Annotation attribution ────────────────────────────────────
//
// The point of the review loop: when a human scribbles "make this primary"
// next to a button, the agent should receive that as feedback *on the button*,
// not as an orphan text element at (420, 300).

// Beyond this many pixels a nearby note is probably about something else.
const ANNOTATION_RADIUS = 260;
// Fraction of a candidate's area that must fall inside a circled/boxed
// annotation before we call it "encloses".
const ENCLOSE_RATIO = 0.6;

export type AnnotationRelation = 'points-at' | 'encloses' | 'inside' | 'near';

export interface AnnotationLink {
  targetId: string;
  relation: AnnotationRelation;
  distance: number;
}

function centerOf(box: Box): { x: number; y: number } {
  return { x: box.x + box.w / 2, y: box.y + box.h / 2 };
}

function containsPoint(box: Box, x: number, y: number): boolean {
  return x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
}

function intersectionArea(a: Box, b: Box): number {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
}

// Shortest gap between two boxes (0 when they touch or overlap).
function edgeDistance(a: Box, b: Box): number {
  const dx = Math.max(0, Math.max(a.x - (b.x + b.w), b.x - (a.x + a.w)));
  const dy = Math.max(0, Math.max(a.y - (b.y + b.h), b.y - (a.y + a.h)));
  return Math.round(Math.hypot(dx, dy));
}

// The classic markup vocabulary: a sticky note, a scribble, a circle round
// something, an arrow pointing at it. A new *filled* rectangle is more likely
// a new wireframe element than a comment, so it is not attributed.
export function looksLikeAnnotation(el: ServerElement): boolean {
  if (el.type === 'text') return !el.containerId;
  if (el.type === 'freedraw' || el.type === 'arrow' || el.type === 'line') return true;
  if (el.type === 'ellipse' || el.type === 'rectangle' || el.type === 'diamond') {
    const bg = el.backgroundColor;
    return !bg || bg === 'transparent';
  }
  return false;
}

// Elements that hold other elements: screen frames, cards, background zones.
// They are structure, not subject matter — a note *beside* a big panel is
// almost always about something inside it, so containers are only ever
// attributed to when the annotation sits on or encircles them, never merely
// because they happen to be the closest edge.
export function findContainers(candidates: ServerElement[]): Set<string> {
  const boxes = candidates.map(el => ({ id: el.id, box: boxOf(el) }));
  // A frame is a screen (ADR-003) however little is in it: a ring round one with a single button is
  // about the screen, not the button.
  const containers = new Set(candidates.filter(el => el.type === 'frame').map(el => el.id));

  for (const outer of boxes) {
    if (containers.has(outer.id)) continue;
    let held = 0;
    for (const inner of boxes) {
      if (inner.id === outer.id) continue;
      const center = centerOf(inner.box);
      if (containsPoint(outer.box, center.x, center.y)) held++;
      if (held >= 2) {
        containers.add(outer.id);
        break;
      }
    }
  }

  return containers;
}

// Once Excalidraw has expanded a shape's agent-format `label` into a bound text
// child, the stored `label` is a second source of truth for the same string.
// Leaving it means every later client load expands it again into another
// duplicate child — 10 shapes across 4 tab loads produced 40 stray text elements
// on 2026-08-07.
//
// The frontend never echoes `label` back, so "the incoming element carries no
// label, but the incoming scene has a bound child pointing at it" is exactly the
// moment the stored label became redundant. Pure so the sync handler's decision
// is testable without a live server.
export function boundChildSupersedesLabel(
  incomingHasLabel: boolean,
  elementId: string,
  incomingBoundLabels: Map<string, string>
): boolean {
  return !incomingHasLabel && incomingBoundLabels.has(elementId);
}

// Find what a human's annotation is talking about.
export function attributeAnnotation(
  annotation: ServerElement,
  candidates: ServerElement[],
  containerIds: Set<string> = findContainers(candidates)
): AnnotationLink | null {
  const anyEl = annotation as any;
  // An arrow bound to a shape names its target outright — trust it.
  const bindings = [
    bindingTarget(anyEl.endBinding, anyEl.end),
    bindingTarget(anyEl.startBinding, anyEl.start)
  ].filter((id): id is string => typeof id === 'string');
  for (const boundId of bindings) {
    if (candidates.some(c => c.id === boundId)) {
      return { targetId: boundId, relation: 'points-at', distance: 0 };
    }
  }

  const annotationBox = boxOf(annotation);
  const annotationCenter = centerOf(annotationBox);

  let enclosed: AnnotationLink | null = null;
  let enclosedContainer: AnnotationLink | null = null;
  let inside: AnnotationLink | null = null;
  let onContainer: AnnotationLink | null = null;
  let nearest: AnnotationLink | null = null;
  let nearestConnector: AnnotationLink | null = null;
  let enclosedArea = Infinity;
  let enclosedContainerArea = 0;
  let insideArea = Infinity;
  let containerArea = Infinity;

  for (const candidate of candidates) {
    if (candidate.id === annotation.id) continue;
    const candidateBox = boxOf(candidate);
    const candidateArea = candidateBox.w * candidateBox.h;
    if (candidateArea <= 0) continue;

    // An arrow's bounding box is a large diagonal region sweeping mostly empty
    // space, so it collects proximity matches it has nothing to do with.
    // Connectors are held back as a last resort behind every real shape.
    const isConnector = candidate.type === 'arrow' || candidate.type === 'line';
    if (isConnector) {
      const connectorGap = edgeDistance(annotationBox, candidateBox);
      if (connectorGap <= ANNOTATION_RADIUS &&
          (!nearestConnector || connectorGap < nearestConnector.distance)) {
        nearestConnector = { targetId: candidate.id, relation: 'near', distance: connectorGap };
      }
      continue;
    }

    const isContainer = containerIds.has(candidate.id);

    // Circled / boxed: most of the candidate sits inside the annotation. A ring round a whole
    // container (a screen, a card) is about that container, the largest one it holds: a person who
    // loops a screen means the screen, not the smallest thing in it (KI-10, PR 1 round 1).
    // Otherwise it is about the smallest component it holds, as a ring round one button is.
    if (annotationBox.w > 0 && annotationBox.h > 0) {
      const covered = intersectionArea(annotationBox, candidateBox) / candidateArea;
      if (covered >= ENCLOSE_RATIO) {
        if (isContainer) {
          if (candidateArea > enclosedContainerArea) {
            enclosedContainer = { targetId: candidate.id, relation: 'encloses', distance: 0 };
            enclosedContainerArea = candidateArea;
          }
        } else if (candidateArea < enclosedArea) {
          enclosed = { targetId: candidate.id, relation: 'encloses', distance: 0 };
          enclosedArea = candidateArea;
        }
      }
    }

    // Written on top of: the note's centre lands within the candidate.
    // Smallest wins, so a note on a card beats the screen frame holding it.
    if (containsPoint(candidateBox, annotationCenter.x, annotationCenter.y)) {
      if (isContainer) {
        if (candidateArea < containerArea) {
          onContainer = { targetId: candidate.id, relation: 'inside', distance: 0 };
          containerArea = candidateArea;
        }
      } else if (candidateArea < insideArea) {
        inside = { targetId: candidate.id, relation: 'inside', distance: 0 };
        insideArea = candidateArea;
      }
    }

    if (isContainer) continue;

    const gap = edgeDistance(annotationBox, candidateBox);
    if (gap <= ANNOTATION_RADIUS && (!nearest || gap < nearest.distance)) {
      nearest = { targetId: candidate.id, relation: 'near', distance: gap };
    }
  }

  // A concrete component always beats the panel it sits on: a note dropped in
  // the whitespace of a screen is about the control it is next to, and only
  // falls back to a connector, then to "sits on <screen>", when nothing
  // specific is in reach.
  return enclosedContainer ?? enclosed ?? inside ?? nearest ?? nearestConnector ?? onContainer;
}

// Elements an annotation can be *about*: real scene content, not the markup
// that just arrived and not the bound text children that belong to a shape.
function annotationTargets(allElements: ServerElement[], excludeIds: Set<string>): ServerElement[] {
  return allElements.filter(el => {
    if (excludeIds.has(el.id)) return false;
    if (el.type === 'text' && el.containerId) return false;
    const box = boxOf(el);
    return box.w > 0 && box.h > 0;
  });
}

// ─── Phrasing an update ────────────────────────────────────────

function formatNumber(value: unknown): string {
  return typeof value === 'number' ? String(Math.round(value)) : String(value ?? '—');
}

function pointCount(value: unknown): number {
  return Array.isArray(value) ? value.length : 0;
}

// Turn a canonical delta into the sentences a designer would use.
export function describeFieldDelta(delta: FieldDelta): string[] {
  const { before, after } = delta;
  const phrases: string[] = [];
  const touched = new Set([...Object.keys(before), ...Object.keys(after)]);

  if (touched.has('x') || touched.has('y')) {
    const fromX = (before.x as number) ?? (after.x as number) ?? 0;
    const fromY = (before.y as number) ?? (after.y as number) ?? 0;
    const toX = (after.x as number) ?? fromX;
    const toY = (after.y as number) ?? fromY;
    const dx = toX - fromX;
    const dy = toY - fromY;
    const moves: string[] = [];
    if (Math.abs(dx) >= 1) moves.push(`${dx > 0 ? 'right' : 'left'} ${Math.abs(Math.round(dx))}px`);
    if (Math.abs(dy) >= 1) moves.push(`${dy > 0 ? 'down' : 'up'} ${Math.abs(Math.round(dy))}px`);
    if (moves.length > 0) {
      phrases.push(
        `moved ${moves.join(', ')} — (${formatNumber(fromX)}, ${formatNumber(fromY)}) → ` +
        `(${formatNumber(toX)}, ${formatNumber(toY)})`
      );
    }
  }

  if (touched.has('width') || touched.has('height')) {
    const fromW = formatNumber(before.width ?? after.width);
    const fromH = formatNumber(before.height ?? after.height);
    const toW = formatNumber(after.width ?? before.width);
    const toH = formatNumber(after.height ?? before.height);
    phrases.push(`resized ${fromW}x${fromH} → ${toW}x${toH}`);
  }

  if (touched.has('label')) {
    const from = before.label as string | null | undefined;
    const to = after.label as string | null | undefined;
    if (!from && to) phrases.push(`labelled "${truncate(to, 60)}"`);
    else if (from && !to) phrases.push(`label removed (was "${truncate(from, 40)}")`);
    else phrases.push(`text "${truncate(from ?? '', 40)}" → "${truncate(to ?? '', 40)}"`);
  }

  if (touched.has('backgroundColor')) {
    phrases.push(`background ${before.backgroundColor ?? 'unset'} → ${after.backgroundColor ?? 'unset'}`);
  }
  if (touched.has('strokeColor')) {
    phrases.push(`stroke ${before.strokeColor ?? 'unset'} → ${after.strokeColor ?? 'unset'}`);
  }
  if (touched.has('strokeStyle') || touched.has('strokeWidth') || touched.has('fillStyle') ||
      touched.has('roughness') || touched.has('roundness')) {
    phrases.push('restyled (stroke / fill properties)');
  }
  if (touched.has('fontSize')) {
    phrases.push(`font size ${formatNumber(before.fontSize)} → ${formatNumber(after.fontSize)}`);
  }
  if (touched.has('fontFamily') || touched.has('textAlign')) {
    phrases.push('text styling changed');
  }
  if (touched.has('opacity')) {
    phrases.push(`opacity ${formatNumber(before.opacity)} → ${formatNumber(after.opacity)}`);
  }
  if (touched.has('locked')) {
    phrases.push(after.locked ? 'locked' : 'unlocked');
  }
  if (touched.has('points')) {
    const from = pointCount(before.points);
    const to = pointCount(after.points);
    phrases.push(from === to ? 'path reshaped' : `path reshaped (${from} → ${to} points)`);
  }
  if (touched.has('startTarget') || touched.has('endTarget')) {
    const from = [before.startTarget, before.endTarget].filter(Boolean).join(' → ') || 'nothing';
    const to = [after.startTarget, after.endTarget].filter(Boolean).join(' → ') || 'nothing';
    phrases.push(`re-bound: ${from} ⇒ ${to}`);
  }
  if (touched.has('startArrowhead') || touched.has('endArrowhead')) {
    phrases.push('arrowheads changed');
  }
  if (touched.has('containerId') || touched.has('groupIds') || touched.has('frameId')) {
    phrases.push('re-parented (container / group / frame)');
  }
  if (touched.has('link')) {
    phrases.push(`link ${before.link ?? 'none'} → ${after.link ?? 'none'}`);
  }

  if (phrases.length === 0) {
    phrases.push(`changed: ${[...touched].join(', ')}`);
  }
  return phrases;
}

// ─── The report ────────────────────────────────────────────────

export interface ChangeSet {
  since: number;
  rev: number;
  truncated: boolean;
  reset: boolean;
  records: ChangeRecord[];
}

const RELATION_PHRASE: Record<AnnotationRelation, string> = {
  'points-at': 'points at',
  encloses: 'circles / marks',
  inside: 'sits on',
  near: 'annotates'
};

function originLabel(origin: ChangeOrigin): string {
  return origin === 'human' ? 'human' : 'agent';
}

interface FoldedUpdate {
  record: ChangeRecord;
  before: Record<string, unknown>;
  after: Record<string, unknown>;
}

// Collapse the raw log per element: dragging a shape emits a record per sync,
// and the agent wants the net effect ("moved right 120px"), not 30 steps.
function foldRecords(records: ChangeRecord[]): {
  added: ChangeRecord[];
  updates: Map<string, FoldedUpdate>;
  deleted: ChangeRecord[];
} {
  const added: ChangeRecord[] = [];
  const deleted: ChangeRecord[] = [];
  const updates = new Map<string, FoldedUpdate>();

  for (const record of records) {
    if (record.kind === 'add') {
      // Re-added after a delete inside the window: keep it as an addition.
      const deletedIndex = deleted.findIndex(r => r.id === record.id);
      if (deletedIndex !== -1) deleted.splice(deletedIndex, 1);
      added.push(record);
      continue;
    }

    if (record.kind === 'delete') {
      updates.delete(record.id);
      // Created and removed within the same window is a no-op.
      const addedIndex = added.findIndex(r => r.id === record.id);
      if (addedIndex !== -1) {
        added.splice(addedIndex, 1);
        continue;
      }
      deleted.push(record);
      continue;
    }

    // An update to something added in this same window is already covered by
    // reporting the addition in its final state.
    if (added.some(r => r.id === record.id)) continue;

    const existing = updates.get(record.id);
    if (existing) {
      // Oldest `before` values win, newest `after` values win — the net effect.
      for (const [field, value] of Object.entries(record.before || {})) {
        if (!(field in existing.before)) existing.before[field] = value;
      }
      Object.assign(existing.after, record.after || {});
      existing.record = record;
    } else {
      updates.set(record.id, {
        record,
        before: { ...(record.before || {}) },
        after: { ...(record.after || {}) }
      });
    }
  }

  // Drop folded updates that cancelled out (dragged away and back again).
  for (const [id, entry] of [...updates]) {
    if (!diffCanonical(entry.before, entry.after)) updates.delete(id);
  }

  return { added, updates, deleted };
}

// Whether another candidate's box wholly holds `el`'s: false for a screen, true for what is in one.
function isHeld(el: ServerElement, candidates: ServerElement[]): boolean {
  const own = boxOf(el);
  return candidates.some(other => {
    if (other.id === el.id) return false;
    const box = boxOf(other);
    return box.x <= own.x && box.y <= own.y &&
      box.x + box.w >= own.x + own.w && box.y + box.h >= own.y + own.h &&
      box.w * box.h > own.w * own.h;
  });
}

// A person who recolours their own mark changes what it asks for (ADR-004): "intent change →
// fine". Nothing when the colour did not move between intents, or the mark is not a person's.
function recolouredIntent(el: ServerElement | undefined, entry: FoldedUpdate): string | undefined {
  if (!el || entry.record.origin !== 'human' || !looksLikeAnnotation(el)) return undefined;
  if (!('strokeColor' in entry.before) && !('strokeColor' in entry.after)) return undefined;
  const before: MarkIntent | undefined = intentOfColor(entry.before.strokeColor);
  const after: MarkIntent | undefined = intentOfColor(entry.after.strokeColor ?? el.strokeColor);
  if (before === after) return undefined;
  return `intent ${before ?? 'none'} → ${after ?? 'none'}`;
}

// Render a change set as the agent-readable design-review report.
export function formatChangeReport(changeSet: ChangeSet, currentElements: ServerElement[]): string {
  const { since, rev, truncated, reset, records } = changeSet;
  const context = buildContext(currentElements);

  const header: string[] = [];
  if (reset) {
    header.push(
      `⚠️  Cursor rev ${since} is ahead of the canvas (now rev ${rev}) — the canvas ` +
      'server restarted and its change history was lost. Treat the scene as new: ' +
      'call describe_scene for the full current state.'
    );
    header.push('');
  }

  if (records.length === 0) {
    return [
      ...header,
      `## Canvas changes since rev ${since}`,
      '',
      'No changes — the canvas is exactly as you left it.',
      '',
      `Cursor: rev ${rev}`
    ].join('\n');
  }

  const { added, updates, deleted } = foldRecords(records);
  const addedIds = new Set(added.map(r => r.id));
  // The markup legend is the agent's key to the colours, never what a mark is about (ADR-004).
  const legendIds = legendElementIds(currentElements);
  // A screen's approval box (ADR-005) is not what a mark is about: a mark inside it ticks it.
  const approvalBoxes = currentElements.filter(el => isApprovalId(el.id) && !legendIds.has(el.id));
  const targets = annotationTargets(
    currentElements,
    new Set([...addedIds, ...legendIds, ...approvalBoxes.map(el => el.id)])
  );
  const screenCandidates = currentElements
    .filter(el => !isApprovalId(el.id) && !legendIds.has(el.id) && el.type !== 'text')
    .map(el => ({ id: el.id, box: boxOf(el) }));
  const approvesLine = (approvalBox: ServerElement, verb: string): string => {
    const screen = screenOfApprovalBox(approvalBox, screenCandidates);
    return screen
      ? `      ↳ ${verb} screen ${describeElement(context.get(screen.id), screen.id, context)}`
      : `      ↳ ${verb} no screen: the box [${approvalBox.id}] is outside every screen`;
  };
  // Computed once for the whole report rather than per annotation.
  const containerIds = findContainers(targets);

  const allFolded = [...added, ...deleted, ...[...updates.values()].map(u => u.record)];
  const humanCount = allFolded.filter(r => r.origin === 'human').length;
  const totalCount = allFolded.length;

  const lines: string[] = [...header];
  lines.push(`## Canvas changes (rev ${since} → ${rev})`);

  if (totalCount === 0) {
    lines.push('');
    lines.push('Net effect: nothing changed (edits cancelled each other out).');
    lines.push('');
    lines.push(`Cursor: rev ${rev}`);
    return lines.join('\n');
  }

  lines.push(
    `${totalCount} change${totalCount === 1 ? '' : 's'}: ` +
    `${humanCount} by human, ${totalCount - humanCount} by agent.`
  );

  if (truncated) {
    lines.push('');
    lines.push(
      '⚠️  The change log no longer reaches back to that revision, so this report ' +
      'is partial. Call describe_scene for the full current state.'
    );
  }

  if (added.length > 0) {
    lines.push('');
    lines.push(`### Added (${added.length})`);
    for (const record of added) {
      const el = context.get(record.id);
      const box = el ? boxOf(el) : null;
      const where = box ? ` at (${Math.round(box.x)}, ${Math.round(box.y)})` : '';
      const size = box && box.w > 0 ? ` size ${Math.round(box.w)}x${Math.round(box.h)}` : '';
      const isMark = !!el && record.origin === 'human' && looksLikeAnnotation(el);
      const intent = isMark ? markIntent(el!) : undefined;
      lines.push(
        `  ${describeElement(el, record.id, context, record.elementType, record.label)}` +
        `${where}${size} — by ${originLabel(record.origin)}${intent ? ` · ${intent}` : ''}`
      );

      const ticked = el && isMark ? approvalBoxHolding(el, approvalBoxes) : undefined;
      if (ticked) {
        lines.push(approvesLine(ticked, 'approves'));
      } else if (el && isMark) {
        const link = attributeAnnotation(el, targets, containerIds);
        if (link) {
          const target = context.get(link.targetId);
          const gap = link.relation === 'near' && link.distance > 0 ? ` (${link.distance}px away)` : '';
          lines.push(
            `      ↳ ${RELATION_PHRASE[link.relation]} ` +
            `${describeElement(target, link.targetId, context)}${gap}`
          );
          // ADR-006: a "fine" ring round a whole screen approves it. A screen here is a container
          // no other element holds, as the reader's screens are roots.
          if (intent === 'fine' && link.relation === 'encloses' && target && containerIds.has(target.id) &&
              !isHeld(target, targets)) {
            lines.push(`      ↳ approves screen ${describeElement(target, link.targetId, context)}`);
          }
        }
      }
    }
  }

  if (updates.size > 0) {
    lines.push('');
    lines.push(`### Edited (${updates.size})`);
    for (const entry of updates.values()) {
      const el = context.get(entry.record.id);
      lines.push(
        `  ${describeElement(el, entry.record.id, context, entry.record.elementType, entry.record.label)}` +
        ` — by ${originLabel(entry.record.origin)}`
      );
      for (const phrase of describeFieldDelta({ before: entry.before, after: entry.after })) {
        lines.push(`      ${phrase}`);
      }
      const recoloured = recolouredIntent(el, entry);
      if (recoloured) lines.push(`      ${recoloured}`);
      if (el && entry.record.origin === 'human' && isApprovalId(el.id) && 'backgroundColor' in entry.after) {
        const wasFilled = isFilled({ ...el, backgroundColor: entry.before.backgroundColor as string });
        if (isFilled(el) !== wasFilled) {
          lines.push(approvesLine(el, isFilled(el) ? 'approves' : 'withdraws approval of'));
        }
      }
    }
  }

  if (deleted.length > 0) {
    lines.push('');
    lines.push(`### Deleted (${deleted.length})`);
    for (const record of deleted) {
      lines.push(
        `  ${describeElement(undefined, record.id, context, record.elementType, record.label)}` +
        ` — by ${originLabel(record.origin)}`
      );
    }
  }

  lines.push('');
  lines.push(`Cursor: rev ${rev} — pass since=${rev} next time to see only newer changes.`);

  return lines.join('\n');
}
