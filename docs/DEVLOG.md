<!-- status: active · updated: 2026-12-22 · class: append-only -->

# DEVLOG

One entry per logical change, newest first. Bounded (ADR-023): past `[budgets] devlog_max_entries`
the oldest entries rotate **verbatim** to `docs/archive/DEVLOG-archive-NNN.md` — see the pointer
below; never edit or summarize a past entry.

Older entries: [`docs/archive/DEVLOG-archive-001.md`](archive/DEVLOG-archive-001.md). Rotation
began on 2026-10-08; the archive holds everything older than the entries kept here (three since
2026-11-16).

## 2026-12-22 — wireframes drawn as the product, not as a sketch
- **Why:** the owner asked for better wireframe fidelity. Six drawings from five projects had the
  right geometry under Excalidraw's defaults: 32px corners on every wide box, a double hand-drawn
  line, centred list rows, and in a PNG three faces in one list (ADR-008).
- **What:** `src/core/product-look.ts` holds one table of corners by role. `prepareElement` fills
  the style keys left out of a shape with a declared role; `look` (`src/cli/commands/look.ts`)
  gives an existing drawing the same, offline or on the canvas. `fallback-runs.ts` gives each run
  of characters the bundled face lacks its own chunk, so resvg keeps the label's face. Unlabelled
  shapes inside a declared `chart` are parts of it. The export keeps `roundness: null`, a square
  corner, which it had been turning back into the default one (`src/core/expand-elements.ts`,
  upstream's line; found by drawing a real window with this). On copies of four real drawings (1,119
  components) the reading is identical before and after `look`. Tests: `product-look`, `fallback-runs`;
  324 corpus, seven check scripts and 37 browser tests pass.
- **Rejected:** guidance alone (six keys to remember per element); a render-time pass (the canvas a
  person marks up would stay a sketch); restyling marks and the legend (markup must stand out).
- **Opens:** ADR-008 was accepted by the owner the same day. The square-corner line is a small candidate for
  upstream. Icons are still empty squares. Upstream's PR 157
  bears on KI-7 (noted there).

## 2026-12-15 — no console window from the canvas server or a screenshot on Windows
- **Why:** a Scribe session on Windows reported a terminal window popping up while it drew.
  `startCanvasIfNeeded` spawns the server `detached`, and Windows gives a detached child a console
  window of its own, left open on the desktop; `svgToPngIsolated` spawns a worker per `screenshot`,
  and from a parent without a console (an agent's shell) each one flashes a window.
- **What:** both spawns pass `windowsHide: true` (`src/core/spawn.ts`, `src/core/render/png.ts`).
  `tests/windows-hide.test.mjs` reads every `spawn`/`spawnSync`/`execFile`/`fork` call in `src/`
  and fails on one without it; it failed with the flag taken out of `png.ts`. `npm run
  type-check`, `npm run build` and `npm test` (302 corpus tests, then the stdio, bind, render,
  durable, share and path checks) pass; a live `start` → `add` → `wireframe` → `screenshot` →
  `stop` on port 3062 read 1 screen, 0 fallbacks, 0 orphans.
- **Rejected:** `shell: false` alone or `stdio: 'ignore'` on the worker: neither decides whether
  Windows opens a console; only `windowsHide` does.
- **Opens:** a window cannot be seen headless, so the test reads the source; whether no window
  appears is Lucas's to see on his desktop.

## 2026-11-27 — a recipe for menus and dialogs
- **Why:** a desktop wireframe needs a menu row, an open menu with its groups and a dialog; §4
  had no recipe for any of them.
- **What:** `wireframe-conventions.md` §4 gains one: the menu row as a `header` of transparent
  `button`s, an open menu as a `card` of `list-item`s with `divider`s, a dialog as a frame of its
  own named *(dialog over S01)* with a flow from its entry. Drawn and read on port 3917 with
  `dist/bin.js` 1.3.0: the reading nests as written, flow included, score 0 fallbacks, 0 orphans.
  `npm run sync:skills` run.
- **Rejected:** a dialog drawn over the screen inside its frame: it reads `card?`, a guess, and the
  same as a card.
- **Opens:** no `dialog` or `menu` role, and a dialog's place over its screen is not in the
  reading; filed to the inbox the same day.
