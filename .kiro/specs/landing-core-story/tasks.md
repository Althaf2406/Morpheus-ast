# Implementation Plan: Landing Core Story

## Overview

Rework the landing page in `site/` from "Two worlds" into "One bug, three bodies". Implementation language is TypeScript (React, Vitest, fast-check), matching the existing `site/` code. Work proceeds bottom-up: shared URLs and data module, pure reducer, boundary rule, components, wiring, styles, steering file, then static-analysis tests. Every written file under `site/` stays at 150 lines or fewer, and no file under `packages/morpheus-ast-core/`, `apps/infrashield-chaos/` or `apps/necro-compiler-game/` is changed.

## Tasks

- [x] 1. Extract URL constants and create the specimen data module
  - [x] 1.1 Create `site/src/urls.ts` exporting `NECRO_URL` and `INFRA_URL`
    - Move the values from `site/src/components/WorldCard.tsx` unchanged
    - Update every import (`TryYourCode.tsx`, `Footer.tsx`, tests) to the new path
    - _Requirements: 5.2, 5.3, 9.6, 11.5_

  - [x] 1.2 Create `site/src/components/specimenData.ts`
    - Export `SPECIMEN_BUG`, `ENGINE_STAGES`, `BODY_CHIPS` (Necro, Infra, CLI order), `OUTCOME`, `CLI_COMMAND`, `CLI_RESULT_LINES`, `SPECIMEN_TEXT_ALTERNATIVE` with the typed interfaces from the design
    - Chip hrefs use `NECRO_URL`, `INFRA_URL` and `#cli-band`; the CLI chip label and `CLI_RESULT_LINES` come from one shared array
    - Include the string "HIGH · uncaught exception" and the Rollback_Badge text "rollback verified · SHA-256 identical"
    - No `any`, no imports from `packages/morpheus-ast-core/`
    - _Requirements: 2.3, 2.4, 2.5, 2.6, 4.3, 4.7, 10.7_

  - [x]* 1.3 Write engine verification test `site/src/specimenData.engine.test.ts`
    - Call `createEngine()` from the Core_Entry on `getSampleRepository()`, derive the `routeRequest` blast percent, affected node count, HIGH/`UNCAUGHT_EXCEPTION` finding and fix availability
    - Assert each `specimenData` string against the derived value, with the field name in each assertion message
    - _Requirements: 4.1, 4.2, 4.3, 4.4_

- [x] 2. Add the boundary allowance for site test files
  - [x] 2.1 Add rule R9 to `scripts/check-boundaries.mjs`
    - Permit `site/**/*.test.ts` to import only `packages/morpheus-ast-core/src/index` and `src/contracts` (or public-entry equivalents); reject every other combination
    - Follow the existing R6 pattern, about 12 lines; export or mirror the predicate so it can be tested
    - _Requirements: 4.5, 4.6, 4.8_

  - [ ]* 2.2 Write property test for the R9 predicate
    - **Property 8: The boundary allowance (R9) is scoped to site test files and to two import paths**
    - Include a fixture-tree test using `BOUNDARY_ROOT` that confirms rejection of a non-test site file importing the core
    - **Validates: Requirements 4.6**

- [x] 3. Implement the sequence reducer
  - [x] 3.1 Create `site/src/components/sequenceReducer.ts`
    - Export `SpecimenStep`, `SpecimenEvent` and pure `sequenceReducer`; `advance` increments up to 3 and is absorbing, `reduced-motion` returns 3
    - _Requirements: 3.2, 3.4, 3.5_

  - [x]* 3.2 Write property test for the reducer
    - **Property 2: Sequence_Reducer is deterministic and the final step is absorbing**
    - **Validates: Requirements 3.2, 3.4, 3.5, 14.1**

- [x] 4. Build the Hero and Specimen_Diagram
  - [x] 4.1 Create `site/src/components/SpecimenDiagram.tsx` and `specimenDiagram.css`
    - Render Code_Panel, Engine_Node with four stages, three Body_Chip anchors, Outcome_Strip with diff and Rollback_Badge, and a text alternative
    - `useReducer(sequenceReducer)` with timed advance over about 4s; read `prefers-reduced-motion` once at mount and jump to step 3
    - Animate only `transform` and `opacity`, each at most 400ms via tokens; reserve fixed size from first paint
    - Chips show the focus ring in `--focus`
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 3.1, 3.2, 3.3, 3.6, 3.7, 5.1, 5.5_

  - [x] 4.2 Rewrite `site/src/components/Hero.tsx`
    - Single `<h1>` "One bug, three bodies", headline "Find it. Measure it. Fix it. Undo it.", one sub-headline, CTAs "Try it on your own code" (to the try-your-code section) and "Watch the demo" (`#demo`), then `<SpecimenDiagram />`
    - Left-aligned; no video or Caption_CTA markup; remove `HALVES`, `WorldCard` and `Hairline` use
    - Delete the `WorldCard` and `Hairline` components and now-unused styles
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.8, 8.6, 11.1_

  - [x]* 4.3 Write unit tests for Hero and SpecimenDiagram
    - Hero text, hrefs, no `<video>`; four stages in order; three chip anchors with expected hrefs; badge text; text alternative present
    - Reduced-motion mock renders step 3 synchronously; fake timers reach step 3 within 4000ms ± 500ms
    - CSS scan confirms specimen transitions use only `transform`/`opacity`
    - _Requirements: 1.1–1.8, 2.1–2.6, 3.1, 3.3, 3.6, 5.1–5.4_

  - [ ]* 4.4 Write property test for chip and result rendering
    - **Property 1: Body_Chip and CLI result rendering reflects Specimen_Data**
    - **Validates: Requirements 2.3, 2.5, 10.7**

