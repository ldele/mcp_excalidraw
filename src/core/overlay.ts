// A dialog or an open menu, drawn over its screen (T-034). Declared only: nothing in the geometry
// of a box says it floats.
//
// It is painted over what was drawn before it, so an element it covers is the screen's, still
// there underneath, and only what was drawn after it, inside it, is its own. With no fill it hides
// nothing and geometry decides, as for any other box.

import { Box } from './box.js';
import { contains, declaredRole } from './reader-rules.js';
import { ServerElement } from '../types.js';

// An element as buildTree places it: its box (clipped to its frame) and its place in the
// drawing order.
export interface Drawn {
  id: string;
  element: ServerElement;
  box: Box;
  z: number;
}

export function isOverlay(el: ServerElement): boolean {
  const role = declaredRole(el);
  return role === 'dialog' || role === 'menu';
}

function sitsOn(item: Drawn, overlay: Drawn): boolean {
  const bg = overlay.element.backgroundColor;
  const painted = !!bg && bg !== 'transparent';
  return contains(overlay.box, item.box) && (!painted || item.z > overlay.z);
}

/** Whether an overlay keeps `item` out of `holder`, a box that would otherwise contain it. */
export function separates(overlay: Drawn, item: Drawn, holder: Drawn): boolean {
  if (overlay.id === item.id) return false;
  const itemOn = sitsOn(item, overlay);
  if (holder.id === overlay.id) return !itemOn;
  // Drawn on the overlay: only what is on it too, or what holds the overlay itself, can hold it.
  if (itemOn) return !sitsOn(holder, overlay) && !contains(holder.box, overlay.box);
  // Under or outside it: nothing drawn on the overlay can hold it.
  return sitsOn(holder, overlay);
}

/** Where a box sits over a screen, by thirds: `centre`, `top`, `bottom right`. */
export function placeOver(box: Box, screen: Box): string {
  const third = (at: number, start: number, size: number): number =>
    size > 0 ? Math.min(2, Math.max(0, Math.floor(((at - start) / size) * 3))) : 1;
  const row = ['top', '', 'bottom'][third(box.y + box.h / 2, screen.y, screen.h)];
  const column = ['left', '', 'right'][third(box.x + box.w / 2, screen.x, screen.w)];
  return [row, column].filter(Boolean).join(' ') || 'centre';
}
