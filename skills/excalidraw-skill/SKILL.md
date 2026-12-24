---
name: excalidraw-skill
description: Excalidraw canvas toolkit for creating, editing, and refining diagrams and wireframes on a live canvas shared with a human. Use when an agent needs to (1) draw or lay out diagrams and UI wireframes, (2) iteratively refine them by describing the scene and screenshotting its own work, (3) collect design feedback by reading what a person changed or annotated on the canvas, (4) export/import .excalidraw files or PNG/SVG images, (5) save/restore canvas snapshots, (6) convert Mermaid to Excalidraw, or (7) perform element-level CRUD, alignment, distribution, grouping, duplication, and locking. Primary interface is the bundled CLI (excalidraw-canvas <command>) which auto-starts the canvas server; MCP tools and a REST API are equivalent alternatives.
---

# Excalidraw Skill

## Step 0: Pick an Interface

Three interfaces drive the same live canvas. Pick the first one that applies:

1. **MCP tools** — if `excalidraw/*` tools (e.g. `batch_create_elements`) are in your tool list, prefer them: results land directly in your context, and screenshots come back as images without touching disk.
2. **CLI** (default when no MCP tools are present):
   ```bash
   excalidraw-canvas <command>
   ```
   Any canvas-touching command **auto-starts the canvas server** on `http://127.0.0.1:3000`.
   **A canvas comes back with the scene saved for its port**: a crash, a reboot or `stop`
   then `start` keeps the drawing and its change log. So a canvas you start may already
   hold someone's drawing — `describe` before you draw, and `clear --yes` only for a new
   one. `status` names the file; `EXCALIDRAW_NO_PERSIST=1` keeps the scene in memory only.

   > **Do not use `npx mcp-excalidraw-server`.** That name on npm belongs to the
   > upstream project this is forked from, and upstream has no `wireframe` or
   > `changes` command — so `npx` silently fetches a build without the features
   > this skill documents. This fork is private and unpublished. Make
   > `excalidraw-canvas` available with `npm link` from the repo (or call
   > `node <repo>/dist/bin.js` directly).
3. **REST API** (last resort, e.g. from application code): HTTP endpoints on `http://127.0.0.1:3000` — see `references/cheatsheet.md` for payloads. The server must already be running.

