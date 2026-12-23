<!-- status: active · updated: 2026-12-23 · class: append-only -->

# SESSION — handoff baton

Append-only. Newest entry on top. Never rewrite a past entry; correct with a new one.

## 2026-12-23 (c) — Claude Code — hidden marks fixed (T-038); the review panel; STAGED
- **Done (DEVLOG 2026-12-23 (d)):** a mark on a filled component of a frame shows; the page has a
  "Review" panel with marks, their matches and the lint's findings. `dist/` is rebuilt. The entry below
  is committed and pushed (`2609158`), and CI passed on it.
- **Round 3, not run:** the owner had nothing to mark on a drawing. It waits for complaints from using
  the panel (KI-3). Ask what each mark meant with the panel closed.
- **Checked:** 386 corpus and server tests, the eight check scripts, 56 browser tests, the page looked at in 1280, 1024 and 390px, both themes. **Not run:** CI (KI-8).
- **Next:** the owner tries the panel on a real wireframe. Then T-039.
- **Picks up:** any session here; the round needs the owner at a tab.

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
