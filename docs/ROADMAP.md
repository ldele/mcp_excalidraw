<!-- status: active · updated: 2026-12-23 · class: living -->

# ROADMAP

North star: **the canvas as a design surface an agent and a person share**, where a drawing carries
enough structure to be read back as a specification. Everything below serves that.

## How we know the wireframe layer is getting better

Three measures, because "it looked right" has already proved too weak a bar once.

1. **Round-trip cleanliness** — draw a scene, read it back with `wireframe`, count `shape`
   fallbacks and unintended `?` marks. Both should be zero. The three wireframes drawn on
   2026-07-31 scored 91, 30 and 18 components at zero and zero; wireframes drawn before the
   conventions existed shipped 12+ undeclared placeholders.
2. **A fixture corpus** — built 2026-08-01 (PR 2). Five `.excalidraw` files plus their expected
   reading, run as tests: `npm run test:corpus`. This is what stops a role-inference tweak from
   silently regressing another shape. Spec: `docs/specs/SPEC-001-fixture-corpus.md`.
3. **Markup attribution accuracy** — of N human annotations, how many bind to the component a
   person would say they refer to. **10 of 11 in the corpus, eight of them agent-drawn**
   (`tests/expected/attribution-baseline.json`). The first mark a person drew, on 2026-11-17 (PR 1,
   round 1), was a miss: a green loop round a whole screen meaning "this screen is fine" bound to a
   heading inside it. KI-10's fix the same day made it a hit, and ADR-006 an approval. Round 2,
   on 2026-11-20, gave two marks, loops round two whole screens, both hits. Three marks, all
   round whole screens, are no measurement of marks on single components; the corpus figure is a
   regression guard, not evidence the loop works.

   The human round finally ran on 2026-08-07 and **the number is still untaken** — the loop turned
   out to be broken before any annotation could be drawn (opening a browser tab restamped every
   agent element `human`, which switched markup detection off entirely; fixed and verified live the
   same day). Worth stating plainly, because it is the measure this whole layer is judged on: four
   sessions in, every attribution figure we have was produced by an agent imitating a person.

4. **Drawing conformance** — measured from 2026-11-17 by `wireframe --lint` (SPEC-008): zero
   errors on the corpus fixtures that read as intended, on UI-Wizard's real dashboard and, after
   a recalibration the same day, on the owner's 29-screen dnd_crawler wireframe (SPEC-008
   § Recalibration).
   Before that, not measured. `wireframe --score` says whether the *reading*
   succeeded; nothing says whether the *drawing* follows the conventions it was drawn against. On
   2026-08-07 a footer 4.29px outside its frame produced "1 screen could not be named" — the symptom,
   two inferential steps from the cause. See PR 4.

## Phases

- **Phase 1 — Close the loop we already built.** Status: in progress — PR 2 and PR 3 landed
  2026-08-01. PR 1 ran on 2026-08-07 and found the loop broken at the browser boundary; the defect
  is fixed and verified, but the attribution measurement PR 1 exists to take is still untaken, so
  the item stays open. It needs a person, and roughly one sitting.
- **Phase 2 — Make the reader see more of the canvas.** Excalidraw carries structure we discard. Status: not started.
- **Phase 3 — Stop inferring, start declaring.** A component library makes a role a fact, not a guess. Status: not started.
- **Phase 4 — Wireframe to code.** Deliberately unplanned; see below. Status: not started.

## PR order (current phase)

