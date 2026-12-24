<!-- status: active · updated: 2026-12-23 · class: append-only -->

# SESSION — handoff baton

Append-only. Newest entry on top. Never rewrite a past entry; correct with a new one.

## 2026-12-23 (d) — Claude Code — the review panel's second version, from the owner's use; STAGED
- **Done (DEVLOG 2026-12-23 (e)):** the panel lists screens with Approve, deletes marks, widens, and
  lists a mark in about 80 ms instead of 1,480. A CLI command loads 194 files instead of 896. The legend no longer shows or explains Send (ADR-007
  amended); a canvas with the old legend works as before. The entry below is committed and pushed
  (`f901a58`); CI has not run on it.
- **Checked:** 394 node tests, 60 browser tests, a live round sent to `watch`, seven of the eight check scripts. `check-durable-state` missed its own 3.5 s limit on this busy machine and passed with a longer one. **Not run:** CI (KI-8).
- **Next:** the owner tries it. Then T-039, T-035. Single-component marks still unmeasured (KI-3).
- **Picks up:** any session here.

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
