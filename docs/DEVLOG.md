<!-- status: active · updated: 2026-12-23 · class: append-only -->

# DEVLOG

One entry per logical change, newest first. Bounded (ADR-023): past `[budgets] devlog_max_entries`
the oldest entries rotate **verbatim** to `docs/archive/DEVLOG-archive-NNN.md` — see the pointer
below; never edit or summarize a past entry.

Older entries: [`docs/archive/DEVLOG-archive-001.md`](archive/DEVLOG-archive-001.md). Rotation
began on 2026-10-08; the archive holds everything older than the entries kept here (three since
2026-11-16).

## 2026-12-23 (d) — a mark on a filled button shows (T-038); the review panel
- **Why:** round 3 was set up on drawings of a review panel. Its rehearsal found marks saved and
  attributed but invisible, and the owner had nothing to mark: complaints come from using a thing, not
  from a drawing of it. Their choice: fix the bug, build a small panel, review that (KI-3).
- **T-038:** the editor puts what a person draws in a frame directly below the frame, and we draw the
  frame first, so every filled component covered the mark. The tab now holds a frame after its members
  (`framesAfterMembers`, `frontend/src/utils/scene.ts`). The server's order, the change log and the
  reading are as they were.
- **The panel:** `frontend/src/ReviewPanel.tsx`, in Excalidraw's own sidebar: marks with what each was
  matched to, and the lint's findings. The page runs `readWireframe` itself on `/api/elements`, through
  `src/core/review-list.ts`, so there is no route to add to upstream's `server.ts` and no second set of
  rules (ADR-002). It shows marks before they are sent: the hold is on the agent (ADR-007).
- **Rejected:** selecting a mark when it is shown. The next colour picked would recolour the component;
  it is outlined instead. Left for later: round history, fixing a finding, answering a mark.
- **Opens:** T-039. Below 1100px the panel lies over the canvas and closes when the canvas is clicked.

## 2026-12-23 (c) — upstream merged to `891b02d`; Send sits beside its compact toolbar
- **Why:** the owner's decision of the same day: three commits behind, one of them our own #153.
- **What:** seven conflicts. `server.ts`, the state check, `ci.yml`, `package.json` and the README keep
  our side and gain upstream's Obsidian check (#159). The page takes upstream's toolbar (#156) as
  written, and our button is a file of its own, `frontend/src/SendButton.tsx`. Below 1200px it hangs
  under the toolbar: beside it, it pushed Sync and Clear off an 800px window.
- **Broken in between:** the merge was committed and pushed (`d4ad75b`) before `SendButton.tsx` was
  tracked, so that commit does not build; the next one adds the file.
- **Upstream's open PRs, read against ours:** #157 refuses a stale tab's sync but then drops the
  stroke that tab had not saved, and brings a second revision counter (KI-7). #155 converts Mermaid
  without a tab, conflicts in twelve files, and half-fixes the label alignment we have (T-004).
- **Opens:** on a phone's width upstream's toolbar itself runs past the edge; ours to live with.

## 2026-12-23 (b) — `dialog` and `menu` roles, with their place over the screen (T-034)
- **Why:** a dialog drawn over its screen read `card?`, took in whatever lay under it, and the reading
  never said where it was. The owner chose both roles, declared only, as `progress` was (T-003).
- **What:** `src/core/overlay.ts`. A filled overlay covers what was drawn before it, so that stays the
  screen's; what is drawn after it, inside it, is its own. It belongs to its screen, not to a card it
  covers, or to the dialog it was opened from; it reads last, is named by its heading, and prints
  `over [s01], centre`. The lint skips its overlaps. Skill, look table and role lists follow; the
  recipe that drew a dialog as a frame of its own is gone. Fixture `dialog-menu`, drawn live: 21
  components, 0 fallbacks, 0 guesses, and no record from a tab's first sync.
- **Rejected:** inferring a dialog from a box over other boxes (a card overlapping by accident looks
  the same); geometry alone for what is inside (three covered rows would have been the dialog's).
- **Opens:** a dimmed layer over the whole screen still holds everything on it; the skill says not
  to draw one.
