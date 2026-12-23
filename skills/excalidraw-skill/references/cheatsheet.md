# Excalidraw Skill Cheatsheet

## Defaults

- Canvas base URL: `EXPRESS_SERVER_URL` (default `http://127.0.0.1:3000`); CLI also accepts `--url <canvasUrl>`
- Canvas health: `GET /health` or `excalidraw-canvas status`
- Auto-start: any canvas-touching CLI command starts the server if it's down (opt out with `EXCALIDRAW_NO_AUTOSTART=1`)
- Saved scene: one file per port, `scene-<port>.json` beside the pidfile (`%LOCALAPPDATA%Excalidraw-Canvas` on Windows, `~/Library/Application Support/excalidraw-canvas` on macOS, `$XDG_STATE_HOME/excalidraw-canvas` on Linux), read back on start, change log included. `EXCALIDRAW_SCENE_DIR` moves it; `EXCALIDRAW_NO_PERSIST=1` keeps the scene in memory only
- `EXCALIDRAW_DATA_DIR` switches to upstream's store instead: one locked directory for every port, keeping elements, image files and named snapshots but **not the change log** across a restart. It turns the per-port file off, so only one store runs. Selection is never persisted.
- Sharing: `EXCALIDRAW_SHARE_UPLOAD_URL` and `EXCALIDRAW_SHARE_BASE_URL` select a self-hosted backend/app; defaults use excalidraw.com.
- PNG rasterizer timeout: `EXCALIDRAW_PNG_WORKER_TIMEOUT_MS` (default `120000` milliseconds).

## CLI Reference

`excalidraw-canvas <command>` (available after `npm link` in the repo). Not on npm: see FORK.md.
JSON results on stdout — except `describe` (plain text) and raw-content output when `--out` is omitted (`export` scene JSON, `screenshot --format svg`). Diagnostics on stderr. Exit codes: 0 ok, 1 error, 2 usage, 3 canvas unreachable, 4 browser tab required. Explicit `start` overrides `EXCALIDRAW_NO_AUTOSTART=1`.

### Server

| Command | Description |
|---------|-------------|
| `start` | Start the canvas server (detached); prints URL, pid, the elements it came back with and its scene file |
| `stop` | Stop the canvas server (identity-checked via `/health` — never signals foreign services) |
| `status` | Health, element count, renderers (`node` headless + browser tabs), scene file (`null`: memory only) |

### Elements

| Command | Description |
|---------|-------------|
| `add [file\|-]` | Batch create from a JSON array (file, `-`, or piped stdin); `--one '{...}'` for a single element |
| `apply [file\|-]` | Multi-op patch `{"create":[...],"update":[{"id":"a","set":{...}}],"delete":["id",...]}` in one call, run delete, then create, then update, so deleting and re-creating an id replaces it. An unknown id in `update` or `delete` stops the patch before anything is applied. Not atomic past that: an op the canvas refuses leaves the ones before it done |
| `get <id>` | Get one element. An export writes a shape's label as `<id>-label`; until a tab draws it the canvas keeps it on the shape, so get or update `<id>` |
| `query` | `--type rectangle` `--bbox x0,y0,x1,y1` `--filter locked=true` (typed; nested keys like `label.text=API` work) `--filter-json '{...}'` |
| `update <id> --set '{...}'` | Update one element |
| `delete <id> [...]` | Delete elements; a shape's bound label goes with it, and naming the label too is not an error |

### Scene

