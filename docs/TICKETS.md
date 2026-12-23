<!-- status: active · updated: 2026-12-23 · class: living -->

# TICKETS — issues reported against mcp_excalidraw

One section per report, newest first (cpc ADR-047). A ticket is something somebody **reported** —
a consumer running a gate, a reader of a doc, a user of the app — and it is owed an answer. Open
one with `cpc-ticket new --title "…" --from "who" --at X.Y.Z`, the version the reporter was
running (`unknown` when they cannot say); close it with
`cpc-ticket close --id N --as fixed|declined|duplicate --note "where the answer went"`.
Before working on one, `cpc-ticket triage --id N` prints what was released since that version and
whether the lines it cites are still there (cpc ADR-055). Vendored, each verb is
`python tools/conventions/run.py ticket …`. `cpc-ticket check` fails when this file stops being a
ledger.

Not a known issue: that is a weakness this project found in itself, logged the second time it bit
(`docs/KNOWN_ISSUES.md`). A ticket may become one, or a fix, or a deliberate no — the
`Resolution` line says which. Once closed, a ticket leaves this file, word for word, for
`docs/archive/TICKETS-archive-NNN.md`, and `docs/archive/TICKETS-INDEX.md` lists it with its
status (cpc ADR-071, `[tickets] archive_on_close`), so this file holds what is still open.
Nothing is rewritten or deleted; a declined ticket keeps its reason.

T-001 to T-005 are one consumer's session, filed from
`docs/feedback/2026-08-21-provenote-wireframe-session.md` (its §1–§5) the day the ledger was
created.

<!-- Tickets below, newest first. The five lines are read by cpc-ticket and cpc-digest:
     ## T-NNN — title
     - **Status:** open | triaged | fixed | declined | duplicate  · date
     - **From:** who reported it, at what version · when
     - **Symptom:** one line: what was seen, and where
     - **Reproduce:** the command, or the file and line; `path:LINE at vX.Y.Z` can be traced
     - **Note:** date — what triage changed (optional; `cpc-ticket triage --id N --note` adds it)
     - **Resolution:** — (while open) | a DEVLOG date, a CHANGELOG version, KI-N, or why not -->

## T-039 — Relabelling a transparent placeholder turns it into a mark
- **Status:** open · 2026-12-23
- **From:** mcp_excalidraw session (round 3 rehearsal) (1.3.0) · 2026-12-23
- **Symptom:** A person who types on a labelled shape edits its label. When the shape has no fill, wireframe then lists the whole placeholder as an annotation and drops it from the screen, though it has a declared role.
- **Reproduce:** Draw a transparent rectangle with role image and a label in a frame; in a tab, use the text tool on it and type. wireframe lists it under Annotations (collectMarkup in src/core/wireframe.ts looks at origin and fill only).
- **Resolution:** —

## T-035 — A tick drawn in an approval or Send box is not read when its stroke runs below the box
- **Status:** triaged · 2026-12-23
- **From:** Scribe session (UI batch C) (1.3.0) · 2026-12-05
- **Symptom:** A person ticked three approval boxes and the legend's Send box with a freehand stroke (black #1e1e1e). Each stroke starts inside its box and runs below it, so its centre falls outside or on the edge: c2-approval at (1024,1052) 120x36, stroke 5QF.. at (1061,1067) 102x110, centre y 1122; legend-send at (-344,592) 268x48, stroke at (-203,605) 104x67, centre y 638. `watch --until-sent` answered 'Not sent yet: 4 edits by a person waiting' three times, and no screen read as approved. The person meant all four as ticks. Before it, two tabs were connected (KI-7) and the header's Send button did not register; with one tab it still did not.
- **Reproduce:** Apply markup-legend.json, draw a frame with an approval box, draw a check mark that starts inside the box and whose lower stroke runs 30 px below it, then `watch --until-sent`. Expected: approved and sent. Seen: neither. Suggestion: count a stroke whose start point, or most of its points, lie inside the box.
- **Note:** 2026-12-23 — Half fixed, DEVLOG 2026-12-23. The three approval boxes: a tick was read by its centre only, which fell below the box; a stroke that starts in the box now counts, if no larger than the box is long. The Send box is not explained: with the reported numbers the stroke's centre (y 638.5) is inside the box (bottom 640), so the old rule read it as sent as well, and a replay on a private canvas sends. The header's button also sent on three tries after drawing (0, 0.3 and 4 s), one tab. The session's scene is no longer on disk. Needed from the reporter if it happens again: changes --json and an export, taken before anything is redrawn.
- **Resolution:** —
