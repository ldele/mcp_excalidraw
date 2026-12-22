import fs from 'fs';
import path from 'path';
import { parseArgs, CliUsageError } from '../args.js';
import { printJson } from '../util.js';
import { decodeSceneInput } from '../../core/scene-input.js';
import { productLook, withProductLook } from '../../core/product-look.js';
import { getElements, updateElementStrict } from '../../core/canvas-client.js';
import { ensureCanvasRunning } from '../../core/spawn.js';

// look: give a wireframe drawn with Excalidraw's defaults the product look (ADR-008).
//
// With a scene file it is offline and writes the result to --out, never over the input unless
// --out names it. With no file it edits the live canvas, as an agent's edits.

export async function look(argv: string[]): Promise<void> {
  const { positionals, flags } = parseArgs(argv, { out: { takesValue: true } });
  const input = positionals[0];
  const out = flags.out as string | undefined;

  if (!input) {
    if (out) throw new CliUsageError('look --out needs a scene file: with none, look edits the canvas');
    await ensureCanvasRunning();
    const updates = productLook(await getElements());
    for (const { id, set } of updates) await updateElementStrict({ id, ...set });
    printJson({ success: true, target: 'canvas', changed: updates.length });
    return;
  }

  if (!out) throw new CliUsageError('look <scene.excalidraw> needs --out <file.excalidraw>');
  if (path.extname(out).toLowerCase() !== '.excalidraw') {
    throw new CliUsageError('look writes .excalidraw JSON: give --out a .excalidraw path');
  }
  let scene: any;
  try {
    scene = JSON.parse(decodeSceneInput(fs.readFileSync(path.resolve(input))));
  } catch (error) {
    throw new CliUsageError(`Cannot read the scene ${input}: ${(error as Error).message}`);
  }
  const elements = Array.isArray(scene) ? scene : scene?.elements;
  if (!Array.isArray(elements) || elements.length === 0) throw new CliUsageError('No elements found in the scene');

  const live = elements.filter((el: any) => !el?.isDeleted);
  const result = withProductLook(live);
  const written = Array.isArray(scene) ? result.elements : { ...scene, elements: result.elements };
  const file = path.resolve(out);
  fs.writeFileSync(file, JSON.stringify(written, null, 2) + '\n', 'utf-8');
  printJson({ success: true, target: file, elements: live.length, changed: result.changed });
}
