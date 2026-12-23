<!-- status: active · updated: 2026-12-23 · class: append-only -->

# DEVLOG

One entry per logical change, newest first. Bounded (ADR-023): past `[budgets] devlog_max_entries`
the oldest entries rotate **verbatim** to `docs/archive/DEVLOG-archive-NNN.md` — see the pointer
below; never edit or summarize a past entry.

Older entries: [`docs/archive/DEVLOG-archive-001.md`](archive/DEVLOG-archive-001.md). Rotation
began on 2026-10-08; the archive holds everything older than the entries kept here (three since
2026-11-16).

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
