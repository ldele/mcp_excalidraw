<!-- status: active · updated: 2026-12-22 · class: append-only -->

# ADR-008 — A wireframe is drawn as the interface it stands for

- **Status:** accepted
- **Date:** 2026-12-22
- **Deciders:** Lucas; drafted by Claude Code
- **In one sentence:** a component with a declared role gets a clean 1px line, its role's corner
  and its role's label alignment when it is created, and `look` gives an older drawing the same;
  a person's marks and the legend stay sketchy.
- **Decided:** options 2 + 3, as recommended. Lucas, 2026-12-22, on before and after renders.

## Context

The owner asked for better wireframe fidelity on 2026-12-22. Six wireframes from five projects
were measured. The geometry was already right: the boxes sit where the app puts them. The drawing
was not:

- Every one of their 918 or so rectangles and ellipses had Excalidraw's default corner,
  `{"type": 3}` with no value: a quarter of the short side, up to 32px. A header, a sidebar and a
  card came out as balloons. No author had set a corner, and nothing in the skill said to.
- Most had `roughness: 1`, the hand-drawn double stroke, and a 2px line.
- List rows and fields had centred labels, where every app starts them at the left.
- In a PNG, a label with one symbol its face lacks (✓, ⌘, ◔) was drawn whole in another face:
  resvg picks a font per text chunk. One page list showed three faces.
- Bars drawn inside a declared chart were read as buttons, so a realistic chart cost a drawing its
  score and authors drew an empty dashed box instead.

## Options

1. **Guidance only:** write the values into the skill. No code, but every agent must remember six
   keys per element, and the drawings that exist stay as they are.
2. **Defaults by role, at creation**, for the keys an author left out. A declared role already says
   "this is a component", so flowcharts are untouched.
3. **A `look` command** that brings an existing drawing to the same values.
4. **At render time only:** the PNG would be clean and the canvas a person marks up would not.

## Decision

Options 2 and 3, sharing one table (`src/core/product-look.ts`). Only Excalidraw's own defaults
are replaced; a corner, a width or an alignment somebody chose is kept. Square: screen, panel,
header, footer, sidebar, divider. 4px: checkbox, progress, icon. 6px: button, input, list-item,
chart, table, image. 8px: card. A person's marks, the legend, the approval boxes, frames and arrows
are never touched, so markup still stands out as markup.

With it, three repairs the same drawings needed: an export keeps an explicit square corner
(`roundness: null`), which it was turning back into the default; the PNG renderer gives each run of missing
characters a chunk of its own (`src/core/render/fallback-runs.ts`), and an unlabelled shape inside
a **declared** chart is a part of it, not a component.

What would change the recommendation: a product whose own corners differ enough that the table
misleads. The author then sets `roundness` on the element, as before.

## Enforced by

`tests/product-look.test.mjs` (defaults, chosen values kept, marks and approval boxes untouched, a
second pass changes nothing, every stored fixture reads the same before and after) and
`tests/fallback-runs.test.mjs`.

## Consequences

- A component created with a role looks different from 2026-12-22 on, in every project that uses
  the linked binary. An agent that wants the sketch sets `"roughness": 1`.
- `src/core/normalize.ts` is upstream's file (rule 2): one more row in FORK.md.
- Existing drawings change only when somebody runs `look` on them. An approved drawing stays as
  approved until its owner says otherwise.
- Icons are still empty squares. A set of drawn glyphs is a separate question.
