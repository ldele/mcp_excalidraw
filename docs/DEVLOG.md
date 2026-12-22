<!-- status: active · updated: 2026-12-22 · class: append-only -->

# DEVLOG

One entry per logical change, newest first. Bounded (ADR-023): past `[budgets] devlog_max_entries`
the oldest entries rotate **verbatim** to `docs/archive/DEVLOG-archive-NNN.md` — see the pointer
below; never edit or summarize a past entry.

Older entries: [`docs/archive/DEVLOG-archive-001.md`](archive/DEVLOG-archive-001.md). Rotation
began on 2026-10-08; the archive holds everything older than the entries kept here (three since
2026-11-16).

## 2026-12-22 (b) — a captured screen reads and renders cleanly
- **Why:** UI-Wizard now writes wireframes from running pages (`wireframe:capture`, its plan's step 1).
  Real screens crashed the PNG render and gave false lint errors that hand-drawn ones rarely did.
- **What:** (1) a shape far outside its frame ended the render process: the frame clips it, and resvg
  aborts on so large a clipped layer. `src/core/render/off-frame.ts` leaves out, for the picture
  only, what lies more than the frame's own size away. (2) `line`s inside a declared `icon` are its
  strokes (`src/core/wireframe.ts`). (3) A control centred beside two stacked lines reads after both
  (`besideAPair`, `src/core/reader-rules.ts`). (4) `row-split` skips such controls and a chart's
  parts, and a text, heading or icon is no longer the container in `containment-near-miss`.
- **Checked:** 63 drawings from this repo and four others, before and after: `row-split` 36 → 6, near-miss 6 → 5,
  `sibling-overlap` 98 → 99. The reading order changed only in rows with a control beside a title and
  its description, now title, description, control. Type checks, corpus, 37 browser tests and six of
  the seven check scripts pass; `check-local-bind` failed once run beside seven others ("second
  canvas server stayed running") and passed three times out of three alone.
- **Rejected:** `besideAPair` with no height limit: it moved a large text card and hid real staggered lists.
- **Opens:** (1) is a candidate for upstream, whose render path is the same file; not tried there.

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