| PR | Scope | Status | Spec |
|----|-------|--------|------|
| 1  | Run the two-way markup round with a human end to end; fix what it exposes | in progress — ran 2026-08-07, fixed what it exposed; round 1 of the measurement 2026-11-17 gave one mark (a miss, a hit since KI-10's fix); round 2, 2026-11-20, the first sent with the Send box, gave two marks, both hits (KI-3); round 3, 2026-12-23, was set up on a drawing and not run: marks come from screens the owner has used, so it waited for complaints about the review panel; six came the same day, in chat rather than as marks, so single components are still unmeasured | — |
| 2  | Fixture corpus + test harness: `.excalidraw` in, expected reading out | **done 2026-08-01** | `docs/specs/SPEC-001-fixture-corpus.md` |
| 3  | `wireframe --score`: emit fallback and uncertainty counts as a number | **done 2026-08-01** | — |
| 4  | Geometry lint: check a drawing against the conventions, report the cause | **done 2026-11-17** (`5c5daf6`) — `wireframe --lint`, eight rules calibrated on the corpus | `docs/specs/SPEC-008-geometry-lint.md` |

**Before PR 4:** the upstream merge is done (2026-10-07, § Upstream — taken ahead of T-001, the
2026-09-07 order reversed by Lucas). The three defects the merge left that were ours — bound-label
typography on export, the sync that deletes what a payload omits, the first-sync echo on
`strokeColor` / `fontFamily` — are fixed (T-012 to T-014, DEVLOG 2026-10-07 (b)), and so is the
rest of that echo: a wrapped label, a shape grown to fit its label, a bound arrow's first sync
(T-010, T-007, DEVLOG 2026-10-08 (g)). Still ahead of the lint: T-001 in `docs/TICKETS.md`, a
text element created without a size silently dropping out of the reading when no tab is open.

## PR 4 — the geometry lint

Agreed 2026-08-07. `--score` answers *"did the reading succeed?"*; the lint answers *"will this
drawing hold up?"* — and catches the failure one step earlier, at the cause rather than the symptom.

Every rule is already written in `skills/excalidraw-skill/references/wireframe-conventions.md` and
none of it is enforced:

| Check | Convention | Evidence |
|---|---|---|
| Element outside its frame by < 20px | §1 "a card poking 3px outside is not a child" | a footer 4.29px out became a phantom screen, 2026-08-07 |
| Row members not sharing a `y` | §1 "ragged values make the reading order shuffle" | — |
| Header / footer / sidebar spanning < 90% of its edge | §4 "a sidebar that stops short reads as a `card`" | — |
| Off-grid coordinates, wrong inset / gutter / column width | §1 measurements | — |
| Overlapping siblings; body text < 12px | §3 + SKILL.md Quality Checklist | — |
| An oversized "annotation" that is really structure | — | KI-6 |

**Shape decided in `docs/decisions/ADR-002-geometry-lint.md`** (accepted 2026-08-07): a `--lint`
flag on `wireframe` with the findings also under `lint` in `wireframe --json`, computed from
`readWireframe`'s own model so the lint can never disagree with the reader about containment;
two severities, with only reading-affecting rules as errors; reporting only, no exit-code gate
until the tolerances are calibrated. The browser panel landed on 2026-12-23 as a thin view over that
contract (`frontend/src/ReviewPanel.tsx`): the screens with their approval, the marks and the findings. Round history, fixing a
finding from the panel and answering a mark in it are not built.

**Before building:** the numeric tolerances are unvalidated (ADR-002 Confidence, ⚠). Calibrate them
against the five corpus fixtures — `undeclared-content.excalidraw` is already a deliberately bad
drawing and is the natural positive case — and record the chosen values with their evidence in a
SPEC alongside the code.

## Phase 2 — what the canvas already knows and we ignore

Measured against `src/` on 2026-07-31.

- **Element `link`** (30 refs, plumbed but unused for flows). Excalidraw elements carry a `link`. A
  button linking to `#screen-2` encodes navigation *without a drawn arrow*, which survives someone
  dragging things around in a way arrow binding does not. Arrows stay as the human-drawable form;
  links become the precise one.
- **Frames** (`frameId` 7 refs, `type: "frame"` zero). Excalidraw has real frames, with names and
  membership, and we model screens as plain rectangles instead. Frames would give containment for
  free and name screens without the heading heuristic. Listed as an open question in
  `.claude/CONTEXT.md` because it changes the drawing conventions.
- **`groupIds`** (25 refs). Used for grouping, never for reading. A group is a strong signal that
  several shapes are *one component*; the reader flattens them today.
- **Z-order.** Consulted for one thing since 2026-12-23: what a declared, filled `dialog` or `menu`
  covers was drawn before it and is not inside it (T-034). Not used to infer a dialog: a card above
  a dimmed rectangle covering a screen is one, and nothing else looks like that.
- **`customData`** (1 ref). Excalidraw's sanctioned slot for app-specific metadata. Our declared
  `role` rides elsewhere; `customData` is the durable home and would survive a round trip through
  the official editor.
- **Image and embeddable elements** (zero refs). A wireframe with a real screenshot pasted into it
  is a common redline workflow we cannot read at all.

Roles the vocabulary lacks: `tab-bar`, `toolbar`, `breadcrumb`, `badge`, `tooltip`,
`slider`, `toggle`, `stepper`, `fieldset`, `nav`. Add on evidence — a role earns its place when a
real drawing needed it, not from a list like this one. `progress` was the first to earn it
(T-003, 2026-11-20): declared only, its fill folded into it. `dialog` and `menu` followed (T-034,
2026-12-23), declared only as well.

Its own PR when it comes: **diffing two wireframes** (`wireframe --against v1.excalidraw`) to answer
"what changed in this design", which is what a reviewer actually asks.

## Phase 3 — the component library

The strongest move available, and it inverts the current design.

Excalidraw supports **libraries** (`.excalidrawlib`). Ship a UI kit whose components are already
styled to the drawing conventions *and already carry their declared role*. Drawing then becomes
dragging correct parts, and inference stops being load-bearing: a role is a fact the component was
authored with, not a guess from geometry and fill saturation.

That would make `references/wireframe-conventions.md` executable rather than advisory. Today it is a
document whoever draws has to remember to follow.

Depends on `customData` landing first (Phase 2), so roles survive a trip through excalidraw.com.

## Phase 4 — the coding layer

`wireframe` reports reading order and calls it "the order to generate markup in", and the skill says
to use it "before turning a wireframe into code" — but generation is left entirely to the calling
agent. There is no tool, command or plan for it. It has been run manually end to end (the
mlflow-drift-loop map card and method section were both built that way) and it works.

Treat it as an open idea, not a commitment. Deciding it needs an ADR, because "the reader emits
code" and "the reader stops at the reading" are different products.

## Upstream

The fork tracks `yctimlin/mcp_excalidraw`. Checking is rule 2 in `.claude/CONTEXT.md`. If upstream
ever lands wireframe work of its own, that is an ADR rather than a merge.

**Merged 2026-08-07** — the first time since the fork, at 14 commits of divergence, cleanly. Worth
recording *why* it was cheap, because it sets the policy: upstream has never touched
`wireframe.ts` or `changes.ts`, where nearly all of our work lives, and our diff in the one shared
file (`server.ts`) is additive rather than a rewrite. Divergence in our own layer is not an argument
against taking base fixes — and this merge fixed a live bug we had reproduced but not yet diagnosed
(`import` and `snapshot restore` were detaching every bound label, silently changing what a
wireframe read as; DEVLOG 2026-08-07).

The lesson for next time: merge cost grows with every commit we add to `server.ts`, so check at
session start as rule 2 says and take base fixes promptly rather than accumulating a deferral.

**Merged 2026-10-07** — upstream 2.1.2 at `96d9c21`, 25 commits, fifteen conflicting files
(SPEC-002; DEVLOG 2026-10-07). Deferred on 2026-09-07 at four commits because nothing in them was
live for us; taken a month later because three things had become so — our exported order keys were
invalid, a page that failed to load could wipe the canvas, and rendering needed a browser tab — and
upstream had fixed all three. The corpus read every fixture exactly as before.

Two lessons. **The deferral cost little this time and still was not free:** the conflicts stayed
small because upstream kept out of `wireframe.ts` and `changes.ts`, but the one real defect came
from a file git merged *without* a conflict — upstream's new `replace` path cleared the store past
our change log. After a merge, read every path that touches the element store, conflicted or not;
a test now covers this one. **A fix upstream makes for its own files does not reach files it
already wrote:** our scenes exported before 2.1.1 still carried the bad keys, and only `import` →
`export` repaired them until `repairOrderKeys` did it on read.

**Merged 2026-11-16** — upstream 2.2.0 at `81720ac`, 14 commits, fourteen conflicting files
(SPEC-004; DEVLOG 2026-11-16 (h)). Taken six weeks after 2.1.2, and before building ADR-003 to
ADR-005, because two things in it were live for us: a security fix to the MCP file tools (#148),
and the end of an autosync loop a single click started (#142). The corpus read every fixture as
before.

The lesson. **A wrapper that restores state on failure only restores the state it knows about.**
Upstream wrapped every store write in a commit that puts the store back when its checkpoint fails;
our change log lives beside the store, so a refused write would have left a record of a change that
never happened. No conflict marked it: the conflicts showed where our calls sat, not what upstream's
commit puts back, and it surfaced from reading that function before rebuilding inside it. The
second finding is the other side of the same coin: **upstream's new tests check things
ours never did.** One caught a gap as old as our per-element sync: after a tab's sync, a
labelled shape did not name its label. The third is smaller: upstream's tests run on Linux, and one of its
checks cannot pass on Windows, its own copy included.

**Merged 2026-12-23** — three commits after 2.2.0, up to `891b02d`, seven conflicting files
(DEVLOG 2026-12-23 (c)). Six kept our side; the seventh, the page, lost its header to upstream's
compact toolbar (#156), and our Send button moved beside it. The lesson: **a clean merge of a page
says nothing about how it looks.** Every test passed while Send pushed Sync and Clear off an 800px
window; a picture at four widths showed it, and a test at five now holds it.

**A base fix considered for upstream, 2026-10-08** — the first one. T-009: a bound arrow lost
the waypoints it was created with, in a function upstream wrote (`resolveArrowBindings`). It
reproduces on upstream alone, and the fix is kept here. Offering it there as one small pull
request was decided, prepared and tested, and then **held by the owner the same day**; nothing
was sent (SPEC-003; DEVLOG 2026-10-08 (c) and (d)).

Why offer one at all: a change we carry inside a function upstream edits is a conflict waiting at
the next merge, and a patch upstream takes removes it. The bar this one met, proposed as the bar
for the next (the session's wording — the owner decided this case, not a rule): it reproduces on a
clean checkout of upstream; the patch touches nothing of our own layer; and it comes with a check
in upstream's own test scripts. A fix that does not meet it stays a fork change and is named in
`FORK.md` § Keeping current with upstream, so the next merge knows where to look.

What holding this one adds to that bar (again the session's wording): **count our own use before
preparing the offer.** Here the count came last — three routed bound arrows, in one drawing, of
sixteen bound arrows in the saved scenes that were searched (DEVLOG 2026-10-08 (d)) — after the
patch, its check and the pull request's text were written, and the session's recommendation
turned on it. And show the
owner the pull request itself, with what a search of upstream's issues found, before asking
whether to send it.
