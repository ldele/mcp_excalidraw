<!-- status: active · updated: 2026-12-23 · class: living -->

# KNOWN ISSUES

Open weaknesses, recurring failures, workarounds. Log a bug the second time it appears.

## KI-1 — `npx mcp-excalidraw-server` silently runs upstream's build
- **Symptom:** `wireframe` and `changes` fail as unknown commands, or a command behaves like a
  build without any of this fork's features.
- **Cause:** the unscoped name on npm is yctimlin's package. This fork is `@ldele/…` and unpublished,
  so `npx` resolves to upstream. It was the skill's own documented entry point until 2026-07-31.
- **Workaround:** `npm link` from the repo, then use `excalidraw-canvas`; or call
  `node <repo>/dist/bin.js` directly.
- **Real fix:** done for our own docs (skill, cheatsheet, evals, README all point at the binary).
  Anything outside this repo that memorised the old `npx` line is still wrong. See `FORK.md`.

## KI-2 — `.git` still carries the 2.8 MB `demo.gif`
- **Symptom:** the repo clones heavier than its working tree suggests.
- **Cause:** `demo.gif` was removed from the tree on 2026-07-31, but deleting a file does not remove
  its blob from history.
- **Workaround:** none needed; it is a clone-size cost, not a correctness one.
- **Real fix:** descoped. Evicting it means rewriting history, which is not worth it at this size.

## KI-3 — markup attribution has never been measured with a human
- **Symptom:** the attribution accuracy figure in `docs/ROADMAP.md` (measure 3) still rests on
  markup an *agent* drew imitating a human — 4 of 5. No person has drawn annotations and had them
  read back.
- **Cause:** the round was skipped three times on 2026-07-31 and once on 2026-08-01. It ran on
  2026-08-07 and got further than ever — but the loop was broken in a way that made annotations
  undetectable (below), and once that was fixed the session moved to feature design before any
  annotation was drawn.
- **Was:** "the loop has never run with a human." It has now, and it paid for itself before a single
  mark was made: the round exposed that opening a browser tab restamps every agent element `human`,
  collapsing `trustOrigin` and silently disabling markup detection for everything but freedraw.
  Fixed 2026-08-07 (`EDITOR_DEFAULTS` / `fieldsEqual` in `src/core/changes.ts`; DEVLOG same date) and
  verified live — elements now stay `agent` after a tab syncs. Detection works; nobody has yet drawn
  markup through it.
- **Workaround:** none needed. `tests/fixtures/annotated.excalidraw` pins all four attribution
  relations and `tests/frontend-echo.test.mjs` now pins the browser echo.
- **Real fix:** `docs/ROADMAP.md` PR 1 — one sitting with a person, now unblocked.
- **2026-11-17, round 1:** the owner marked up their dnd_crawler_rust wireframe (29 screens, the
  markup legend, 23 approval boxes) in the browser pane, and drew one mark: a green loop round all
  of S01, meaning "S01 is fine". Its intent read right (`fine`); its target did not, a heading
  inside the screen (KI-10). Pinned as `tests/fixtures/human-round-1.excalidraw`; since KI-10's
  fix the same day it binds to the screen and approves it. N = 1 measures nothing, so this stays
  open until a round has a sample worth a number.
- **2026-11-20, round 2:** the owner marked up SockCast, a nonsense three-screen wireframe drawn
  for the round, and sent it with the Send box (ADR-007), the first round run that way. Two review
  marks, a red loop round S03 and an orange loop round S02; asked afterwards, the person meant the
  whole screen each time, and both bound there (2 / 2). A third stroke was a missed tick across the
  Send box's corner: `changes` attached it to a list item 138px away, `wireframe` listed nothing.
  Pinned as `tests/fixtures/human-round-2.excalidraw`; baseline 10 / 11. Three human marks in two
  rounds, all whole-screen loops: still no number for marks on single components, so this stays open.
- **2026-11-17, round 2, not run:** the same scene was offered again, and the owner pointed out
  that it was already approved: there was nothing on it they wanted changed. Marks made up for a
  test would measure an imitation, as the agent-drawn corpus already does. **How to close this:**
  take the measurement from the next real review, when screens are drawn for a project and the
  owner marks them up because they want changes; read the round with `changes`, confirm each
  mark's target with the owner, and record it as round 2.
- **2026-12-23, round 3, set up and not run:** three screens of a review panel nobody had built. The
  owner, again, had nothing to change on a drawing that looked fine: "I won't have many complaints
  before testing it live". So the round comes from **something they have used**: the panel is built
  (DEVLOG 2026-12-23 (d)); when it annoys them, its real screens go on the canvas for marking. Ask
  what each mark meant **with the panel closed**, since it shows the match and would lead the answer.
  The rehearsal found T-038: until then a mark on a filled component could not be seen.