| Command | Description |
|---------|-------------|
| `selection` | Current `selectedElementIds` and `count`; last selection change among connected tabs wins |
| `describe` | AI-readable scene summary (ids, positions, labels, connections) — plain text |
| `wireframe [--json] [--score]` | Read the canvas as a UI: screens, nesting, component roles, reading order, navigation flows, annotations — plain text. `--score` emits only the pre-flight counts as JSON (`fallbacks`, `inferred`, `unnamedScreens`, `orphans`); `--json` carries them under `score` |
| `screenshot` | Headless PNG/SVG render of the canvas (no browser tab); `--out f.png|f.svg`, `--format png|svg`, `--scale 1-4`, `--dark`, `--padding N`, `--no-background`, `--ids a,b`, `--frame <id>`, `--no-embed-fonts`, `--embed-scene` (PNG only, opt-in), `--renderer browser` (use an open tab instead); PNG without `--out` → temp file path in JSON, SVG without `--out` → raw SVG |
| `render [file|-]` | Render a `.excalidraw` / `.excalidraw.md` / embedded-scene PNG file to PNG/SVG offline — no canvas server; same flags as `screenshot` |
| `export [--out f.excalidraw] [--format json\|obsidian]` | Scene as .excalidraw JSON (stdout without `--out`); a `.md` out path writes Obsidian's .excalidraw.md format |
| `import [file\|-] [--replace]` | Import .excalidraw JSON, Obsidian .excalidraw.md, or PNG with an embedded scene (merge by default; binary stdin supported) |
| `mermaid [file\|-]` | Render Mermaid onto the canvas (**browser tab required**) |
| `share` | Encrypted upload → shareable URL (excalidraw.com or a configured self-hosted target) |
| `clear --yes` | Wipe the canvas |
| `snapshot save\|list\|restore [name]` | Named canvas snapshots |

### Review Loop (two-way)

| Command | Description |
|---------|-------------|
| `changes [--since <rev>] [--json]` | What changed and who changed it, in design terms — plain text (defaults to everything since the server started) |
| `watch [--since <rev>] [--timeout 60] [--settle 1.5] [--json]` | Block until someone edits the canvas, then print the same report (defaults to waiting for what happens *next*). `--timeout` max **240s** — re-poll in a loop for a human round; `--json` carries `timedOut` |

Every mutation bumps a canvas **revision**; each report ends with `Cursor: rev N`.
Pass that back as `--since N` to see only what is newer. `--timeout` caps at 240s.

### Arrange

| Command | Description |
|---------|-------------|
| `arrange align --ids a,b,c --to left\|center\|right\|top\|middle\|bottom` | Align (≥2 ids) |
| `arrange distribute --ids a,b,c --to horizontal\|vertical` | Even spacing (≥3 ids) |
| `arrange group --ids a,b` / `arrange ungroup --group <groupId>` | Group membership lives on element `groupIds` |
| `arrange lock\|unlock --ids a,b` | Toggle edit lock |
| `arrange duplicate --ids a,b [--offset 20,20]` | Clone with offset |
| `look [scene.excalidraw --out new.excalidraw]` | Give a wireframe the product look: 1px lines, each role's corner, left-aligned rows. With no file, edits the canvas |

### Meta

| Command | Description |
|---------|-------------|
| `install-skill --dir <skills-root>` | Install this skill into an agent-chosen project/global skills root (replaces any existing copy) |
| `help [command]`, `--version` | Usage and version |

## MCP Tools (30 total)

### Element CRUD

| Tool | Description | Required params |
|------|-------------|-----------------|
| `create_element` | Create shape/text/arrow/line | `type`, `x`, `y` |
| `get_element` | Get single element by ID | `id` |
| `update_element` | Update element properties | `id` |
| `delete_element` | Delete element | `id` |
| `query_elements` | Query by type/filters | (optional) `type`, `filter`, `bbox` |
| `batch_create_elements` | Create many at once | `elements[]` |
| `duplicate_elements` | Clone with offset | `elementIds[]`, (optional) `offsetX`, `offsetY` |

### Layout & Organization

| Tool | Description | Required params |
|------|-------------|-----------------|
| `align_elements` | Align to left/center/right/top/middle/bottom | `elementIds[]`, `alignment` |
| `distribute_elements` | Even spacing horizontal/vertical | `elementIds[]`, `direction` |
| `group_elements` | Group elements | `elementIds[]` |
| `ungroup_elements` | Ungroup | `groupId` |
| `lock_elements` | Lock elements | `elementIds[]` |
| `unlock_elements` | Unlock elements | `elementIds[]` |

### Scene Awareness (Iterative Refinement)

