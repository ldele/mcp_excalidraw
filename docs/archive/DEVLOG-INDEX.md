<!-- status: archived · updated: 2026-12-23 · class: living -->

# DEVLOG archive index

One line per rotated entry, grouped per archive file, newest file first. Laid by
`cpc-rotate` at the first rollover (cpc ADR-045). Each later rotation writes the lines it
owes when `[rotate] write_index` is on, and prints them for a human to place when it
is off; docs_check rule 17 fails while any archived entry is missing here.

## DEVLOG-archive-002.md

- **2026-12-23** (b) — `dialog` and `menu` roles, with their place over the screen (T-034)
- **2026-12-23** — consumer reports: T-032, T-033, T-036 and T-037 fixed, T-035 in half
- **2026-12-22** (b) — a captured screen reads and renders cleanly
- **2026-12-22** — wireframes drawn as the product, not as a sketch
- **2026-12-15** — no console window from the canvas server or a screenshot on Windows
- **2026-11-27** — a recipe for menus and dialogs
- **2026-11-21** — T-031 fixed: a line or arrow the page re-based is no edit
- **2026-11-20** (g) — the header's "Send to Claude" button (ADR-007 option 3); T-031 found
- **2026-11-20** (f) — PR 1 round 2: two human marks, both hits; the first round sent with the box
- **2026-11-20** (e) — T-002 and T-003 fixed: a declared `shape` is no fallback; a `progress` role
- **2026-11-20** (d) — ADR-007 built: markup is held until the person sends it (SPEC-009)
- **2026-11-20** (c) — ADR-007 accepted; T-002 and T-003 decided
- **2026-11-20** (b) — T-029 and T-030 fixed: an agent's edit prepares only what it touches
- **2026-11-20** (a) — Canvas lag measured; T-029 and T-030 filed
- **2026-11-19** (a) — cpc deny rules laid in `.claude/settings.json`
- **2026-11-18** (a) — Upstream's `claude_desktop_config.json` removed
- **2026-11-17** (m) — ADR-007 proposed: a person's markup reaches the agent when they send it
- **2026-11-17** (l) — T-005 fixed: a screen is named by its largest own heading, not its topmost
- **2026-11-17** (k) — T-004 fixed, T-008 documented: a label goes where it is aligned, and needs its own colour
- **2026-11-17** (j) — T-018 and T-019: the browser probes join the suite; the first run's waits lengthened
- **2026-11-17** (i) — T-017 run and fixed: `npm run dev` syncs, and the guard still refuses other sites
- **2026-11-17** (h) — T-006 and T-021 fixed: an element beside a stacked column reads as a column
- **2026-11-17** (g) — PR 1 round 2 not run: an approved scene gives nothing to mark
- **2026-11-17** (f) — KI-10 fixed: a ring round a whole screen is about it, and a green one approves it (ADR-006)
- **2026-11-17** (e) — The lint recalibrated on a real drawing: 14 false errors to none (SPEC-008)
- **2026-11-17** (d) — PR 1, round 1: one mark by a person, a miss; the lint misfires on a real drawing
- **2026-11-17** (c) — PR 4 built: the geometry lint (ADR-002, SPEC-008)
- **2026-11-17** (b) — ADR-005 built: an approval box in each screen (SPEC-007)
- **2026-11-17** (a) — ADR-004 built: a mark's intent is its colour, and the legend says so (SPEC-006)

## DEVLOG-archive-001.md

- **2026-11-16** (m) — The upstream-differences table is kept current with every change
- **2026-11-16** (l) — README § How it differs from upstream: the differences at a glance
- **2026-11-16** (j) — ADR-003 built: screens are native frames, staged (SPEC-005, T-028)
- **2026-11-16** (h) — Upstream 2.2.0 merged on a branch, staged (SPEC-004)
- **2026-11-16** (g) — ADR-003 to ADR-005 accepted; the 2.2.0 merge decided
- **2026-11-16** (f) — T-024 fixed: an elbowed arrow keeps its bindings through export, import and a tab
- **2026-11-16** (e) — T-027 and T-028 framed as three proposed ADRs; nothing built
- **2026-11-16** (d) — T-026 and T-001 fixed: a tab's first sync leaves shapes the agent's; unsized text is read
- **2026-11-16** (c) — T-022 and T-025 fixed: `apply` can replace what it deletes, and a delete takes the label
- **2026-11-16** (b) — cpc is never made public: `tools/conventions/` untracked and gitignored
- **2026-11-16** — cpc 1.8.0 → 1.23.0; upstream 2.2.0 measured, not merged; README cut; tickets triaged
- **2026-10-23** — T-023 fixed: the canvas saves its scene per port, and a tab that outlives a restart keeps its drawing
- **2026-10-14** — `ts-react-scaffold` joins the skills in play
- **2026-10-08** (k) — T-016 fixed: the skill names `icon`, and a test holds its role lists to the code
- **2026-10-08** (j) — The main checkout reinstalled and rebuilt: the command on PATH has the guard and the new dependencies
- **2026-10-08** (i) — T-015 fixed on a branch: the canvas answers its own page and local tools only
- **2026-10-08** (h) — The 22 advisories read; two dependency fixes take them to 14; T-015 filed
- **2026-10-08** (g) — T-010 and T-007 fixed: the tab's own layout is no longer a person's edit
- **2026-10-08** (f) — A check pins what entry (e) found: arrows follow a moved shape after a sync
- **2026-10-08** (e) — The fork keeps its arrows attached after a tab sync; upstream does not
- **2026-10-08** (d) — The offer to upstream is held; the tab test and upstream's browser suite run; our own use counted
- **2026-10-08** (c) — T-009 fixed in the fork; the offer to upstream is decided and not yet sent
- **2026-10-08** (b) — SPEC-003: T-009 is upstream's as well; the fix is one function; the decision is the owner's
- **2026-10-08** — SPEC-002 landed on `main` (`6f25cb7`), pushed; the first CI run on it is red; fix staged
- **2026-10-07** (b) — S3: three toolkit hazards fixed on the merged code (T-012, T-013, T-014); T-001 re-tested
- **2026-10-07** — Upstream 2.1.2 taken on `merge/upstream-2.1.2` (SPEC-002); staged for review, not committed
- **2026-09-07** (c) — Upstream is four commits ahead (2.0.0); merge deferred until T-001 lands (rule 2)
- **2026-09-07** (b) — Second push, still no run: the push trigger does not fire on this fork; dispatch does
- **2026-09-07** — First run of the rewritten CI: the push made none, a dispatch ran six jobs green
- **2026-09-06** — CI cut to what validates the product: two jobs per push, the Node range at a keypoint
- **2026-09-05** (b) — The cpc 1.5.0 → 1.8.0 re-vendor landed inside the ticket-ledger commit
- **2026-09-05** — The inbound-issue ledger, and the first five tickets (cpc ADR-047)
- **2026-08-07** — Merged upstream for the first time since the fork (rule 2)
- **2026-08-07** — A multi-tab guard, and fixing the regression the echo fix introduced
- **2026-08-07** — ADR-002 accepted: the geometry lint's shape (ROADMAP PR 4)
- **2026-08-07** — The first human markup round, and the origin bug it exposed (ROADMAP PR 1)
- **2026-08-01** — `wireframe --score`, and the reading now reports its own failures (ROADMAP PR 3)
- **2026-08-01** — Fixture corpus + the repo's first test harness (ROADMAP PR 2)
- **2026-07-31** — Adopt the claude-project-conventions standard
- **2026-07-31** — Make the fork stand on its own