- **2026-12-23, round 3, by use:** the owner used the panel and had six points at once (DEVLOG
  2026-12-23 (e)), given in chat, not drawn. So use does bring the complaints, but marks on single
  components are **still unmeasured**.

## KI-4 — a note beside a card can bind to the wrong component
- **Symptom:** in `tests/fixtures/annotated.excalidraw`, the note "show VAT breakdown" sits level
  with the £48.00 totals card and binds to the CVC input two rows above it. 4 of 5 annotations in
  the corpus bind where a person would; this is the fifth.
- **Cause:** attribution measures edge-to-edge distance from a point outside every candidate. The
  totals card is wider, so its nearest edge is further from the note's centre than the smaller
  input's is, even though the note is vertically level with the card and not with the input.
  Vertical alignment carries intent here and is not weighted.
- **Workaround:** none needed yet — the reading names the target, so a wrong bind is visible rather
  than silent.
- **Real fix:** not attempted. Worth doing only on evidence from a real human round
  (`docs/ROADMAP.md` PR 1) — tuning attribution against one agent-drawn sample of 5 would be
  fitting to noise. Baseline and method: `tests/expected/attribution-baseline.json`.

## KI-5 — copy-pasting a component in the browser destroys its declared `role`
- **Symptom:** on 2026-08-07 a screen was duplicated in the canvas. The original tabs read
  `button "General"`; the copies read `button? "General"`. Copied header and footer bands lost their
  declared roles too and survived only because inference happened to re-guess them.
- **Cause:** `role` is our own property. Excalidraw does not carry it, so a copy made in the editor
  is a brand-new element built from the editor's representation and arrives via
  `POST /api/elements/sync` with no `role` at all. The original keeps its role because sync *merges*
  over the stored element; a copy has no stored element to merge with.
- **Workaround:** re-declare the role via `update <id> --set '{"role": "..."}'` after copying, or
  draw duplicates with `arrange duplicate` (server-side, preserves the role) instead of the editor.
- **Real fix:** `customData` (`docs/ROADMAP.md` Phase 2) is Excalidraw's sanctioned slot for
  app-specific metadata and would survive the editor's own copy path. **Unblocked 2026-08-07** —
  upstream's `.passthrough()` (`ecf3cac`) merged, so unknown props now survive the schema and the
  mechanism exists. Still needs building, and needs an ADR: moving `role` into `customData` changes
  the element contract. This KI is the concrete evidence for both that and the Phase 3 component
  library, which exists precisely to stop a role being a guess.

## KI-6 — `changes` will attribute a whole screen frame as an annotation
- **Symptom:** on 2026-08-07 a duplicated 1160x1180 screen frame was reported as
  `annotates [in-slug] rectangle "Slug" (192px away)` — a screen described as a comment on a 540x48
  input. `wireframe` did not make the same claim.
