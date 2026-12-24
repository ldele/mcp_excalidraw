# This is a fork

Private fork of **[yctimlin/mcp_excalidraw](https://github.com/yctimlin/mcp_excalidraw)**,
kept for our own use. Not published, not intended for distribution.

| | |
|---|---|
| Fork point | `505f4c6` |
| Last upstream merge | 2026-12-23 — three commits after 2.2.0, up to `891b02d`, on `main` as `d4ad75b`; before it 2026-11-16 (2.2.0, SPEC-004), 2026-10-07 (2.1.2) and 2026-08-07 |
| Upstream now | `891b02d` (2026-12-23), nothing we have not merged. Open there and worth watching: #157 (a stale tab's sync is refused, KI-7) and #155 (Mermaid without a browser tab; it conflicts with ours in twelve files) |
| Our version | **1.3.0**, our own line: the package is private and renamed, so it does not borrow upstream's number |
| Package name | `@ldele/mcp-excalidraw-server`, `"private": true` |
| Binary | `excalidraw-canvas` |
| `@excalidraw/excalidraw` | `^0.18.0`, resolving to **0.18.1**, the latest on npm (2026-11-16) |

## Do not run `npx mcp-excalidraw-server`

The unscoped name on npm is **upstream's package**. It has no `wireframe` or `changes` command, so
`npx` fetches a build missing every feature below, and does it silently (KI-1). Use the local
binary; with no arguments it is the MCP stdio server, with a subcommand the CLI:

```bash
npm ci && npm run build && npm link   # once
excalidraw-canvas status
```

The package is renamed and marked private so a stray `npm publish` fails loudly.

## What this fork adds

- **Semantic wireframe reading** (`src/core/wireframe.ts`): the canvas read as a user interface —
  screens, nesting, component roles, reading order, navigation flows, live annotations. CLI
  `wireframe`, MCP `describe_wireframe`.
- **The two-way review loop** (`src/core/changes.ts`): a revision on every mutation, each change
  attributed to agent or human, and a person's markup attached to the element it refers to. CLI
  `changes` / `watch`, MCP `get_canvas_changes` / `wait_for_changes`. A person's markup is held
  back until they send the round with the page's "Send to Claude" button, which ticks an element of the
  legend (`src/core/send-box.ts`, ADR-007); `watch --until-sent` waits for it on the client, so
  upstream's server is untouched. What the editor does to a drawing by itself (defaults, measured
  text, a label fit, a re-based line) is not recorded as a person's edit (T-007, T-010, T-012,
  T-026, T-031).
- **Drawing conventions** (`skills/excalidraw-skill/references/wireframe-conventions.md`): the grid,
  the palette split role inference relies on, component recipes. A wireframe is finished when
  `wireframe` reads it back as meant, not when the screenshot looks right.