| Tool | Description | Required params |
|------|-------------|-----------------|
| `get_selection` | Current selected element IDs and count; last selection change among connected tabs wins, in memory only | (none) |
| `describe_scene` | AI-readable scene description (types, positions, labels, connections, bounding box) — best for diagrams | (none) |
| `describe_wireframe` | Read the canvas as a UI: screens, containment tree, inferred component roles (`?` = low confidence), reading order, navigation flows, live annotations | (none) |
| `get_canvas_screenshot` | Returns a PNG of the canvas for visual verification (headless, no browser needed) | (optional) `background`, `dark`, `scale` (1-4), `padding`, `elementIds`, `frameId`, `embedScene` (PNG only, default false), `renderer` ("auto"|"node"|"browser") |
| `get_resource` | Get scene/library/theme/elements | `resource` |
| `get_canvas_changes` | What changed since you last looked, incl. human edits; attributes markup to the element it refers to | (optional) `since` |
| `wait_for_changes` | Block until a human edits the canvas, then return the same report | (optional) `since`, `timeoutSeconds`, `settleSeconds` |

### File I/O & Export

| Tool | Description | Required params |
|------|-------------|-----------------|
| `export_scene` | Export to .excalidraw JSON (a `.md` filePath → Obsidian .excalidraw.md) | (optional) `filePath` |
| `import_scene` | Import from .excalidraw JSON, Obsidian .excalidraw.md or embedded-scene PNG | `mode` ("replace"\|"merge"), `filePath` or `data` |
| `export_to_image` | Export to PNG/SVG (headless, no browser needed; SVG embeds fonts) | `format` ("png"\|"svg"), (optional) `filePath`, `background`, `dark`, `scale` (1-4), `padding`, `elementIds`, `frameId`, `embedScene` (PNG only, default false), `renderer` ("auto"\|"node"\|"browser") |
| `export_to_excalidraw_url` | Upload & get shareable URL (default excalidraw.com; configurable) | (none) |

### State Management

| Tool | Description | Required params |
|------|-------------|-----------------|
| `clear_canvas` | Remove all elements | (none) |
| `snapshot_scene` | Save named snapshot | `name` |
| `restore_snapshot` | Restore from snapshot | `name` |

### Viewport & Camera

| Tool | Description | Required params |
|------|-------------|-----------------|
| `set_viewport` | Control camera: zoom-to-fit all/selected elements, center one element without changing zoom, or manual zoom/scroll (needs browser); specify one mode per request | (optional) `scrollToContent`, `scrollToElementIds`, `viewportZoomFactor` (0, 1], `scrollToElementId`, `zoom`, `offsetX`, `offsetY` |

### Design Guide

| Tool | Description | Required params |
|------|-------------|-----------------|
| `read_diagram_guide` | Get design best practices (colors, sizing, layout, anti-patterns) | (none) |

### Conversion

| Tool | Description | Required params |
|------|-------------|-----------------|
| `create_from_mermaid` | Mermaid diagram to Excalidraw | `mermaidDiagram` |

Notes:

- **MCP file paths**: must stay inside `EXCALIDRAW_EXPORT_DIR` after resolving symlinks; broken symlinks are refused. Scene export: `.excalidraw`, `.json`, `.md`; import: the same plus `.png`; image export: `.png` / `.svg` matching format. CLI file I/O is unaffected.
- **Snapshots**: in memory by default; survive restarts only with `EXCALIDRAW_DATA_DIR`.
- **CLI + MCP**: Set `text` on shapes to label them (auto-converts to `label.text`). Use `startElementId`/`endElementId` on arrows.
- **Label typography**: `fontSize` / `fontFamily` / `textAlign` / `verticalAlign` passed next to `text` follow the text into the label. To colour the label text, pass the label object explicitly — `"label": {"text": "Save", "strokeColor": "#d03b3b"}` — because a shape's own `strokeColor` paints its border, not its caption.
- **Wireframe role**: `"role": "chart"` (or `table`, `button`, `card`, …) declares what a shape is; `wireframe` reports a declared role verbatim, without the `?`. Worth setting on every plot and table placeholder — their labels describe what they show, which inference can't read as "this is a chart".
- **CLI `apply.update`**: Update entries can use either direct fields (`{"id":"a","x":120}`) or a `set` object (`{"id":"a","set":{"x":120}}`). Do not mix both forms in one update entry.
- **Raw REST**: Use `"label": {"text": "..."}` for shape labels. Use `"start": {"id": "..."}` / `"end": {"id": "..."}` for arrow binding. (Different format!)
- `fontFamily` must be a string (e.g. `"1"`, `"helvetica"`) or omitted — do NOT pass a number.
- `points` accepts both `[[x,y]]` tuples and `[{x,y}]` objects.
- **Curved arrows**: Use `"roundness": {"type": 2}` with 3+ points for smooth curves. Use `"elbowed": true` for right-angle routing.
- Prefer creating shapes first, then arrows, then alignment/grouping.

