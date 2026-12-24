<!-- status: active · updated: 2026-12-23 · class: living -->

# CONTEXT — mcp_excalidraw

**Stack:** Node ≥ 20, TypeScript, ESM (`"type": "module"`), built by `tsc` to `dist/`. Frontend is
React 18 + Vite wrapping `@excalidraw/excalidraw` (`^0.18.0`, resolving to 0.18.1). Express canvas
server on `http://127.0.0.1:3000`. Package manager: npm.
**Goal:** give a coding agent a live Excalidraw canvas it can draw on, read back *as a user
interface*, and share with a human who marks it up. The differentiator over upstream is the
wireframe layer: a drawing is finished when `wireframe` reads it back as what you meant, not when
the screenshot looks right.
**Current phase (2026-12-23):** the fork stands on its own (renamed, private, `FORK.md`) and has
taken four upstream merges: 2026-08-07; 2026-10-07, upstream 2.1.2 (SPEC-002); 2026-11-16,
upstream 2.2.0 at `81720ac` (SPEC-004), on `main` as `c800fa8`. That merge brought upstream's opt-in
store: ours stays the default, and `EXCALIDRAW_DATA_DIR` switches to upstream's for a process.
The fourth, on 2026-12-23 (`d4ad75b`), took three commits up to `891b02d`: our own waypoint fix
(#153), a cap on Obsidian decompression (#159), and a compact toolbar in place of the header (#156),
with our "Send to Claude" button beside it.

Built, each with its ADR: screens as named frames (ADR-003); a mark's intent is its colour (ADR-004);
an approval box per screen, or a green ring round it (ADR-005, ADR-006); markup held until the
person sends it, by the legend's box or the page's button (ADR-007, SPEC-009); the geometry lint
(ADR-002, SPEC-008); a role brings the product's look (ADR-008). `progress`, `dialog` and `menu` are
declared roles, never inferred (T-003, T-034). The page has a review panel: the screens with an
Approve button each, a person's marks with what each was matched to, and the lint's findings (ADR-002,
ADR-005). The page's button is the only way to send a round (ADR-007, amended 2026-12-23). Open tickets: T-035 (a Send box and button
that did not register, not reproduced) and T-039 (a relabelled see-through placeholder reads as a mark).

PR 1, the human markup round, ran on 2026-11-17 and 2026-11-20: three marks by a person, all loops
round whole screens. Marks on single components are still unmeasured (KI-3).
**Next:** the owner tries the second version of the review panel, built from their first use of it.
Marks on single components wait for something they would rather point at than describe (KI-3).
CI on this fork runs only by `workflow_dispatch`; a push makes no run (KI-8). The last run passed on
`2609158` (2026-12-23).

## Locked settings
<!-- change only via an experiment/ADR; list the setting + its locked value + where enforced -->
- **Package `@ldele/mcp-excalidraw-server`, `"private": true`** — the unscoped name on npm belongs to
  upstream. Enforced: `private` makes a stray `npm publish` fail. Rationale in `FORK.md`.
- **Binary is `excalidraw-canvas`, and only that** — `npx mcp-excalidraw-server` silently fetches
  upstream's build, which has no `wireframe` or `changes` command. Nothing enforces this; the skill
  carries a warning instead.
- **Canvas binds IPv4 loopback only** — guarded by `npm run test:bind`.

## Non-negotiable rules
1. **Stage, never commit or push.** The agent stages and hands the diff off; the owner reviews
   (`git diff --cached`) and runs every commit, push, merge and tag (cpc ADR-080; `.claude/settings.json` denies them
   to the agent, which hands back one command) (CONVENTIONS §13). The deny rules enforce it for the agent; no cpc gate fires by itself
   (ADR-015/ADR-022). `cpc-push-guard` is available as an opt-in accident guard if this project wires
   it (§13 has the recipe); it stops the push you didn't mean to make, not one you did.
2. **Track upstream; never drift silently.** This is a fork with a live parent
   (`yctimlin/mcp_excalidraw`). At session start, and before touching `src/server.ts`,
   `src/index.ts` or `src/core/normalize.ts`, run
   `git fetch upstream && git log --oneline HEAD..upstream/main`. If upstream moved, decide merge
   or defer *before* editing those three files — that is where our diff and upstream's changes
   collide. Record the decision in `docs/DEVLOG.md`.
3. **The skill is the source of truth; `.agents/` is a copy.** Edit `skills/excalidraw-skill/`, then
   `npm run sync:skills`. Never edit `.agents/skills/` directly — it is gitignored and replaced
   wholesale on every sync.
4. **A wireframe change is not done until the round-trip closes.** Any change to role inference,
   `src/core/wireframe.ts`, or the drawing conventions must be validated by drawing a scene and
   reading it back: zero `shape` fallbacks, zero unintended `?`, every screen named. A screenshot
   passing is not the bar. Since 2026-08-01 this is also enforced mechanically —
   `npm run test:corpus` reads five stored drawings back and diffs them against known-good
   readings. Green tests are the floor, not the ceiling: draw the new thing too (ADR-001,
   `docs/specs/SPEC-001-fixture-corpus.md`).
5. **cpc is never made public.** The cpc tooling vendored in `tools/conventions/` (the gates,
   `run.py`, `cpc.just`, the templates) is proprietary: `tools/conventions/cpc/LICENSE` grants no
   licence. This repository is public on GitHub. So `tools/conventions/` is never committed,
   pushed, packed, attached to a pull request or an issue, or copied anywhere another person can
   read it. A fresh clone or worktree gets it back by a re-vendor from a cpc tag (cpc's own
   RELEASE.md, *Re-vendoring a project from a tag*). Its gates run locally, never in CI,
   since a CI checkout has no copy. **Enforced:** `.gitignore` keeps it out of `git add`. Nothing
   stops `git add -f`, so before staging check that `git diff --cached --stat` names no path under
   `tools/conventions/`. The owner's ruling, 2026-11-16.

## Familiarity map
- fork / upstream merge policy: **high** — the owner decides when to take upstream changes.
- wireframe semantics (roles, reading order, flows): **high** — this is the project's own design.
- Excalidraw internals (bound text, `versionNonce` churn, scene reconciliation): **low** — read the
  library source or its docs; do not ask the owner to recall them.
- MCP protocol details: **low** — check the SDK and spec, recommend with a citation.
- npm registry / publishing policy: **medium** — the decision is settled (private); mechanics are
  lookup-able.

## Open questions
- Whether markup attribution holds up on single components. A person's three marks so far were all
  round whole screens; two of three bound where they meant, and the miss was fixed (KI-10). The
  numbers for marks on one component are still agent-drawn (KI-3).
- Whether `customData` should now carry the declared `role`. Upstream's `.passthrough()` landed in
  the 2026-08-07 merge, so unknown props survive the schema and the mechanism finally exists — this
  is what KI-5 and Phase 3 were blocked on. Still a decision (an ADR), not a given.
- Whether the wireframe layer should ever emit code, or stop at the reading and leave generation to
  the calling agent. Currently the latter, deliberately — see `docs/ROADMAP.md`.