- **Fixes and guards in upstream's files**, listed with their checks under
  [Keeping current](#keeping-current-with-upstream): per-element sync, the empty-sync refusal, kept
  waypoints (T-009), the origin guard (T-015), the scene saved per port (T-023), and a change log
  that stays in step with upstream's opt-in store (SPEC-004).

Against upstream at `891b02d` the whole difference is 171 files, +32,876 −2,512 (docs, `.claude/` and
`tools/` left out; measured 2026-12-23), and most of it is tests: 87 files, +24,682, most of them
stored drawings and their readings. `src/` is +5,242 −146 over 43 files.

## What we removed

Upstream ships as a public npm package and Docker image; we do neither. Gone: `demo.gif`,
`canvas_roundtrip.png`, `EXCALIDRAW-MCP-VALIDATION.md`, `Dockerfile`, `Dockerfile.canvas`,
`docker-compose.yml`, `.dockerignore`, `.github/workflows/docker.yml` and `npm-publish.yml`.
`claude_desktop_config.json` went on 2026-11-18: it ran `npx -y excalidraw-mcp`, a package that is
neither this fork nor upstream (KI-1's trap, one name further off); README § MCP clients has the
config to use. `ci.yml` stays. The 2.8 MB `demo.gif` is still in `.git` history (KI-2).

## Keeping current with upstream

```bash
git fetch upstream && git log --oneline HEAD..upstream/main
```

What each merge cost and taught is in `docs/ROADMAP.md` § Upstream. Our own layer is in files
upstream does not edit (`wireframe.ts`, `changes.ts`, `scene-store.ts`, `origin-guard.ts`), apart
from our three MCP tools, which sit in upstream's `mcp-tools.ts` and `mcp-dispatch.ts`; both
merged cleanly in 2.2.0. Where we touch upstream's files, and what fails if a merge undoes it:

| Where | What | Fails if lost |
|---|---|---|
| `src/server.ts`, every route that writes elements | records its changes inside upstream's `commitCanvasMutation`, through `commitTracked`, which puts the change log back whenever upstream puts the store back (SPEC-004) | `tests/server-contract.test.mjs`, *a write the checkpoint refuses leaves no change record* |
| `src/core/scene-store.ts`, `startServer` in `src/server.ts` | our store is off when `EXCALIDRAW_DATA_DIR` turns upstream's on, so only one runs (SPEC-004) | `tests/server-contract.test.mjs`, *with EXCALIDRAW_DATA_DIR set, upstream keeps the scene…* |
| `src/server.ts`, `POST /api/elements/sync` | reconciles per element, in one commit, instead of clearing and rewriting the store; refuses an empty sync against a non-empty canvas unless `allowEmpty`; an untouched shape takes the reference to the label the tab expanded, without a record (SPEC-004) | state check *bound arrows follow a shape an agent moves after a tab has synced*; `tests/server-contract.test.mjs`; upstream's *browser PNG export embeds native editable metadata* |
| `src/server.ts`, `resolveArrowBindings` | an end the caller drew square to its shape stays square, from `src/core/arrow-ends.ts` (T-036): four lines inside our waypoint fix, which is upstream's own since #153. On a conflict here keep ours | `tests/server-contract.test.mjs`, *a routed arrow keeps its square ends*; `tests/arrow-ends.test.mjs` |
| `src/server.ts`, ahead of `cors()` and on `verifyClient` | the origin guard, from `src/core/origin-guard.ts` (T-015) | state check *requests from another site are refused* |
| `src/server.ts`, seven touches | the scene store, from `src/core/scene-store.ts`, loaded before `listen`, flushed on shutdown (T-023) | `tests/browser/server-restart.spec.mjs` |
| `src/server.ts`, `DELETE /api/elements/:id` | takes the element's bound labels with it, in the same commit, from `src/core/bound-text.ts`, and returns every id it removed (T-025); upstream 2.2.0's route still leaves them | `tests/server-contract.test.mjs` |
| `src/core/expand-elements.ts` (export) and `prepareServerScene` in `frontend/src/utils/scene.ts` | give an elbowed arrow's bindings the fixed point Excalidraw requires, from `src/core/elbow-binding.ts` (T-024); upstream 2.2.0's export still writes `fixedPoint: null` | `tests/elbow-binding.test.mjs` |
| `recenterBoundShapeTextElements` in `frontend/src/utils/scene.ts` | places a bound label by its `textAlign` and `verticalAlign`, 5px from the edge as Excalidraw does, where upstream's always centres it, so a `textAlign: "left"` label was stored, read back and drawn centred (T-004); upstream 2.2.0 still centres | `tests/label-align.test.mjs` |
| `prepareServerScene` in `frontend/src/utils/scene.ts`, `bindArrowsToFrames` | binds an arrow whose `start` or `end` names a frame to that frame, on both sides, as the export does: upstream keeps frames out of the skeleton converter (#110), so an agent's arrow to a frame came back unbound and the tab's first sync reported it as a person's edit, which the reading then took for markup (SPEC-005); upstream 2.2.0 still drops it | `tests/frame-screens.test.mjs`, *a tab's load keeps an agent's arrow bound to the frame it names* |
| `frontend/src/App.tsx`, `handleWebSocketMessage`; `prepareSceneUpdate` in `frontend/src/utils/scene.ts` | an agent's create, update or delete prepares only the touched elements and their neighbours, and skips upstream's `pauseSceneSync`, whose read-only flip dropped a stroke being drawn; the whole-scene path stays as the fallback (T-029, T-030) | `tests/scene-update.test.mjs` |
| `frontend/src/App.tsx`, `renderTopRightUI`; `frontend/index.html` (`.send-round`, `.btn-send`) | a "Send to Claude" button, `frontend/src/SendButton.tsx`, beside upstream's `CanvasToolbar` (left as upstream wrote it) and under it in a window below 1300px, shown only on a scene with the legend's `legend-send`: it draws a tick in it, from `src/core/send-tick.ts`, and saves through the ordinary sync, so the agent sees a person's tick (ADR-007 option 3). `syncToBackend` now resolves whether the save went through | `tests/browser/send-button.spec.mjs`, `tests/send-tick.test.mjs` |
| `framesAfterMembers` in `frontend/src/utils/scene.ts`, at the end of `prepareServerScene`'s ordering and of `prepareSceneUpdate` | holds a frame after its members in the tab: the editor inserts what a person draws in a frame directly below it, so with the frame first, as an agent draws it, a mark on a filled component could not be seen (T-038); upstream still hides it. One line of upstream's `scene-reload.spec.mjs` expects the new order | `tests/frame-stacking.test.mjs`, `tests/browser/frame-marks.spec.mjs` |
| `frontend/src/App.tsx`, the children of `<Excalidraw>`, `showOnCanvas`, `editAsPerson` and what uses it, the `tabChanged` call in `onChange`, and `UI_OPTIONS`; `frontend/index.html` (`.review-*`, `.round-controls`) | the review panel, `frontend/src/ReviewPanel.tsx` over `src/core/review-list.ts` (ADR-002), in Excalidraw's sidebar, widened by `frontend/src/ResizeHandle.tsx` through Excalidraw's own `--right-sidebar-width`; a sidebar docks from 1100px instead of 1229; it reads the tab's scene, and `noteServerRev` has it fetch the server's for who drew what; its Approve and Delete are a person's edits in the ordinary sync | `tests/browser/review-panel.spec.mjs`, `tests/review-list.test.mjs` |
| `src/core/render/index.ts`, `renderScene` | imports `excalidraw-node/` inside the function: upstream's static import has every CLI command, and the server's start, load jsdom before doing anything | `tests/cli-startup.test.mjs` |
| `src/core/normalize.ts`, `convertTextToLabel` and the update path | carries a label's `fontSize`, `fontFamily`, `textAlign` and `verticalAlign` from the shape onto its label (`LABEL_STYLE_KEYS` in `src/types.ts`), where upstream wraps the text alone and the label is drawn in the default font (`505e8fe`; T-013 is the export side). In the collision zone (rule 2) | `tests/server-contract.test.mjs`, `tests/frontend-echo.test.mjs` |
| `src/core/normalize.ts`, `prepareElement` | fills the style keys an author left out of a shape with a declared role, from `src/core/product-look.ts` (ADR-008) | `tests/product-look.test.mjs` |
| `src/core/expand-elements.ts`, `roundness` | an explicit `roundness: null` (square) stays square in an export; upstream 2.2.0 takes it for "not given" and writes the default corner | `tests/product-look.test.mjs`, *a square corner* |
| `src/core/render/index.ts`, `fonts.ts`, `text-metrics.ts` | the PNG path passes its SVG through `src/core/render/fallback-runs.ts`, so a symbol the bundled face lacks does not take its label into another face | `tests/fallback-runs.test.mjs` |
| `src/core/render/index.ts` | leaves a shape lying more than its frame's own size away from it out of the picture, from `src/core/render/off-frame.ts`: the frame clips it anyway, and resvg aborts the process on it | `tests/render-off-frame.test.mjs` |
| `src/types.ts` | our types inside upstream's file: `COMPONENT_ROLES` and `role`, `ChangeOrigin`, `ChangeRecord` and the change-log state, `ElementLabel`, `rev` / `origin` on an element (+93 −3) | `npm run type-check` |
| `src/core/canvas-client.ts`, `src/core/canvas-state.ts`, `src/cli/run.ts`, `src/cli/util.ts` | the hooks of our layer: the change-feed client (`getChanges`, `waitForChanges`, `MAX_WAIT_SECONDS`), the MCP change cursor, the `wireframe` / `changes` / `watch` commands, the two-tab warning (KI-7) | `tests/multi-client-guard.test.mjs`; `check-mcp-stdio`, *the fork's wireframe and review-loop tools are advertised* |
| `src/core/scene-io.ts` (import), `src/cli/commands/render.ts` | `repairOrderKeys` drops the order keys of a file exported before 2.1.1, which Excalidraw rejects (SPEC-002) | `tests/order-keys.test.mjs`; the `tests/legacy/` scene in `server-contract.test.mjs` |
| `src/core/render/excalidraw-node/dom.ts`, `scripts/excalidraw-node-entry.mjs` | the headless bundle also exports `prepareSceneUpdate`, and `prepareServerScene` takes `refreshDimensions`, so tests run the tab's own scene code (T-029) | `tests/scene-update.test.mjs` |
| `skills/excalidraw-skill/SKILL.md`, `references/cheatsheet.md`, `evals/evals.json` | upstream's skill files, grown by the wireframe reading, the review loop and the CLI binary (SKILL.md +287 −12): the likeliest text conflicts at a merge | `tests/role-docs.test.mjs` (the skill's role lists against `COMPONENT_ROLES`) |
| `scripts/check-durable-state.mjs`, `scripts/check-selection.mjs` | `EXCALIDRAW_NO_PERSIST=1` on the canvases they start: their "memory only" is upstream's, which forgets a scene on restart | `npm run test:durable` |
| `src/cli/commands/elements.ts`, `apply`, `delete`, `get` and `update` | `apply` deletes before it creates, so a patch can replace an id it deletes (T-022), and reads the whole patch first, so an unknown id changes nothing (T-033); `delete` and `apply` skip a label the server already removed; an exported label's id is answered with its shape's, from `src/core/label-ids.ts` | `tests/server-contract.test.mjs` |
| `prepareServerScene` in `frontend/src/utils/scene.ts` | keeps a text with no characters, which Excalidraw's restore marks as deleted: upstream's own check then refuses the whole scene, in a tab and in a render (T-037); upstream still does at `891b02d` | `tests/render-empty-text.test.mjs`, `tests/browser/empty-text.spec.mjs` |
| `frontend/src/App.tsx`, `frontend/src/utils/scene.ts` | `allowEmpty` in the sync body; `adoptServerScene` / `mergeAfterRestart` for a tab that outlives a restart | `tests/browser/server-restart.spec.mjs`; the `seed` helper of `scene-reload.spec.mjs` sends `allowEmpty` |
| `scripts/check-mcp-stdio.mjs`, `scripts/check-local-bind.mjs`, `scripts/check-render-parity.mjs`, `.gitignore` | upstream's checks: our three MCP tools must be advertised; the bind and parity checks run their canvas in memory (T-023). `.gitignore` keeps `tools/conventions/` out (rule 5) and commits `docs/`, `.claude/` and the fixture corpus | `npm run test:mcp`, `npm run test:bind` |
| `scripts/check-state-integrity.mjs` | upstream's file, carrying the three checks above, and a 30 s health wait where upstream's is 5 s (T-019) | — |
| `playwright.config.mjs` | upstream's file: a 60 s `webServer` timeout where upstream's is 15 s (T-019); `tests/browser/` holds seven specs of ours beside upstream's (`server-restart`, `tab-sync-reroute`, `cross-origin`, `send-button`, `empty-text`, `frame-marks`, `review-panel`) | `npm run test:canvas` |
| `vite.config.js`, `server.proxy` | `canvasProxy` from `scripts/vite-dev-proxy.mjs`: proxies the page's socket as well as `/api` and `/health`, and gives the dev page's own requests the canvas's Origin, so `npm run dev` passes the origin guard and another site's page still does not (T-017). Upstream's proxy has no socket entry, so its dev page never syncs | `tests/dev-proxy.test.mjs` |
| `package.json`, lock file | `@excalidraw/mermaid-to-excalidraw` `^2.2.2` (upstream `^1.1.3`), a dev dependency since #112, plus `npm audit fix`: 16 advisories on 2026-11-16, where `main`'s lock before the merge read 19 that day | `npm audit` |

At a merge the lock file conflicts: take upstream's, then run
`npm install -D @excalidraw/mermaid-to-excalidraw@^2.2.2` and `npm audit fix`, and read `npm audit`
again. `README.md` is ours: keep it and carry any new upstream feature over by hand. Its
[How it differs from upstream](README.md#how-it-differs-from-upstream) table is the reader's summary
of this file. Keep it current as the fork changes, not only at merges: a change a user would
notice (a ticket fix, an ADR built, a default or a tool count changed) updates its row, or adds
one, in the same commit. At every merge, also bring its upstream column and version up to date.

## Upstream 2.2.0, merged 2026-11-16

Taken on `merge/upstream-2.2.0` (SPEC-004) and landed on `main` as `c800fa8`, all 14 commits
from `96d9c21` to `81720ac`. It conflicted
in 14 files: 12 content conflicts and the two Dockerfiles, which #112 edits and we keep deleted.
`src/server.ts` was the hard one, with 11 hunks, because upstream now routes every store write
through `commitCanvasMutation` for its durable store. Our change log, the T-025 label cascade and the
per-element sync were rebuilt inside it rather than picked by side.

**Which store runs** (the owner, 2026-11-16): ours stays the default; upstream's is the opt-in.
Setting `EXCALIDRAW_DATA_DIR` turns upstream's on and ours off for that process, so a scene is never
saved twice. In that mode the change log does not survive a restart, and `changes` then starts again
from revision 0. Upstream's module is taken as written: without the variable its wrapper only runs
the mutation.

What it brought:

- **#148: the MCP file tools resolve symlinks and accept only scene and image types.** The CLI reads
  its files itself, so `import` and `render` are not restricted.
- **#149 `get_selection`**, as an MCP tool and as the CLI command `selection`: 30 tools now.
- **#141, #142 and #143**: `?element=` links resolve after load, the idle autosync loop stops after
  one click, and the dark theme survives copying.
- **#132**: Excalidraw scenes embedded in PNG files can be imported and rendered.
- **#138**: a configurable share target.
- **#112**: `@excalidraw/excalidraw`, the Mermaid converter and React move to `devDependencies`.
- **#130, #133 and #140: upstream's durable store**, now our opt-in: one directory and one
  `canvas-state-v1.json` for every port, behind a lock, with a checkpoint written before each
  mutation is acknowledged. It keeps elements, image files and snapshots.

What the merge found:

- **Upstream's rollback did not know our change log.** When its checkpoint refuses a write, it puts
  elements, files and snapshots back; our records of that write would have stayed. `commitTracked`
  in `src/server.ts` puts the log back with them. A test fails without it.
- **A shape the agent labelled did not name its label after a tab's sync.** Upstream's new
  embedded-PNG test caught it; the fork's sync had always done this. The tab expands the shorthand
  `label` into a bound text, and the sync kept the stored shape, which is right for authorship, but
  without the tab's reference to that text. Editors repair it on load; the store and a headless
  export did not carry it. The untouched shape now takes the reference, with no record.
- **Upstream's durable check cannot pass on Windows**, its own copy included: `child.kill('SIGTERM')`
  ends the process outright there, so no canvas releases its lock. Its three lock-released
  assertions are skipped on Windows only.
- **Upstream's memory-only checks assumed a canvas forgets its scene on restart.** Ours saves it by
  default, so the two scripts that start a canvas set `EXCALIDRAW_NO_PERSIST=1`.

Upstream's open pull request #74 (a token and an origin allow-list) is still open, so the origin
guard has nothing to reconcile with yet.
