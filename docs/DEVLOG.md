<!-- status: active · updated: 2026-12-23 · class: append-only -->

# DEVLOG

One entry per logical change, newest first. Bounded (ADR-023): past `[budgets] devlog_max_entries`
the oldest entries rotate **verbatim** to `docs/archive/DEVLOG-archive-NNN.md` — see the pointer
below; never edit or summarize a past entry.

Older entries: [`docs/archive/DEVLOG-archive-001.md`](archive/DEVLOG-archive-001.md). Rotation
began on 2026-10-08; the archive holds everything older than the entries kept here (three since
2026-11-16).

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

## 2026-12-23 — consumer reports: T-032, T-033, T-036 and T-037 fixed, T-035 in half
- **Why:** six reports from other projects waited in the ticket inbox, the oldest since 2026-11-16.
- **What:** T-037, worse than reported: one empty text kept a browser tab from loading the drawing at
  all, not only a render; `prepareServerScene` keeps it. T-035: a stroke that starts in an approval
  or Send box and runs out of it is a tick, if no larger than the box is long; that was the three
  approval boxes. Its Send box is **not explained**: the stroke as reported passes the old rule too. T-036: an arrow end
  drawn square to its shape stays square (`src/core/arrow-ends.ts`). T-033: `apply` reads the whole
  patch first, so an unknown id changes nothing, and `<id>-label` is answered with its shape. T-032
  was T-026's bug; its live remainder was text drawn with no `fontSize`, which came back as a person's.
- **Checked:** the tests for each fault failed on the old code. Suite results are in the baton.
- **Rejected:** counting any stroke that starts in a box (a loop round the screen may start there);
  sending an update for `<id>-label` on to the shape (the report's one set a position, which a label
  does not have).
- **Upstream:** `891b02d`, three commits ahead. Merge deferred to the next change (the owner, today):
  #156 replaces the header our Send button is in. `server.ts` was edited with that known (rule 2).
