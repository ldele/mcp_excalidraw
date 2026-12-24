// What a command loads before it does anything. Every CLI command once loaded the picture renderer
// and, through it, jsdom: 896 files, about ten seconds on a machine whose virus scanner reads each.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');

// The last one is the renderer itself: it shows that the count below sees jsdom when it is there.
for (const [entry, jsdom] of [
  [['cli', 'run.js'], false],
  [['core', 'render', 'index.js'], false],
  [['core', 'render', 'excalidraw-node', 'index.js'], true]
]) {
  test(`${entry.join('/')} loads ${jsdom ? 'with' : 'without'} jsdom`, () => {
    const url = pathToFileURL(join(dist, ...entry)).href;
    // jsdom is CommonJS, so what of it was loaded is in the require cache.
    const code = `
      import Module from 'node:module';
      await import(${JSON.stringify(url)});
      console.log(Object.keys(Module._cache).filter(f => /node_modules[\\\\/]jsdom[\\\\/]/.test(f)).length);
      process.exit(0);`;
    const run = spawnSync(process.execPath, ['--input-type=module', '-e', code], { encoding: 'utf8' });
    assert.equal(run.status, 0, run.stderr);
    assert.equal(Number(run.stdout) > 0, jsdom, `${run.stdout.trim()} files of jsdom`);
  });
}