The canvas URL comes from `EXPRESS_SERVER_URL` (default `http://127.0.0.1:3000`). Screenshots and image exports render headless inside the canvas server, so you never need a browser tab to check your own work. Only mermaid conversion and viewport control need an open tab (CLI exits with code 4 when it's missing). Still tell the user the URL — opening it lets them watch you draw.

### CLI Quick Reference

Results are JSON on stdout — except `describe` (plain text) and raw-content output when `--out` is omitted (`export` scene JSON, `screenshot --format svg`). Diagnostics on stderr. Exit codes: 0 ok, 1 error, 2 usage, 3 canvas unreachable, 4 browser tab required (only `mermaid` and `screenshot --renderer browser`).

| Task | Command |
|------|---------|
| Start / stop / inspect server | `start`, `stop`, `status` |
| Create elements (batch) | `add elements.json` or `echo '[...]' \| add` or `add --one '{...}'` |
| Multi-op patch in one call | `apply patch.json` — `{"create":[...],"update":[{"id":"a","set":{...}}],"delete":[...]}`, run delete → create → update |
| Read one / query many | `get <id>`, `query [--type t] [--bbox x0,y0,x1,y1] [--filter k=v] [--filter-json '{...}']` |
| Update / delete | `update <id> --set '{...}'`, `delete <id> [...]` (a shape's label goes with it) |
| Read the current selection | `selection` (selected element IDs and count) |
| Understand the scene | `describe` (plain-text summary: ids, positions, labels, connections) |
| Read a UI wireframe | `wireframe` — screens, nesting, component roles, reading order, navigation, annotations |
| See the scene | `screenshot [--out f.png]` (PNG without `--out` → temp file path in JSON; SVG without `--out` → raw SVG) |
| Read what the human changed | `changes [--since <rev>]` — additions, edits, deletions in design terms, with markup attributed to its subject |
| Wait for the human to edit | `watch [--timeout 60]` — blocks until someone touches the canvas, then reports (`--timeout` max 240; re-poll in a loop) |
| Wait for a markup round to be sent | `watch --until-sent [--timeout 240]` — blocks until the person clicks the page's Send to Claude button, reports the round once, starts the next |
| Layout operations | `arrange align\|distribute\|group\|ungroup\|lock\|unlock\|duplicate --ids a,b,c [--to left\|horizontal\|...]` |
| Give a wireframe the product look | `look [scene.excalidraw --out new.excalidraw]` — clean 1px lines, each role's corner, left-aligned rows; with no file, edits the canvas. Leaves a person's marks alone |
| Scene files | `export [--out scene.excalidraw]`, `import [scene.excalidraw|-] [--replace]` — a `.excalidraw.md` out path writes Obsidian's format (see File I/O) |
| Mermaid → canvas | `mermaid [diagram.mmd|-]` (or stdin) |
| Snapshots | `snapshot save\|list\|restore <name>` |
| Share link | `share` (encrypted upload → excalidraw.com or a configured self-hosted URL) |
| Wipe canvas | `clear --yes` |
| Install / upgrade this skill | `install-skill --dir <skills-root>` (agent chooses project/global root) |

### Element Format (CLI and MCP)

The CLI and MCP tools accept the same agent-friendly format and normalize it automatically:

- **Labels**: put `"text": "My Label"` on any shape — converted to Excalidraw's bound-label format for you.
- **Label typography**: `fontSize`, `fontFamily`, `textAlign` and `verticalAlign` alongside `text` style the label (a shape has no font of its own, so they follow the text into it). `textAlign` `left` / `right` and `verticalAlign` `top` / `bottom` place the label 5px from that edge of its shape, in a tab and in a PNG; the default is centred. For label colour pass the label explicitly — `"label": {"text": "Save", "strokeColor": "#d03b3b"}` — since a shape's `strokeColor` is its border, and a label left to inherit it on a pale border is nearly invisible. Explicit `label` keys win over the shorthand.
- **Wireframe role**: `"role": "chart"` declares what a shape is, so `wireframe` reports it instead of guessing. Any role from the vocabulary is accepted; an unknown one is rejected by the API. A shape created with a role also gets that role's look (clean 1px line, its corner, a row's label at the left) for the style keys you leave out; see "The product look" in `references/wireframe-conventions.md`.
- **Arrow binding**: `"startElementId": "a"` / `"endElementId": "b"` — arrows auto-route to element edges.
- **fontFamily**: pass a string name (`"helvetica"`, `"cascadia"`, `"excalifont"`, ...) or string number `"1"`–`"8"`.
- **points**: both `[[x,y], ...]` tuples and `[{"x":..,"y":..}]` objects are accepted.
- **Patch updates**: in `apply`, update entries can use either direct fields (`{"id":"a","x":120}`) or a `set` object (`{"id":"a","set":{"x":120}}`). Do not mix both forms in one update entry.

**Raw REST is stricter**: labels must be `"label": {"text": "..."}`, bindings must be `"start": {"id": "..."}` / `"end": {"id": "..."}`. Only worry about this when POSTing to the API directly.

---

## Coordinate System

The canvas uses a 2D coordinate grid: **(0, 0) is the origin**, **x increases rightward**, **y increases downward**. Plan your layout before writing any JSON.

**General spacing guidelines:**
- Vertical spacing between tiers: 80–120px (enough that arrows don't crowd labels)
- Horizontal spacing between siblings: 40–60px minimum; give labeled arrows 120px+
- Shape width: `max(160, labelCharCount * 12)` to keep the label on one line
- Shape height: 60px single-line, 80px two-line labels
- Background/zone padding: 50px on all sides around contained elements

**Styling for a professional look:**
- `"fillStyle": "solid"` on shapes gives crisp flat fills — the default is a sketchy hachure pattern
- Pair pastel `backgroundColor` fills with their darker `strokeColor` (palette in the cheatsheet)
- `"strokeStyle": "dashed"` on zone borders and async arrows reads as "boundary / background"

---

## Layout Anti-Patterns (Critical for Complex Diagrams)

These are the most common mistakes that produce unreadable diagrams. Avoid all of them.

### 1. Do NOT use `label.text` (or `text`) on large background zone rectangles

When you put a label on a background rectangle, Excalidraw creates a bound text element centered in the middle of that shape — right where your service boxes will be placed. The text overlaps everything inside the zone and cannot be repositioned.

**Wrong:**
```json
{"id": "vpc-zone", "type": "rectangle", "x": 50, "y": 50, "width": 800, "height": 400, "text": "VPC (10.0.0.0/16)"}
```

**Right — use a free-standing text element anchored at the top of the zone:**
```json
{"id": "vpc-zone", "type": "rectangle", "x": 50, "y": 50, "width": 800, "height": 400, "backgroundColor": "#e3f2fd"},
{"id": "vpc-label", "type": "text", "x": 70, "y": 60, "width": 300, "height": 30, "text": "VPC (10.0.0.0/16)", "fontSize": 18}
```

The free-standing text element sits at the top corner of the zone and doesn't interfere with elements placed inside.

### 2. Avoid cross-zone arrows in complex diagrams

An arrow from an element in one layout zone to an element in a distant zone will draw a long diagonal line crossing through everything in between. In a multi-zone infra diagram this produces an unreadable tangle of spaghetti.

**Design rule:** Keep arrows within the same zone or tier. To show cross-zone relationships, use annotation text or separate the zones so their edges are adjacent (no elements between them), and route the arrow along the edge.

If you must connect across zones, use an elbowed arrow that travels along the perimeter — never through the middle of another zone.

### 3. Use arrow labels sparingly

Arrow labels are placed at the midpoint of the arrow. On short arrows, they overlap the shapes at both ends. On crowded diagrams, they collide with nearby elements.

- Only add an arrow label when the relationship name is genuinely essential (e.g., protocol, port number, data direction).
- If you're adding a label to every arrow, reconsider — it usually adds visual noise, not clarity.
- Keep arrow labels to ≤ 12 characters. Prefer omitting them entirely on dense diagrams.

---

## Quality: Why It Matters (and How to Check)

Excalidraw diagrams are visual communication. If text is cut off, elements overlap, or arrows cross through unrelated shapes, the diagram becomes confusing and unprofessional — it defeats the whole purpose of drawing it. So after every batch of elements, verify before adding more.

### Quality Checklist

After each `add` / `apply` / `batch_create_elements`, take a screenshot and check:

1. **Text truncation** — Is all label text fully visible? Truncated text means the shape is too small. Increase `width` and/or `height`.
2. **Overlap** — Do any shapes share the same space? Background zones must fully contain children with padding.
3. **Arrow crossing** — Do arrows cut through unrelated elements? If yes, route them around using curved or elbowed arrows (see Arrow Routing below).
4. **Arrow-label overlap** — Arrow labels sit at the midpoint. If they overlap a shape, shorten the label or adjust the arrow path.
5. **Spacing** — At least 40px gap between elements. Cramped layouts are hard to read.
6. **Readability** — Font size ≥ 16 for body text, ≥ 20 for titles.
7. **Zone label placement** — If you used `text`/`label.text` on a background zone rectangle, the zone label will be centered in the middle of the zone, overlapping everything inside. Fix: delete the bound text element and add a free-standing text element at the top of the zone instead (see Layout Anti-Patterns above).

If you find any issue: **stop, fix it, re-screenshot, then continue.** Say "I see [issue], fixing it" rather than glossing over problems. Only proceed once all checks pass.

---

## Workflow: Drawing a New Diagram

### Mermaid vs. Direct Creation — Which to Use?

**Use `mermaid` / `create_from_mermaid`** when: the user already has a Mermaid diagram, or the structure maps cleanly to a flowchart/sequence/ER diagram with standard Mermaid syntax. It's fast and handles conversion automatically, though you get less control over exact layout.

**Create elements directly** when: you need precise layout control, the diagram type doesn't map to Mermaid well (e.g., custom architecture, annotated cloud diagrams), or you want elements positioned in a specific coordinate grid.

### Steps (CLI shown; MCP tools are 1:1 — see cheatsheet)

1. Plan your coordinate grid — map out tiers and x-positions before writing JSON. (MCP mode: call `read_diagram_guide` for colors/sizing; the same guidance lives in `references/cheatsheet.md`.)
2. Fresh start: `excalidraw-canvas clear --yes`. The canvas reopens on the last scene saved for its port, so clear it for a new diagram — after `describe`, if it might be someone's drawing in progress. For a scene a script generates, `clear --yes` then add it all again is the intended way to redraw it: cheaper and safer than patching it element by element (T-005).
3. Create shapes and arrows in one call. Custom `id` fields (e.g. `"id": "auth-svc"`) make later updates easy:
   ```bash
   excalidraw-canvas add - <<'EOF'
   [
     {"id": "lb", "type": "rectangle", "x": 300, "y": 50, "width": 180, "height": 60, "text": "Load Balancer"},
     {"id": "svc-a", "type": "rectangle", "x": 100, "y": 200, "width": 160, "height": 60, "text": "Web Server 1"},
     {"id": "svc-b", "type": "rectangle", "x": 450, "y": 200, "width": 160, "height": 60, "text": "Web Server 2"},
     {"id": "db", "type": "rectangle", "x": 275, "y": 350, "width": 210, "height": 60, "text": "PostgreSQL"},
     {"type": "arrow", "x": 0, "y": 0, "startElementId": "lb", "endElementId": "svc-a"},
     {"type": "arrow", "x": 0, "y": 0, "startElementId": "lb", "endElementId": "svc-b"},
     {"type": "arrow", "x": 0, "y": 0, "startElementId": "svc-a", "endElementId": "db"},
     {"type": "arrow", "x": 0, "y": 0, "startElementId": "svc-b", "endElementId": "db"}
   ]
   EOF
   ```
   (The `-` positional is optional — with no file argument, `add` reads stdin.)
4. Set shape widths using `max(160, labelLength * 12)`.
5. `screenshot` → view the file → run the Quality Checklist → fix issues before the next batch.

---

## Arrow Routing — Avoid Overlaps

Straight arrows can cross through elements in complex diagrams. Use curved or elbowed arrows when needed:

**Curved arrows** (smooth arc over obstacles):
```json
{
  "type": "arrow", "x": 100, "y": 100,
  "points": [[0, 0], [50, -40], [200, 0]],
  "roundness": {"type": 2}
}
```
The intermediate waypoint `[50, -40]` lifts the arrow upward. `roundness: {type: 2}` makes it smooth.

**Elbowed arrows** (right-angle / L-shaped routing):
```json
{
  "type": "arrow", "x": 100, "y": 100,
  "points": [[0, 0], [0, -50], [200, -50], [200, 0]],
  "elbowed": true
}
```

**When to use which:**
- Fan-out (one source → many targets): curved arrows with waypoints spread to avoid overlapping
- Cross-lane (connecting to side panels): elbowed arrows that go up, then across, then down
- Long horizontal connections: curved arrows with a slight vertical offset

**Rule:** If an arrow would pass through an unrelated shape, add a waypoint to route around it.

This holds for bound arrows too: give `points` together with `startElementId` / `endElementId`, and
the points between the first and the last stay where you put them (offsets from the arrow's `x`,
`y`, as on any arrow). Only the two ends are re-anchored to their shapes' edges.

---

## Workflow: Iterative Refinement

Pairing `describe` with `screenshot` is what makes this skill powerful.

- **`describe`** (`describe_scene` in MCP) → structured text: element IDs, types, positions, labels, connections. Use it to know *what's on the canvas* before making programmatic updates (find IDs, understand bounding boxes).
- **`screenshot`** (`get_canvas_screenshot` in MCP) → PNG rendered headless from the canonical canvas state with Excalidraw's own renderer (no browser tab needed, a few ms). Use it for *visual quality verification* — it shows exactly what the diagram looks like, including truncation, overlap, and arrow routing. The CLI prints the saved file path as JSON; read/view that file. `--scale 2` for legibility on dense diagrams, `--ids a,b` or `--frame <id>` to zoom in on a part, `--dark` for dark mode.

**Feedback loop:**
```
add elements
  → screenshot → view → "text truncated on auth-svc"
  → update auth-svc --set '{"width": 220}' → screenshot → "overlap between auth-svc and rate-limiter"
  → update rate-limiter --set '{"x": 520}' → screenshot → "all checks pass"
  → proceed
```

## Workflow: Drawing a UI Wireframe

A UI wireframe is not a diagram with boxes — it is drawn against a different set of
rules, because it will be *read back* as an interface (by `wireframe`, below) and
turned into code. Follow **`references/wireframe-conventions.md`**: the layout grid,
the neutral-vs-accent palette split, per-component geometry recipes, when to declare
a `role`, and the pre-flight checklist.

The three rules that matter most, if you read nothing else:

1. **One screen = one native frame, named with its id and title, and everything fully
   inside it.** `{"id": "s01", "type": "frame", "name": "S01 — Sign in", …}`, with
   `"frameId": "s01"` on each member. The editor shows the name at any zoom, and the
   reading names the screen by it. A plain rectangle still reads as a screen, named by
   its heading; never put a label on one.
2. **Declare `role` on every chart, table, map and image placeholder.** Inference
   cannot recognise a plot labelled with what it *shows* ("PSI per feature · 0.25
   line"), and `shape` is what the next agent will build from.
3. **Structure is neutral, interactive is coloured.** Role inference keys off fill
   saturation, so a coloured card becomes a `button` and a white button becomes an
   `input`.

**Done means the round-trip closes**, not that the screenshot looks right:

```
draw → screenshot (looks right to a human?) → wireframe (reads right to an agent?) → fix → repeat
```

Those are different bars and the reading is the one that matters, because the reading
is what gets generated from. Run both.

## Workflow: Reading a UI Wireframe

`describe` gives you a flat list of shapes at coordinates. For a **user interface**
that is the wrong altitude — you need to know what is a screen, what sits inside
what, and which box is a button. `wireframe` (`describe_wireframe` in MCP) reads
the same canvas as a UI:

- **Screens and nesting** — every element is placed under the smallest element that
  contains it, so a card inside a screen inside nothing comes out as a tree. A native
  frame is always a screen, even empty, named by the frame's name; an element whose
  `frameId` names a frame belongs to it even where it crosses the frame's edge. A
  rectangle screen, and a frame with no name, is named after its own heading, or its
  header bar's text.
- **Component roles** — `button`, `input`, `heading`, `header`, `footer`, `sidebar`,
  `card`, `checkbox`, `radio`, `avatar`, `icon`, `list-item`, `divider`, `chart`, `table`,
  `progress`, `dialog`, `menu`, `image`, `text`. The reader has three more of its own: `screen` and `panel` for a
  frame and a structural region, and `shape` when nothing else fits (counted as a fallback only
  when inferred; a declared `shape` is deliberate). `progress` is declared only, on a bar's
  track: its fill is read as part of it. `dialog` and `menu` are declared only too, on a filled
  rectangle drawn last over its screen: the reading says where it sits (`over [s01], centre`).
- **Declared roles** — put `"role": "chart"` (or any role above) on a shape and the
  reader takes your word for it, reported without the `?`. A glyph needs it: with no label,
  a small square reads as `checkbox?` and a small circle as `radio?` until it says `icon`;
  `line`s inside it are its strokes. Do this for dashboard
  content: inference can read a label that says what a thing *is* ("Revenue chart",
  "12 rows of orders"), but a real dashboard labels a plot with what it *shows*
  ("PSI per feature · 0.25 line · drift region"), which no general word list can
  recognise. Declare the role when you draw it and the reading comes back exact.
- **Reading order** — children are numbered top-to-bottom, left-to-right within a
  row (`3.`, `3.1.`, `3.2.`), which is the order a person reads them and the order
  you should generate markup in. A full-height sidebar, or anything else with two or
  more stacked siblings beside it, reads as a column block before or after those rows.
- **Navigation** — arrows that cross from one screen to another are reported as
  flows: `button "Continue" [submit] → screen "Dashboard" [s2]`.
- **Annotations** — human markup currently on the canvas, each attached to the
  component it refers to, and tagged `[change]`, `[remove]`, `[question]` or `[fine]` when
  the person drew it in one of the four intent colours (ADR-004).
- **`Left out: the markup legend`** — the "How to mark up" frame you added for the person;
  it is never a screen, a component or a mark's target.
- **`· approved` / `· not approved yet`** on a screen's heading, and `Approved: 1 of 2
  screens.` — the screen's approval box, ticked by the person or not (ADR-005), or a green
  ring round the whole screen (ADR-006). The box itself is never listed as a component, and
  the tick is not an annotation; the ring is, attached to the screen.
- **Reading quality** — a block that appears *only when something is wrong*: how
  many components fell back to `shape`, how many screens could not be named, how
  many fell outside every frame. If you don't see it, the reading is clean.
- **Drawing quality** — a block that appears *only when the drawing is a few pixels from a
  different reading*: an element 4px outside the screen it was meant to be in, a header that
  stops short, a 29px square. Each line names the element and the fix. `wireframe --lint` adds
  the house-style advisories (ADR-002).
- **`size estimated`** after an entry — a text element you added without `width` and
  `height`. Its box is estimated from its font size and length (as `export` does)
  until a tab measures it; give text a size when its exact extent matters.

Use it before turning a wireframe into code, before reviewing someone's UI sketch,
and after a round of markup to re-read the updated design.

### Checking a drawing without reading it

`wireframe --score` emits the same counts as JSON and nothing else — use it when you
want to *gate* on the reading rather than read it:

```bash
excalidraw-canvas wireframe --score
```

```json
{ "screens": 1, "components": 21, "fallbacks": 0, "inferred": 0, "unnamedScreens": 0, "orphans": 0 }
```

`fallbacks`, `unnamedScreens` and `orphans` should all be **0** before you call a
wireframe finished — that is the pre-flight checklist in
`references/wireframe-conventions.md` §9, counted. `inferred` is the number of `?`
marks: fine on anything you would not mind being guessed wrong, worth declaring a
role on anything load-bearing. `wireframe --json` carries the same object under
`score`, alongside the full tree.

### Trust the `?`, and trust the numbers

Roles are **inferred** from geometry, style and wording — a rectangle is never
definitively a button. A trailing `?` means low confidence. Every entry also
carries its raw type and size, so you can disagree with the reading:

```
7. button "Continue"  [submit] rectangle 360x52 · fill #4c6ef5     ← confident
8. button? "Sign in with Google"  [google] rectangle 360x48 · fill #ffffff  ← guess
```

Roughly how the guesses are made — useful to know when you *draw* a wireframe you
want read back accurately:

- **button** — wide, short, and filled with a saturated or dark colour, or labelled
  with an action word ("Continue", "Save", "Sign in").
- **input** — wide, short, neutral fill with a border, or labelled with a field name
  ("Email", "Password", "Search…").
- **list-item** — same as above but one of several identically sized boxes stacked
  in a column.
- **header / footer / sidebar** — a strip pinned to an edge of its container,
  spanning most of that edge.
- **heading** — a text element at font size ≥ 20.
- **checkbox / radio** — a small square / circle ≤ 28px. Text immediately to its
  right becomes its label rather than a separate component.
- **divider** — anything ≤ 6px thin and ≥ 40px long.

So: fill your primary buttons with a real colour, leave inputs white with a border,
draw each screen as a named frame (or give a rectangle screen a heading or a header
bar), and put every screen's contents fully inside it. A wireframe drawn that way
reads back cleanly.

**If it isn't a wireframe**, the report says so — `0 screens` plus a warning when the
canvas is really a flowchart. Use `describe` for diagrams.

## Workflow: Two-Way Design Review (wireframes & UX)

The canvas is shared: you draw on it, and so does the person you are working with.
`changes` / `get_canvas_changes` is how you find out what *they* did. Use this
whenever you are proposing UI, a layout, or a flow that the user should react to —
it is far cheaper and more precise than asking them to describe edits in prose.

**The loop:**

1. **Draw** the wireframe (`add` / `batch_create_elements`), with an approval box in
   each screen's top-right corner (`s01-approval`, `references/wireframe-conventions.md`
   § 8), then `screenshot` and run the Quality Checklist.
2. **Hand over the pen.** First put the legend on the canvas, so the person can see how to
   mark up without asking (`references/wireframe-conventions.md` § 8):
   ```bash
   excalidraw-canvas apply skills/excalidraw-skill/references/markup-legend.json
   ```
   Then tell the user explicitly what to do, in canvas terms:
   > "The sign-in wireframe is on the canvas at http://127.0.0.1:3000, with a 'How to
   > mark up' key beside it. Circle, scribble on, or write next to anything: red to
   > change it, orange to remove it, blue for a question, green when it is fine. The
   > 'Review' button at the top right lists the screens, and I would like your approval of
   > S01 and S02: click Approve beside each one that is done. Click 'Send to Claude' when the
   > whole round is done. I won't look until you do."

   Name the screens you want approved. The Review panel also lists each mark with the
   component it was matched to, so the person can delete a wrong one and draw it again
   before sending.
3. **Wait for the send** with `watch --until-sent` (`wait_for_changes` with
   `untilSent: true`), and do nothing else meanwhile (ADR-007): do not read the
   canvas, do not draw on it, do not comment on it in chat. The person's edits are
   held back from `changes` and `wireframe` until they send the round anyway;
   `describe` and `screenshot` are not held, so leave them alone too. On timeout it
   says how many edits are waiting — call it again.

   **`--timeout` cannot exceed 240 seconds** (exit code 2 if you ask for more):
   Node aborts a response whose headers take longer than 300s, so the long-poll
   has to return first. A human markup round takes far longer than four minutes,
   so **expect to re-poll in a loop** rather than reaching for one long wait.
   Nothing is missed between polls: the round is everything since the box was
   last cleared. With no legend on the canvas `--until-sent` exits 2 and says to
   apply the legend; plain `watch` (first edit, then a quiet moment) still works for
   a canvas without one.
4. **Read the round once**, whole, and answer in chat. The report is the round; it
   starts the next round itself. Then *act on it*:
   apply the edits to the code/design, or update the wireframe and go round again.
   For UI work, follow up with `wireframe` to re-read the marked-up design as an
   interface — the report tells you what moved, the wireframe reading tells you what
   the design now *is*. A screen marked `· approved` is done: leave it alone unless
   the person says otherwise.

**The user must have the canvas open in a browser.** Edits only reach the server
from an open tab — that is the transport. If `watch` keeps timing out, check this
before assuming the user is idle.

**Exactly one tab, and say so when you hand over the pen.** Every tab POSTs its
whole scene, and the server reads "absent from this payload" as "the human
deleted it" — so two tabs delete each other's elements in a loop and destroy
markup as it is drawn, unrecoverably (KI-7). `changes` and `watch` warn when more
than one is connected, on stderr and in the report; `watch` warns *before* it
waits. **Never ignore that warning and let someone start drawing.** Tell them to
close the extras, then confirm with `/health` that `websocket_clients` is 1.
Be careful not to cause it yourself: asking the user to "open the canvas" a second
time after a server restart is how it usually happens. The tab they have reconnects
by itself and gives a restarted server back whatever it lacks (T-023) — say *wait
for the dot at the top right of the tab you already have to turn green*.

### Reading the report

```
### Added (2)
  [note-1] text "Make this full-width and the primary CTA" at (470, 360) — by human
      ↳ annotates [submit] rectangle "Log in" (40px away)
  [circle-1] ellipse at (60, 130) size 380x68 — by human
      ↳ circles / marks [email] rectangle "Email"

### Edited (1)
  [submit] rectangle "Log in" — by human
      moved down 60px — (70, 290) → (70, 350)
      resized 360x52 → 360x64
      text "Continue" → "Log in"
```

- **`by human` vs `by agent`** — your own writes are tracked too, so you can tell
  your changes from theirs. Only `by human` entries are feedback.
- **`by human · change`** — the mark's colour says what it asks for: `change`, `remove`,
  `question` or `fine` (ADR-004). No tag means another colour; read it as a change request.
  `intent change → fine` under an edit means the person recoloured their mark.
- **`↳ approves screen [s01] …`** — the mark was drawn inside that screen's approval box, or
  the person filled it, or rang the whole screen in green: the screen is done. `withdraws approval of` means the fill came off.
- **What the editor does by itself is not an entry.** Opening the canvas measures text, wraps a
  label to its shape, grows a shape that is too small for its label and gives a bound arrow its
  box. None of that is reported, and a shape the editor grew is stored at its new size.
- **The `↳` line is the point.** Free-standing notes, circles, scribbles and arrows
  a person adds are attributed to the element they refer to — `points at` (a bound
  arrow), `circles / marks` (drawn around it), `sits on` (drawn over it), or
  `annotates` (drawn beside it, with the gap). A note attributed to `[submit]` is a
  change request for the submit button; read it as such.
- **Background panels are never `annotates` targets.** Anything holding two or more
  other elements is treated as structure, so a note beside a screen frame is
  attributed to the nearest real component instead.
- **Cursor.** Every report ends with `Cursor: rev N`. The MCP tools remember it, so
  calling them with no arguments always yields "what's new since last time". From
  the CLI, pass `--since N` yourself.

### Notes

- Moving a shape drags its bound arrows along, and those reroutes are reported as
  `by agent` — ignore them as feedback.
- A person retyping a shape's label is reported as a change to **the shape**
  (`text "Continue" → "Log in"`), not as a separate text element.
- If a report says the log is truncated or the cursor is ahead of the canvas (the
  server restarted without its saved scene: `EXCALIDRAW_NO_PERSIST=1`, or the file was
  lost), fall back to `describe` for the full current state. A server that came back
  with its scene keeps the change log, so the cursor still holds.

## Workflow: Refine an Existing Diagram

1. `describe` to understand current state — note element IDs and positions. If the user refers to selected elements, use `selection` (`get_selection` in MCP) to get their IDs. The last selection change among connected tabs wins; selection is in memory only.
2. Identify elements by `id` or label text (not by x/y coordinates — they change).
3. `update <id> --set '{...}'` to resize/recolor/move; `delete <id>` to remove; or bundle everything in one `apply` patch. **Bound arrows re-route automatically when you move or resize their endpoints** — no need to delete and recreate them.
4. `screenshot` to confirm the change looks right.
5. If updates fail: check the ID exists with `get <id>`; unlock with `arrange unlock --ids <id>` if locked.

## Workflow: Mermaid Conversion

```bash
echo 'graph TD
  A[Client] --> B[API]
  B --> C[(DB)]' | excalidraw-canvas mermaid
```
Requires an open browser tab (conversion runs in the frontend; exit code 4 tells you to open the canvas URL). Afterwards `screenshot` to verify layout. If the auto-layout is poor (nodes crowded, edges crossing), find problem elements with `describe` and reposition them with `update`.

## Workflow: File I/O

- Export scene: `export --out diagram.excalidraw` (no `--out` → JSON to stdout)
- Import scene: `import diagram.excalidraw` (append) or `import diagram.excalidraw --replace`
- Image: `screenshot --out diagram.png` / `screenshot --format svg --out diagram.svg` (headless; SVGs embed their fonts)
- Editable PNG: `screenshot --out diagram.excalidraw.png --embed-scene` (PNG only, off by default; MCP: `embedScene: true`). `import diagram.excalidraw.png` or `render diagram.excalidraw.png --out preview.png` reads the embedded scene.
- Offline: `render diagram.excalidraw --out diagram.png` renders a saved file without the canvas server (CI-friendly, same flags as `screenshot`)
- Share link: `share` — encrypts the scene and returns a shareable excalidraw.com URL (or a self-hosted instance when `EXCALIDRAW_SHARE_UPLOAD_URL` / `EXCALIDRAW_SHARE_BASE_URL` are set)

MCP file paths are restricted to `EXCALIDRAW_EXPORT_DIR`, with symlinks resolved and broken symlinks refused. Scene export accepts `.excalidraw`, `.json` and `.md`; import also accepts embedded-scene `.png`; image export accepts `.png` or `.svg` matching the format. CLI file I/O is unrestricted by this setting.

This is how diagrams live in a repo: commit the `.excalidraw` file, and re-`import` + edit + `export` it when the architecture changes. The scene the canvas saves for its port is a safety net between exports, not a home for the drawing: it sits outside the repo, one per port, and the next drawing on that port replaces it.

### Obsidian vaults: use `.excalidraw.md`

Check the destination before writing: if any ancestor directory contains `.obsidian/`, it is an Obsidian vault. A raw `.excalidraw` file there opens in the Excalidraw plugin only in **compatibility mode** ("Convert to new format" warning), gets no block references or vault-wide search, and default Obsidian Sync skips non-`.md` files. Give the export a `.excalidraw.md` extension and the CLI writes the plugin's native format automatically:

```bash
excalidraw-canvas export --out "$VAULT/diagrams/system-map.excalidraw.md"   # .md → Obsidian format (or force with --format obsidian)
excalidraw-canvas import "$VAULT/diagrams/system-map.excalidraw.md" --replace  # reads both plain and compressed Drawing blocks
```

Round-trips are safe: text-element block references follow the plugin's own id rules, so re-importing, editing, and re-exporting the same file keeps links from other notes intact.

## Workflow: Snapshots

1. `snapshot save <name>` before risky changes.
2. Make changes, evaluate with `describe` / `screenshot`.
3. `snapshot restore <name>` to roll back if needed. `snapshot list` shows what's saved.

By default, snapshots are in memory and lost on restart. Set `EXCALIDRAW_DATA_DIR` on the canvas server to persist elements, image files and named snapshots; only one process can own the directory.

## Workflow: Duplication

`arrange duplicate --ids a,b --offset 40,40` (default offset 20,20). Useful for repeated patterns or copying layouts.

## Error Recovery

- **Exit code 3 (canvas unreachable)?** Auto-start is disabled (`EXCALIDRAW_NO_AUTOSTART=1`) or a non-loopback `EXPRESS_SERVER_URL` is set. Run `start` explicitly or fix the env.
- **Exit code 4 (browser required)?** Only `mermaid` and `screenshot --renderer browser` need an open tab. Open `http://127.0.0.1:3000` in a browser and retry, or drop `--renderer browser` — screenshots and image exports render headless.
- **Elements not appearing?** Check `describe` — they may be off-screen. In MCP mode, use `set_viewport` with `scrollToContent: true`, or `scrollToElementIds` plus optional `viewportZoomFactor` to focus on a specific subgraph; in a browser, press the zoom-to-fit button.
- **Arrow not connecting?** Verify element IDs with `get <id>`. Make sure `startElementId`/`endElementId` match existing element IDs.
- **Canvas in a bad state?** `snapshot save` first, then `clear --yes` and rebuild. Or `snapshot restore` to go back.
- **Element won't update?** It may be locked — `arrange unlock --ids <id>` first.

---

## References

- `references/cheatsheet.md`: full CLI reference, the 30 MCP tools, REST API endpoints + payload shapes, and the diagram design guide (colors, sizing).
- `references/wireframe-conventions.md`: how to **draw** a UI wireframe — layout grid and column widths, the structure/interactive palette split, typography scale, component geometry recipes, role declaration, flow arrows, annotation gestures, and the pre-flight checklist. Read it before drawing any UI.
