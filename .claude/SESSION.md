<!-- status: active · updated: 2026-12-23 · class: append-only -->

# SESSION — handoff baton

Append-only. Newest entry on top. Never rewrite a past entry; correct with a new one.

## 2026-12-23 — Claude Code — six consumer reports worked; `dialog` and `menu` roles; STAGED
- **Done (DEVLOG 2026-12-23, (b)):** T-032, T-033, T-034, T-036 and T-037 fixed and closed. T-035: the
  approval ticks are fixed; the Send box that did not register is not reproduced, and stays open.
  `dist/` is rebuilt, so every project on the linked binary has it. State files brought up to date.
- **Checked:** 375 corpus and server tests, the seven check scripts, 38 browser tests, a live round
  trip in a tab. CI was green on `396892d`; **not run** on this change (KI-8).
- **Next:** the upstream merge to `891b02d` (the owner's decision): seven files conflict, and #156
  replaces the header our Send button is in. Then a round with marks on single components (KI-3).
- **Picks up:** any session here, once this is committed; the owner runs the `git merge`.

## 2026-12-22 (b) — Claude Code (from UI-Wizard) — captured screens read and render; STAGED
- **Done (DEVLOG 2026-12-22 (b)):** the render crash on a shape far outside its frame is fixed; strokes in
  a declared icon are its parts; a control beside a title and description reads after both; fewer
  false `row-split` errors. `dist/` is rebuilt, so every project on the linked binary has it.
  The entry below is committed and pushed (`8688488`).
- **Checked:** the full gate. `check-local-bind` failed once under load, passed 3 of 3 alone. **Not run:** CI (KI-8).
- **Next:** the owner on upstream's 157, still; whether to offer the crash fix upstream.
- **Picks up:** any session here.

## 2026-12-22 — Claude Code (from UI-Wizard) — the product look; upstream's five PRs read; STAGED
- **Done (DEVLOG 2026-12-22, ADR-008 accepted):** a role brings its look at creation; `look` for older
  drawings; symbols no longer change a label's font in a PNG; shapes in a declared chart are its
  parts; an export keeps square corners. `dist/` is rebuilt, so every project on the linked binary has it.
- **Upstream:** 155 to 159 are open, none merged here. 157 (stale sync refused) bears on KI-7 and
  drops unsaved strokes as it stands: the owner's decision, then an ADR. `upstream/main` is one
  commit ahead (`4104b33`, our T-009 as #153): merging it conflicts in `check-state-integrity.mjs` only.
- **Checked:** 324 corpus tests, the seven check scripts, 37 browser tests. **Not run:** CI (KI-8). KI-10 moved to the archive.
- **Next:** the owner on 157.
- **Picks up:** any session here, after that.
