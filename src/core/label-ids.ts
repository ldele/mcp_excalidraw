// The id an exported label has and the canvas does not (T-033).
//
// A label given with its shape is stored on the shape until a tab expands it. An export writes it
// as an element of its own, `<shape id>-label`, because a file needs one. An agent that read the
// export then asked the canvas for that id and was told only that it does not exist.

import { ServerElement } from '../types.js';

const SUFFIX = '-label';

/** What to answer when `id` is not on the canvas: the shape to use, if the id is its label's. */
export function notFoundMessage(id: string, elements: readonly ServerElement[]): string {
  const base = `Element ${id} not found`;
  if (!id.endsWith(SUFFIX)) return base;
  const shape = elements.find(el => el.id === id.slice(0, -SUFFIX.length));
  if (!shape || shape.type === 'text' || !shape.label?.text) return base;
  return `${base}. It is the label of [${shape.id}], kept on the shape until a browser tab draws it: ` +
    `update [${shape.id}] with "label": {…} (text, fontSize, fontFamily, textAlign, verticalAlign, ` +
    'strokeColor). The label is placed by its shape and has no position of its own.';
}
