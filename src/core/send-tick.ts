// The ticks the page draws for a person: "Send to Claude" in the legend's Send box (ADR-007
// option 3), and "Approve" in a screen's approval box, or a ring round a screen that has none
// (ADR-005, ADR-006). Ours; no imports, so the canvas page (frontend/src/App.tsx) and the reading
// (src/core/send-box.ts) share the box's id and the tick's shape.
//
// The button does what a person does by hand: it draws a tick inside the box, and the page's
// ordinary sync carries it to the server as the person's edit. Nothing on the agent's side tells
// the two apart, so the send rule stays one rule. A fresh tick per click, rather than a fill of the
// box, lets a person send again after more marks when no agent has reset the box in between.

export const SEND_BOX_ID = 'legend-send';

// Ticks drawn by the button carry this prefix: a `legend-` id, so a reading that leaves the
// legend out also leaves the tick out.
export const SEND_TICK_PREFIX = 'legend-send-tick-';

// The legend's example tick (markup-legend.json), so the button's mark looks like the key's. The
// first point is the origin: the editor moves a line so it is, and a line stored any other way
// reads as moved, by the person, once a tab has synced it.
export const SEND_TICK_POINTS: ReadonlyArray<readonly [number, number]> = [[0, 0], [5, 6], [14, -7]];
// How far the first point lies below the tick's top edge.
const FIRST_POINT_DROP = 7;
const TICK_WIDTH = 14;
const TICK_HEIGHT = 13;
const TICK_INSET = 14;

interface BoxLike {
  x: number;
  y: number;
  width?: number | null;
  height?: number | null;
  // 0 for the legend's own Send box, which the page's button ticks and no one sees.
  opacity?: number | null;
}

// A Send box drawn to be invisible is ticked by the page's button alone: a person cannot see it, so
// a mark that happens to fall in it is no send.
export function isHiddenBox(box: { opacity?: number | null }): boolean {
  return box.opacity === 0;
}

export interface TickSkeleton {
  id: string;
  type: 'line';
  x: number;
  y: number;
  points: Array<[number, number]>;
  strokeColor: string;
  strokeWidth: number;
  backgroundColor: 'transparent';
  roughness: number;
  opacity: number;
}

// A tick near the box's left edge, centred on its height: left of the label, and its centre well
// inside the box (a tick whose centre falls outside is no send — PR 1 round 2).
function tickIn(box: BoxLike, id: string): TickSkeleton {
  const height = box.height ?? 0;
  return {
    id,
    type: 'line',
    // Centred in a box too narrow for the inset.
    x: box.x + Math.min(TICK_INSET, ((box.width ?? 0) - TICK_WIDTH) / 2),
    y: box.y + (height - TICK_HEIGHT) / 2 + FIRST_POINT_DROP,
    points: SEND_TICK_POINTS.map(([px, py]) => [px, py] as [number, number]),
    strokeColor: '#2f9e44',
    strokeWidth: 2,
    backgroundColor: 'transparent',
    roughness: 0,
    opacity: isHiddenBox(box) ? 0 : 100,
  };
}

export function sendTick(box: BoxLike, suffix: string): TickSkeleton {
  return tickIn(box, `${SEND_TICK_PREFIX}${suffix}`);
}

export interface RingSkeleton {
  id: string;
  type: 'rectangle';
  x: number;
  y: number;
  width: number;
  height: number;
  strokeColor: string;
  strokeWidth: number;
  backgroundColor: 'transparent';
  roughness: number;
}

const RING_MARGIN = 12;

// What a person draws to approve a screen: a tick in its approval box, else a green ring round it.
export function approvalMark(
  screen: BoxLike & { id: string },
  approvalBox: BoxLike | undefined,
  suffix: string
): TickSkeleton | RingSkeleton {
  if (approvalBox) return tickIn({ ...approvalBox, opacity: 100 }, `${screen.id}-approve-tick-${suffix}`);
  return {
    id: `${screen.id}-approve-ring-${suffix}`,
    type: 'rectangle',
    x: screen.x - RING_MARGIN,
    y: screen.y - RING_MARGIN,
    width: (screen.width ?? 0) + 2 * RING_MARGIN,
    height: (screen.height ?? 0) + 2 * RING_MARGIN,
    strokeColor: '#2f9e44',
    strokeWidth: 2,
    backgroundColor: 'transparent',
    roughness: 0,
  };
}

export const SEND_TICK_SIZE = { width: TICK_WIDTH, height: TICK_HEIGHT };
