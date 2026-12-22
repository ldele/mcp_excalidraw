<!-- status: archived · updated: 2026-12-22 · class: append-only -->

# KNOWN_ISSUES archive 001

Resolved known issues — moved here from `docs/KNOWN_ISSUES.md` when they were resolved, **verbatim** per cpc ADR-056. Newest on top. Append-only; never edited.

## KI-10 — a mark round a whole screen cannot target the screen (RESOLVED 2026-11-17)
- **Symptom:** a person's green loop round all of S01 ("S01 is fine", the owner, 2026-11-17) reads
  `circles / marks text … [s01-save-h]`: the heading of a card inside the screen. The first
  mark a person drew through the loop (KI-3, PR 1 round 1).
- **Cause:** `attributeAnnotation` (`src/core/changes.ts`) never lets `encloses` target a container,
  so that a ring round a card means the card's contents; a screen is a container, so a ring round a
  screen falls through to the largest thing it encloses that is not one. ADR-005 met the same limit
  and set aside "a green mark on the screen itself" for an approval box.
- **Why it matters:** five of 28 screens in that scene had no room for an approval box; a ring round
  the screen is what the person reached for there.
- **Workaround:** read a `fine` loop whose box holds a whole screen as about the screen; the reading
  gives its size.
- **Real fix (2026-11-17):** `encloses` now targets the largest container a mark wholly rings
  (a screen, a card), as `findContainers`' own comment always said, and the smallest component
  otherwise, as before (`tests/attribution.test.mjs`). ADR-006, decided by the owner the same
  day: a mark in the "fine" colour that rings a whole screen approves it. `human-round-1` is now a
  hit that approves S01; baseline 8 / 9.
