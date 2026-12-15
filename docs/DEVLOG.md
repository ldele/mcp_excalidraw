<!-- status: active · updated: 2026-12-15 · class: append-only -->

# DEVLOG

One entry per logical change, newest first. Bounded (ADR-023): past `[budgets] devlog_max_entries`
the oldest entries rotate **verbatim** to `docs/archive/DEVLOG-archive-NNN.md` — see the pointer
below; never edit or summarize a past entry.

Older entries: [`docs/archive/DEVLOG-archive-001.md`](archive/DEVLOG-archive-001.md). Rotation
began on 2026-10-08; the archive holds everything older than the entries kept here (three since
2026-11-16).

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

## 2026-11-21 — T-031 fixed: a line or arrow the page re-based is no edit
- **Why:** T-031, found in (g): an agent's path whose first point is not the origin came back from
  a tab's first save as "moved, path reshaped — by human".
- **What:** probed with the page's own scene preparation: it re-bases a line and an arrow (first
  point to the origin, x and y moved by it), not a freedraw. `canonicalizeElement`
  (`src/core/changes.ts`, ours) now compares every path re-based, its origin rounded as the points
  are, so the echo matches; a move or reshape after it still reads as one. 4 tests in
  `tests/frontend-echo.test.mjs` from the probed payloads, 3 red first. Live on port 3011: an
  agent's off-origin line and arrow, a tab, a save; the log held only the button's tick, both paths
  still `agent`. Corpus goldens unchanged.
- **Rejected:** re-basing paths when the agent writes them (`src/core/normalize.ts` and
  `src/server.ts` are upstream's, and scenes already stored would still echo).
- **Open:** a path's move in `changes` now names its first point's position, not the stored x, y.
