import { ServerElement } from '../../types.js';
import { Box, boxOf } from '../box.js';

// What a frame clips away whole, left out before the PNG is made.
//
// resvg gives a clipped group a layer that reaches at most two pictures to each side of the
// picture, and aborts the process when the group lies wholly beyond it. A shape can be there by
// accident: a page captured as a drawing had a hidden measuring label 20,000px above its frame.
// Nothing of it is drawn, so leaving it out changes no pixel.

// The box a turned element can reach, whatever its angle.
function reach(element: ServerElement): Box {
  const box = boxOf(element);
  if (!(element as { angle?: number }).angle) return box;
  const r = Math.hypot(box.w, box.h) / 2;
  return { x: box.x + box.w / 2 - r, y: box.y + box.h / 2 - r, w: 2 * r, h: 2 * r };
}

/**
 * The elements without those that lie more than their frame's own size away from it. That is well
 * inside resvg's limit, since the picture holds the whole frame, and well past what a stroke or a
 * curve adds to an element's box.
 */
export function withoutFarOffFrame<T extends Record<string, any>>(elements: T[]): T[] {
  const frames = new Map(elements
    .filter(el => el.type === 'frame' || el.type === 'magicframe')
    .map(el => [el.id, boxOf(el as unknown as ServerElement)]));
  return elements.filter(el => {
    const frame = el.frameId && el.frameId !== el.id ? frames.get(el.frameId) : undefined;
    if (!frame) return true;
    const box = reach(el as unknown as ServerElement);
    return box.x <= frame.x + 2 * frame.w && box.x + box.w >= frame.x - frame.w &&
      box.y <= frame.y + 2 * frame.h && box.y + box.h >= frame.y - frame.h;
  });
}