- [x] 5. Build the Bodies_Section
  - [x] 5.1 Create `PauseControl.tsx` and `SpineLine.tsx` in `site/src/components/`
    - `PauseControl`: square `<button>` at most 44px, accessible name "Pause/Resume <name> video", focus ring in `--focus`, not rendered under reduced motion
    - `SpineLine`: `aria-hidden="true"` vertical line with node dots
    - _Requirements: 7.1, 7.2, 7.3, 7.5, 7.6, 7.7, 8.1, 8.2_

  - [x] 5.2 Create `site/src/components/BodyVideo.tsx`
    - `<video autoplay muted loop playsinline>` with a `.webp` poster under `site/public/previews/` and a fixed `aspect-ratio`
    - One IntersectionObserver per instance: attach sources only near the viewport, pause when not intersecting, resume when intersecting and not user-paused; guard `typeof IntersectionObserver === "undefined"`
    - `onError` keeps the poster `<img>`; reduced motion renders poster only and attaches no sources
    - Caption_CTA bottom-left: "Enter the crypt →" with `--ember`, "Open the control room →" with `--tag-yellow`/`--tag-black`, no pill radius, hrefs from `urls.ts`
    - _Requirements: 6.3, 6.4, 6.5, 6.6, 6.7, 6.8, 6.9, 6.10, 7.3, 7.4, 9.1, 9.2, 9.3, 9.4, 9.6, 16.4_

  - [x] 5.3 Create `site/src/components/BodiesSection.tsx` and `bodiesSection.css`
    - `<section id="demo">` with left-aligned `<h2>` "Three bodies, one skeleton", two full-bleed videos joined by `SpineLine`
    - Hover/focus sets `data-expanded` so the active video has `flex-grow: 1.35` and the other 1; transition uses `var(--dur-expand)` (400ms) and is removed under reduced motion
    - _Requirements: 1.7, 6.1, 6.2, 8.3, 8.4, 8.5, 8.6_

  - [ ]* 5.4 Write property tests for video behavior
    - **Property 3: Body_Video play state is a pure function of intersection and pause state**
    - **Property 4: Body_Video defers and recovers source loading only near the viewport**
    - **Property 5: Pause_Control toggling is a round trip**
    - **Property 6: Hover or focus on one Body_Video expands only that one**
    - Use a mock IntersectionObserver
    - **Validates: Requirements 6.6, 6.7, 6.8, 7.3, 7.4, 8.3**

  - [x]* 5.5 Write unit tests for BodiesSection
    - `id="demo"`, h2 text, video attributes and `.webp` poster, fixed aspect ratio, reduced motion (poster only, no playback, no Pause_Control), error event keeps poster, Pause_Control name template and keyboard operation, `aria-hidden` spine, Caption_CTA copy, classes and hrefs, no pill radius, no `<hr>`
    - _Requirements: 1.7, 6.1–6.5, 6.9, 6.10, 7.1, 7.2, 7.6, 7.7, 8.2, 8.6, 9.1–9.4, 9.6, 14.2, 14.3, 14.4, 14.5_

- [x] 6. Build the CLI_Band
  - [x] 6.1 Create `site/src/components/CliBand.tsx` and `cliBand.css`
    - Root `id="cli-band"`; one IntersectionObserver with a `hasStarted` ref gate so typing starts once
    - Visible text is `CLI_COMMAND.slice(0, typedLength)`; a visually-hidden element always holds the full command; three `CLI_RESULT_LINES` labelled "Body 3 · morpheus CLI" appear after typing
    - Reserve `min-height` for the command and three lines from first paint; under reduced motion render everything immediately
    - _Requirements: 5.4, 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7_

  - [ ]* 6.2 Write property tests for the CLI_Band
    - **Property 9: CLI_Band typed text is always a prefix of the full command**
    - **Property 10: CLI_Band starts typing exactly once regardless of repeated intersection**
    - **Validates: Requirements 10.1, 10.2, 10.5**

  - [ ]* 6.3 Write unit tests for the CLI_Band
    - Result lines after typing, reduced-motion immediate render, reserved min-height, hidden full command text
    - _Requirements: 10.3, 10.4, 10.5, 10.6_

