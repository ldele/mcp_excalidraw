// Where a routed arrow's end meets the shape it is bound to (T-036). Ours, called from
// resolveArrowBindings in src/server.ts, which is upstream's function.
//
// resolveArrowBindings aims an end at its shape's centre from the waypoint beside it. An elbow
// route bends where its author chose, seldom level with a centre, so its last segment came out
// diagonal. A segment drawn square to the shape now stays square, and meets the edge straight on.

import { ServerElement } from '../types.js';

interface Point { x: number; y: number }

// A caller's coordinates are rounded; this much off is still a straight segment.
const SQUARE_TOLERANCE = 1;

// Half the shape's thickness across the segment, at `offset` from its centre line: the whole half
// side for a rectangle, less towards the ends of an ellipse or a diamond.
function halfDepth(type: string, offset: number, halfSpan: number, half: number): number {
  const t = Math.min(1, Math.abs(offset) / (halfSpan || 1));
  if (type === 'ellipse') return half * Math.sqrt(1 - t * t);
  if (type === 'diamond') return half * (1 - t);
  return half;
}

/**
 * The point where a horizontal or vertical last segment meets `shape`, or null when there is no
 * square end to keep: the segment was drawn at a slant, its line misses the shape, the waypoint is
 * inside it, or the shape is turned. `end` is where the caller put the end, `waypoint` the point
 * beside it.
 */
export function squareEnd(
  shape: Pick<ServerElement, 'type' | 'x' | 'y' | 'width' | 'height' | 'angle'>,
  end: Point,
  waypoint: Point
): Point | null {
  if (shape.angle) return null;
  const halfW = (shape.width || 0) / 2;
  const halfH = (shape.height || 0) / 2;
  const cx = shape.x + halfW;
  const cy = shape.y + halfH;
  const dx = Math.abs(end.x - waypoint.x);
  const dy = Math.abs(end.y - waypoint.y);

  if (dx <= SQUARE_TOLERANCE && dy > SQUARE_TOLERANCE) {
    const offset = waypoint.x - cx;
    const depth = halfDepth(shape.type, offset, halfW, halfH);
    if (Math.abs(offset) > halfW || Math.abs(waypoint.y - cy) <= depth) return null;
    return { x: waypoint.x, y: cy + Math.sign(waypoint.y - cy) * depth };
  }
  if (dy <= SQUARE_TOLERANCE && dx > SQUARE_TOLERANCE) {
    const offset = waypoint.y - cy;
    const depth = halfDepth(shape.type, offset, halfH, halfW);
    if (Math.abs(offset) > halfH || Math.abs(waypoint.x - cx) <= depth) return null;
    return { x: cx + Math.sign(waypoint.x - cx) * depth, y: waypoint.y };
  }
  return null;
}
