import { ComponentRole, ServerElement } from '../types.js';
import { readWireframe, WireframeNode } from './wireframe.js';

// The product look (ADR-008): a component of a wireframe is drawn as the interface it stands
// for — a clean 1px line and the corner its role has in an app — not as a sketch.
//
// Excalidraw's own defaults are a hand-drawn double stroke and, on any box wider than 128px, a
// 32px corner. On a header, a sidebar or a card that reads as a balloon, and it is what every
// wireframe drawn before 2026-12-22 has: nobody ever set a corner by hand.
//
// Two ways in. `lookDefaults` fills what an author left out when an element is created with a
// declared role. `productLook` brings an existing drawing to the same look. Neither overrides a
// value somebody chose: only Excalidraw's defaults are replaced.

type Corner = { type: 3; value: number } | null;

// Corner radius in px by role; null is square. A bar flush with its screen's edge is square,
// or its corners cut into the frame. Text has none and is not listed.
const RADIUS: Partial<Record<ComponentRole, number | null>> = {
  screen: null,
  panel: null,
  header: null,
  footer: null,
  sidebar: null,
  divider: null,
  button: 6,
  input: 6,
  'list-item': 6,
  checkbox: 4,
  progress: 4,
  icon: 4,
  card: 8,
  dialog: 8,
  menu: 6,
  chart: 6,
  table: 6,
  image: 6
};

// A row of a list and a field's content start at the left in every app; Excalidraw centres them.
const LEFT_LABEL = new Set<ComponentRole>(['input', 'list-item']);

const BOUND_TEXT_PADDING = 5;
const SHAPES = new Set(['rectangle', 'ellipse', 'diamond']);

function cornerFor(role: ComponentRole | undefined, type: string): Corner | undefined {
  if (type !== 'rectangle' || !role || !(role in RADIUS)) return undefined;
  const value = RADIUS[role];
  return value == null ? null : { type: 3, value };
}

/** What a new shape with a declared role gets for the style keys its author left out. */
export function lookDefaults(element: Record<string, any>): Record<string, unknown> {
  const role = element.role as ComponentRole | undefined;
  if (!role || !SHAPES.has(element.type)) return {};
  const corner = cornerFor(role, element.type);
  return {
    ...(element.roughness === undefined ? { roughness: 0 } : {}),
    ...(element.strokeWidth === undefined ? { strokeWidth: 1 } : {}),
    ...(element.roundness === undefined && corner !== undefined ? { roundness: corner } : {})
  };
}

/** The left alignment a new row's or field's label gets when its author gave none. */
export function lookLabelAlign(element: Record<string, any>): 'left' | undefined {
  return LEFT_LABEL.has(element.role) && SHAPES.has(element.type) ? 'left' : undefined;
}

export interface LookUpdate {
  id: string;
  set: Record<string, unknown>;
}

/**
 * The edits that give an existing drawing the product look. Touches components only: a person's
 * marks, the markup legend, the approval boxes and the arrows keep the look they were drawn with,
 * so markup still stands out as markup.
 */
export function productLook(elements: ServerElement[]): LookUpdate[] {
  const updates: LookUpdate[] = [];
  const labels = new Map<string, ServerElement>();
  for (const el of elements) {
    if (el.type === 'text' && el.containerId) labels.set(el.containerId, el);
  }

  const visit = (node: WireframeNode): void => {
    const el = node.element as ServerElement & Record<string, any>;
    if (SHAPES.has(el.type)) {
      const set: Record<string, unknown> = {};
      if ((el.roughness ?? 1) === 1) set.roughness = 0;
      if ((el.strokeWidth ?? 2) === 2) set.strokeWidth = 1;
      const corner = cornerFor(node.role, el.type);
      // Unset, or {type: 3} with no value, is Excalidraw's default; anything else was chosen.
      const isDefaultCorner = el.roundness === undefined ||
        (el.roundness?.type === 3 && el.roundness.value === undefined);
      if (corner !== undefined && isDefaultCorner) set.roundness = corner;

      if (LEFT_LABEL.has(node.role)) {
        const bound = labels.get(el.id) as (ServerElement & Record<string, any>) | undefined;
        if (bound) {
          if ((bound.textAlign ?? 'center') === 'center') {
            updates.push({ id: bound.id, set: { textAlign: 'left', x: el.x + BOUND_TEXT_PADDING } });
          }
        } else if (el.label?.text && (el.label.textAlign ?? 'center') === 'center') {
          set.label = { ...el.label, textAlign: 'left' };
        }
      }
      if (Object.keys(set).length > 0) updates.push({ id: el.id, set });
    }
    node.children.forEach(visit);
    node.parts?.forEach(visit);
  };
  readWireframe(elements).roots.forEach(visit);
  return updates;
}

/** `productLook` applied to a copy of the elements: the file form of the command. */
export function withProductLook<T extends ServerElement>(elements: T[]): { elements: T[]; changed: number } {
  const byId = new Map(productLook(elements).map(update => [update.id, update.set]));
  return {
    elements: elements.map(el => (byId.has(el.id) ? { ...el, ...byId.get(el.id) } : el)),
    changed: byId.size
  };
}
