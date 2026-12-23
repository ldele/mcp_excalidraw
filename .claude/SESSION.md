<!-- status: active · updated: 2026-12-23 · class: append-only -->

# SESSION — handoff baton

Append-only. Newest entry on top. Never rewrite a past entry; correct with a new one.

## 2026-12-23 (b) — Claude Code — upstream merged to `891b02d`; Send beside its toolbar; STAGED
- **Done (DEVLOG 2026-12-23 (c)):** the three commits are merged and pushed as `d4ad75b`, which **does not
  build**: it lacks `frontend/src/SendButton.tsx`. The staged commit adds it, with the narrow-window
  layout, its tests and the docs. `dist/` is rebuilt from the staged tree.
- **Checked:** 375 corpus and server tests, the eight check scripts, 44 browser tests, the page looked
  at in four widths. **Not run:** CI (KI-8).
- **Next:** push the fix, dispatch CI, then a round with marks on single components (KI-3).
- **Picks up:** any session here.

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