## Canvas REST API (HTTP)

### Elements

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/selection` | Current selection: `{success, selectedElementIds, count}` |
| `GET` | `/api/elements` | List all elements |
| `GET` | `/api/elements/:id` | Get element by ID |
| `POST` | `/api/elements` | Create element |
| `PUT` | `/api/elements/:id` | Update element |
| `DELETE` | `/api/elements/:id` | Delete element |
| `DELETE` | `/api/elements/clear` | Clear all elements |
| `GET` | `/api/elements/search?type=...` | Search with filters (exact string match + bbox) |
| `POST` | `/api/elements/batch` | Batch create |
| `POST` | `/api/elements/sync` | Frontend scene sync — reconciles per element and records human edits. An empty scene against a non-empty canvas is refused (409) unless the body carries `"allowEmpty": true` |
| `POST` | `/api/elements/from-mermaid` | Mermaid conversion via frontend |

### Changes (review loop)

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/changes?since=N` | Change records after revision N: `{rev, truncated, reset, records[]}` |
| `GET` | `/api/changes/wait?since=N&timeout=60000&settle=1500` | Long-poll: resolves on the next change (or `timedOut: true`); `timeout` caps at 600000ms |

Each record is `{rev, kind: add|update|delete, id, origin: agent|human, at, elementType, label?, before?, after?}`.
`before`/`after` hold only the fields that differed, in canonical form.

### Export

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/export/image` | Render PNG/SVG headless: `{format, background?, renderer?: "auto"\|"node"\|"browser", dark?, scale?, padding?, elementIds?, frameId?, embedFonts?, embedScene?}` → `{data, renderer, width, height, warnings?}`; `embedScene` makes PNG editable (default false) |
| `POST` | `/api/export/image/result` | Frontend posts export result back |

### Viewport

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/viewport` | Set viewport/camera; body may include `scrollToContent`, `scrollToElementIds`, `viewportZoomFactor`, `scrollToElementId`, `zoom`, `offsetX`, `offsetY` (needs frontend) |
| `POST` | `/api/viewport/result` | Frontend posts viewport result back |

### Snapshots

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/snapshots` | Save snapshot `{name}` |
| `GET` | `/api/snapshots` | List snapshots |
| `GET` | `/api/snapshots/:name` | Get snapshot by name |

### System

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/health` | Health check (`websocket_clients` = open browser tabs, `renderers` = `{node, browser}`) |
| `GET` | `/api/sync/status` | Memory/WebSocket stats |

## Design Guide (quick version)

Stroke/fill pairs: `#e03131`/`#ffc9c9` red, `#2f9e44`/`#b2f2bb` green, `#1971c2`/`#a5d8ff` blue, `#9c36b5`/`#eebefa` purple, `#e8590c`/`#ffd8a8` orange, `#0c8599`/`#99e9f2` cyan, `#868e96`/`#e9ecef` gray.
Styling: `"fillStyle": "solid"` for crisp flat fills (default is sketchy hachure); `"strokeStyle": "dashed"` for zone borders / async arrows.
Sizing: shapes ≥ 120×60 with width ≥ `labelChars * 12`, fonts ≥ 16 (titles ≥ 20), gaps 40–80px (120px+ for labeled arrows), align to a 20px grid.
Order of work: background zones → primary shapes (with `text`) → arrows (bound via ids) → annotations → refine (align/distribute/screenshot).
MCP mode has the full guide behind the `read_diagram_guide` tool.

**Drawing a UI wireframe instead of a diagram?** Different rules — see `wireframe-conventions.md`. In short: frame at (120,120) 1160 wide, 32 inset, 1096 content, 16 gutter (so columns are 1096/540/354/262); structure neutral (`#14130f` ink, `#d7d5cc` border, `#ffffff` surface, `#fbfaf8` band) and interactive coloured (`#74c0fc`/`#1971c2` selected, `#dbeafe`/`#4dabf7` unselected); `"fillStyle": "solid"` always; declare `"role"` on every chart/table/image placeholder; verify with `wireframe`, not just `screenshot`.
