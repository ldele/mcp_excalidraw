<!-- status: active · updated: 2026-12-22 · class: append-only -->

# SESSION — handoff baton

Append-only. Newest entry on top. Never rewrite a past entry; correct with a new one.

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

## 2026-11-23 (b) — Claude Code — T-009 sent upstream as #153; session closed; FORK.md STAGED
- **Done:** (a)'s close-out is committed and pushed as `6cbd167`. T-009 was rebased onto upstream
  2.2.0 and the owner opened yctimlin/mcp_excalidraw#153 (open, no comments yet). T-014 was ported
  too but held: upstream declined that guard in #122 and fixed the cause in #142.
- **Plan:** https://claude.ai/artifact/8xXsn5ivRXzjkJswTMLZ1s, checked against all 145 upstream
  issues and PRs. Next candidate T-017 waits on #153; each PR needs the owner's yes.
- **Where:** FORK.md's T-009 row (now pointing to #153) is staged. The PR checkout is
  `C:\Projects\mcp_excalidraw-upstream`, branch `t009-waypoints-2.2.0`; `t014-empty-sync.patch` is there.
- **Next:** check #153; CI still unrun since `6414461` (KI-8); PR 1 round 3 (KI-3).
- **Picks up:** a session with a browser pane, the owner at it for round 3.

## 2026-11-23 (a) — Claude Code — session closed; open items compiled; close-out STAGED
- **Done (2026-11-20 to 21, DEVLOG):** T-029/T-030, ADR-007 decided and built, T-002/T-003,
  PR 1 round 2 (2 of 2 hits), the header's Send button, T-031: all pushed, last `550a0e0`. (19 a)'s
  staged deny rules were committed since. Today: FORK.md gained 8 missing rows for upstream files
  we change; README rows corrected; a FRICTION line (`cpc-rotate`, 2nd).
- **Owner's list:** artifact https://claude.ai/artifact/9ENqkvK1rPwCwNARrTgEp4 (checks, piled
  decisions, ranked upstream candidates). CI has not run since `6414461` (KI-8): dispatch.
- **Next:** PR 1 round 3, marks on single components (KI-3); KI-6's size ceiling first if wanted.
- **Picks up:** a session with a browser pane, the owner at it for the round.
