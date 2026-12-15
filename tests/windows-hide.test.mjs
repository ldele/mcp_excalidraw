// Every child process the toolkit starts hides its window on Windows: without
// windowsHide, a detached canvas server keeps a console window open and each
// PNG worker flashes one (reported from Scribe, 2026-12-15). A window cannot
// be seen headless, so this reads the launches in src/ instead.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const LAUNCH = /\b(spawn|spawnSync|execFile|execFileSync|fork)\s*\(/g;

function sources(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sources(path);
    return /\.(ts|mts|js|mjs)$/.test(name) ? [path] : [];
  });
}

test('every child process in src/ is started with windowsHide: true', () => {
  const launches = [];
  for (const file of sources('src')) {
    const text = readFileSync(file, 'utf8');
    for (const m of text.matchAll(LAUNCH)) {
      // The call's options: from the call to its closing ");" at depth 0.
      let depth = 0;
      let end = m.index;
      for (let i = m.index + m[0].length - 1; i < text.length; i++) {
        if (text[i] === '(') depth++;
        else if (text[i] === ')' && --depth === 0) {
          end = i;
          break;
        }
      }
      const call = text.slice(m.index, end);
      launches.push(file);
      assert.match(call, /windowsHide:\s*true/, `${file}: ${m[1]}() without windowsHide: true`);
    }
  }
  assert.ok(launches.length >= 2, `expected the server and PNG launches, found ${launches.length}`);
});