- **Cause:** `looksLikeAnnotation` (`src/core/changes.ts`) accepts any rectangle, ellipse or diamond
  whose background is unset or transparent, with **no size ceiling**. A screen frame is transparent
  by convention, so it qualifies. `findContainers` guards the *target* side ("a note beside a big
  panel is about something inside it") but nothing guards the *source* side — the thing doing the
  annotating.
- **Workaround:** none needed; the report names the target, so a wrong bind is visible rather than
  silent. `wireframe` was unaffected here only because `trustOrigin` was false at the time, which is
  now fixed — so this may become visible in `wireframe` too.
- **Real fix:** not attempted. The obvious rule is that anything large enough to *hold* components
  is structure, not markup — the same reasoning `findContainers` already applies to targets, applied
  to sources. Worth folding into the geometry lint rather than patching alone.

## KI-7 — two browser tabs on one canvas silently destroy each other's work
- **Symptom:** with two tabs open, elements are added and deleted in a loop and the canvas becomes
  unusable to draw on. On 2026-08-07 a full round of human markup — a text note, an ellipse and four
  freedraw strokes — was wiped this way; the change log showed **386 adds against 385 deletes**, the
  rev climbed past 700, and `changes` reported "1 change" because the adds and deletes cancelled.
  Nothing in any report said why. The markup is unrecoverable: change records store
  `id`/`kind`/`origin`/`at`/`elementType`, no geometry.
- **Cause:** every tab POSTs its *whole scene* to `/api/elements/sync`, and the handler treats an
  element absent from that payload as a human deletion (`src/server.ts`, "1. Elements the human
  deleted in the browser"). With one client that is correct. With two, each sync asserts its own
  view as complete truth, so tab A's sync deletes what tab B just added, and back again.
- **Workaround:** keep exactly one tab open. Since 2026-08-07 `changes` and `watch` warn loudly —
  on stderr and in-band in the report — when `/health` shows `websocket_clients > 1`, so the
  condition is visible before someone spends a round drawing into it. That is a guard, not a fix.
- **Across a server restart (T-023, 2026-10-23):** each tab that reconnects to a restarted server
  sends back, once, its own scene merged with the server's, so nothing either holds is dropped
  by that send. With two tabs open, the later one's copy wins on the elements both hold, and the
  loop above resumes with the next sync. One tab is still the rule.
- **Real fix:** not attempted. The server has to stop inferring deletion from absence in a single
  client's snapshot — a per-client baseline, or a scene sequence number carried on the sync. That is
  a protocol change in `src/server.ts` (collision zone, rule 2) and wants an ADR of its own.
- **Upstream, 2026-12-22:** https://github.com/yctimlin/mcp_excalidraw/pull/157 (open) carries that
  number: a sync sends the revision it was based on and a stale one is refused with 409. The
  refused tab then reloads the server's scene, which drops a stroke it had not saved, so taking
  it as it stands would lose the markup this entry is about. Adopting it needs that half changed.
- **2026-12-05, a third sighting (T-035):** a Scribe review round had two tabs connected; the header's
  Send button was reported as not registering, then still not with one tab (T-035, open).

## KI-8 — a push to this fork creates no workflow run; a dispatch does
- **Symptom:** `git push` to `main` lands (`pushed_at` moves, `git ls-remote` agrees) and
  `gh run list` shows nothing new. Four pushes on 2026-09-07 — `49afba0` at 07:42Z, `899c365` at
  08:46Z, then `65b6452` and `2948946` — and not one run. `gh workflow run ci.yml --ref main`
  at 07:47Z created a run and all six jobs passed; every dispatch since has too.
- **Cause:** open. `actions/permissions` says enabled, the workflow's API record says `active`
  (with an `updated_at` of 2026-07-24 — the upstream's, not this file's), the commit messages
  carry no skip token, and the `on: push` block is the one the dispatch used. The first guess —
  workflows enabled on the fork after the push — is out: the second push came an hour after a
  successful dispatch.
- **Workaround:** dispatch after each push: `gh workflow run ci.yml --repo ldele/mcp_excalidraw --ref main`.
  A dispatch also runs the Node 18–24 `compat` matrix, so it is the heavier run.
- **Real fix:** unknown until the owner looks at the fork's Actions tab logged in (the enable
  banner is owner-only; a logged-out view cannot exclude it). If no banner: a no-op edit to
  `ci.yml` and a push, then read the workflow record's `updated_at` — a re-registered workflow
  carries the push's date.

## KI-9 — a canvas server started by a test sometimes dies at boot on Windows (`0xC0000409`)
- **Symptom:** a test that boots its own canvas fails with `canvas server exited early (code
  3221226505)`, the native fail-fast status `0xC0000409`, and passes on the next run. Seen twice:
  2026-11-16, one Playwright run of three, in a restart test (SPEC-004, case 8); 2026-11-17, one
  `node --test` run of four, `server-contract.test.mjs` "a scene file it cannot read is moved
  aside" (SPEC-008). A different test each time; Windows 11, Node 24, both times.
- **Cause:** open. The process dies before it prints anything, so no JavaScript error reaches the
  test. Neither change in flight touched `src/server.ts`.
- **Workaround:** run the suite again; a real failure repeats, this has not.
- **Real fix:** unknown. A next look: capture the child's stderr and a Windows Error Reporting
  dump on the failure, and see whether it tracks the concurrent boots the suite runs.

## Resolved index

One line per resolved issue (ADR-023): mark the entry's heading `(RESOLVED 2026-07-31)` on the day
it is fixed; once it has aged past `[staleness] resolved_ki_days`, replace the full entry with a
line here and move its text verbatim to docs/archive/KNOWN_ISSUES-archive-NNN.md (backtick the
path once the archive file exists — the route gate then keeps the link honest). Numbers are never
reused; the archive keeps the detail.

- KI-10 — a mark round a whole screen cannot target the screen (RESOLVED 2026-11-17) → `docs/archive/KNOWN_ISSUES-archive-001.md`
- <!-- KI-N (RESOLVED 2026-07-31) — <one-line summary> → docs/archive/KNOWN_ISSUES-archive-001.md -->