- [x] 7. Wire the page and update styles
  - [x] 7.1 Update `site/src/App.tsx` and `site/src/components/` section files
    - Order: Hero, TryYourCode, BodiesSection, CliBand, Anatomy, ScanSnippet, BuiltWithKiro, Footer
    - Left-align all section headings; one `<h1>` and no skipped levels; remove every "Two worlds" string in `site/` including `index.html` metadata and the OG script if present
    - Keep `repoLink.ts` and `ledgerCounts` behavior unchanged
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5, 11.6_

  - [x] 7.2 Update `site/src/site.css` and `site/src/sections.css`
    - Add tokens (`--ember`, `--serious-bg`, `--tag-yellow`, `--tag-black`, `--dur-expand`) in `:root` only; all other rules use `var(--token)`
    - One `@media (prefers-reduced-motion: reduce)` block covering specimen, video autoplay and CLI typing selectors
    - Allowed font sizes only; no gradients, `backdrop-filter`, or emoji icons; no horizontal scroll at 320px; keep labeled focusable scroll regions for wide code blocks
    - Keep every file at 150 lines or fewer, splitting CSS into new files if needed
    - _Requirements: 9.5, 12.2, 12.3, 12.4, 12.5, 12.6, 13.1–13.7, 16.1_

- [x] 8. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 9. Update the steering file
  - [x] 9.1 Rewrite `.kiro/steering/site-design-system.md`
    - Rename "Two Worlds" to "Three Bodies"; describe the Hero with Specimen_Diagram, full-bleed Body_Videos with Spine_Line, CLI_Band and Pause_Control
    - Remove hairline rules and hero hairline motion description
    - Keep the type scale, token-only color rule, font allowlist block, 400ms cap, five Quality_Gates and axe requirement; at most 150 lines
    - _Requirements: 15.1, 15.2, 15.3, 15.4, 15.5, 15.6_

- [x] 10. Extend static-analysis and accessibility tests
  - [x] 10.1 Extend existing tests to cover the new files
    - Extend `colorLiterals.pbt.test.ts`, `fontAllowlist.pbt.test.ts`, `antiSlop.test.ts` and `contrast.pbt.test.ts` globs and token pairs (including `--ember`/`--serious-bg`, `--tag-yellow`/`--tag-black`)
    - Add a check that exactly one reduced-motion block exists in `site.css`
    - _Requirements: 9.5, 11.1, 12.2, 13.1–13.7, 14.6_

  - [ ]* 10.2 Write property tests for static rules
    - **Property 7: Non-test Landing_Page source files never import the core**
    - **Property 11: No color, spacing or motion-duration literal escapes the token file**
    - **Property 12: Only allowed font sizes and font families are used**
    - **Property 13: No transition or animation exceeds 400ms**
    - **Property 14: Anti-slop patterns are absent from all site files**
    - **Validates: Requirements 4.7, 11.1, 13.1–13.6**

  - [ ]* 10.3 Write property tests for contrast, headings and focus
    - **Property 15: Every section heading and interactive element follows global layout and focus rules**
    - **Property 16: Token color pairs meet their contrast threshold**
    - **Validates: Requirements 5.5, 7.5, 9.5, 11.3, 12.2, 12.3**

  - [x] 10.4 Extend `site/src/a11y.test.tsx`
    - Assert zero axe violations for the full page in default and reduced-motion states, covering the new sections
    - _Requirements: 12.1, 14.7_

- [x] 11. Final checkpoint - Run quality gates
  - Run `pnpm run lint:length`, `lint:boundaries`, `typecheck`, `test` and `build:site`; ensure all pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Property tests validate the universal correctness properties from the design
- No edits under `packages/morpheus-ast-core/` or the two apps are permitted

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "2.1", "3.1"] },
    { "id": 1, "tasks": ["1.2", "2.2", "3.2"] },
    { "id": 2, "tasks": ["1.3", "4.1", "5.1", "6.1"] },
    { "id": 3, "tasks": ["4.2", "5.2", "6.2", "6.3"] },
    { "id": 4, "tasks": ["4.4", "5.3"] },
    { "id": 5, "tasks": ["4.3", "5.4", "5.5", "7.1"] },
    { "id": 6, "tasks": ["7.2"] },
    { "id": 7, "tasks": ["8"] },
    { "id": 8, "tasks": ["9.1", "10.1"] },
    { "id": 9, "tasks": ["10.2", "10.3", "10.4"] },
    { "id": 10, "tasks": ["11"] }
  ]
}
```
