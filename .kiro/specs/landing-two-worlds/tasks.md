# Implementation Plan: landing-two-worlds

## Overview

Redesign the `site/` landing page as a "two worlds" page in TypeScript and React, extending the existing `site/` stack (Vite, Vitest, Testing Library, fast-check). The plan reshapes existing components (`Hero`, `WorldCard`, `TryYourCode`, `HowItWorks`, `BuiltWithKiro`, `Footer`) and adds `Hairline`, `Anatomy`, `ScanSnippet`, a steering file and an OG-image script, as laid out in `design.md`. Work stays inside `site/` and `.kiro/steering/site-design-system.md` (Requirement 14.4). Every file written or changed stays at or under 150 lines (Requirement 13.1). `repoLink.ts` and its three existing test files stay unchanged (Requirement 3.5).

Design tokens live in the `:root` block of `site/src/site.css`, which is the only place raw color literals may appear (Property 12). Each of the 14 correctness properties from `design.md` is its own property-based sub-task, tagged `Feature: landing-two-worlds, Property N: ...`, run with at least 100 iterations where the input is generated.

Task order: steering file first (1), preview asset check early (2), full Quality_Gates run last (16).

## Tasks

- [x] 1. Create the site design system steering file
  - Create `.kiro/steering/site-design-system.md` with front matter `inclusion: fileMatch` and `fileMatchPattern: site/**`
  - Define Design_Tokens: colors for both halves, type scale, spacing, motion durations (hover expand at most 400ms)
  - Name the permitted typefaces as an explicit allowlist, with the `@fontsource` weights and subsets in use (Property 11 reads this list)
  - List the anti-slop rules from Requirement 11
  - State the 150-line limit and the five Quality_Gates commands
  - State that all copy and counts are verified against the repository
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 11.5_

- [x] 2. Preview asset check
  - [x] 2.1 Add an automated preview asset check
    - Create `site/src/previewAssets.test.ts` that asserts `site/public/previews/infrashield-preview.webp` and `site/public/previews/necro-preview.webp` exist and are non-empty
    - On failure, the message names each missing file path
    - _Requirements: 14.1, 14.3_

  - [x] 2.2 Run the check and gate dependent work
    - Run `pnpm --filter ./site run test -- previewAssets` before any task that uses the previews (4.2, 14.2)
    - If a file is missing, stop those tasks, report the missing path to the user, and do not create a substitute image
    - _Requirements: 14.1, 14.2_

  - [x] 2.3 Write property test for preview image existence
    - Create `site/src/previewAssetsProperty.pbt.test.ts`
    - **Property 14: Every referenced preview image exists on disk**
    - Run after 4.2 exports the half specs, then check every `previewSrc` resolves to a file under `site/public/previews/`
    - **Validates: Requirements 14.1, 14.3**

- [x] 3. Tokens, fonts and base styles
  - [x] 3.1 Add dependencies and font imports
    - In `site/package.json`, add the `@fontsource/*` packages for the typefaces named in the steering file as `dependencies` and `sharp` as a `devDependency`
    - Create `site/src/fonts.ts` importing only the used weights and subsets, with `font-display: swap`, and import it from `site/src/main.tsx`
    - Confirm no external font host is referenced in `site/`
    - _Requirements: 10.2, 11.5, 12.1, 12.2, 12.3, 12.4_

  - [x] 3.2 Rewrite tokens, base styles and motion rules
    - Update `site/src/site.css`: define Design_Tokens in `:root`, use `var(--token)` everywhere else, add focus-visible outlines for every interactive element, and prevent horizontal overflow at 320px
    - Add one `@media (prefers-reduced-motion: reduce)` block that zeroes `transition-duration` and `animation-duration` and disables the hairline draw and pulse keyframes
    - Animate only `transform` and `opacity`, apart from the hero size change (`grid-template-columns` or `flex-grow`, at most 400ms)
    - Keep any hero keyframe animation under 5 seconds or provide a pause mechanism
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 9.3, 9.4, 9.7, 11.6_

- [x] 4. Split hero
  - [x] 4.1 Build the Hairline SVG component
    - Create `site/src/components/Hairline.tsx`: inline SVG with a 1px stroke, `<circle>` nodes and `<path>` edges forming a tree, `aria-hidden="true"`
    - _Requirements: 2.3_

  - [x] 4.2 Build the split Hero with Hover_Expand
    - Rewrite `site/src/components/Hero.tsx` and `hero.css`: one `<header className="hero">` with the Hairline and two `<article>` halves, side by side at 900px and above and stacked below
    - Export the `HalfSpec` data (`id`, `name`, `tagline`, `href`, `previewSrc`, `previewAlt`, `previewWidth`, `previewHeight`) for both halves
    - Track hover and focus per half with `onPointerEnter`, `onPointerLeave`, `onFocus` and `onBlur`, expressed through a `data-expanded` attribute consumed by the CSS transition. Restore equal size when no half is hovered or focused.
    - Render one Preview_Image per half with non-empty `alt`, numeric `width` and `height`, and `fetchpriority="high"` without `loading="lazy"`
    - Render exactly one `<h1>` and one enter link per half
    - Reuse `WorldCard.tsx` and `worldCards.css` as the half's inner content, and remove the old standalone world-cards section so no dead code remains
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 8.1, 8.2, 9.1, 9.3, 9.8_

  - [x] 4.3 Write unit tests for the Hero
    - Create `site/src/components/__tests__/Hero.test.tsx`
    - Cover the single `<h1>`, the Hairline nodes and edges, hover and focus setting `data-expanded` on the right half, restore to equal size after leave and blur, and the two application links
    - _Requirements: 2.3, 2.4, 2.5, 2.6, 2.7, 2.8_

  - [x] 4.4 Write property test for Hero preview images
    - Create `site/src/components/__tests__/heroImages.pbt.test.tsx`
    - **Property 1: Preview images are always properly described and sized**
    - **Validates: Requirements 2.9**

- [x] 5. Try-on-your-code input
  - [x] 5.1 Update TryYourCode
    - Update `site/src/components/TryYourCode.tsx` and `tryYourCode.css`: labeled command-line style field and two separate submit actions, one per application base URL
    - Render the error message in an `aria-live="polite"` region with `role="alert"` next to the field, and never clear the entered value on error
    - Call the existing `repoLink.ts` functions. Do not edit `repoLink.ts` or its tests.
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6_

  - [x] 5.2 Update unit tests for TryYourCode
    - Extend `site/src/components/__tests__/TryYourCode.test.tsx`: each action targets the correct app base URL, the error region is `aria-live="polite"`, and the value is kept after an invalid submit
    - _Requirements: 3.3, 3.4, 3.6_

  - [x] 5.3 Write property test for valid repository submission
    - Create `site/src/components/__tests__/tryYourCode.valid.pbt.test.tsx`, reusing the valid-repository arbitraries from `repoLink.pbt.test.ts`
    - **Property 2: Valid repository submission always yields a correctly embedded URL**
    - **Validates: Requirements 3.2**

  - [x] 5.4 Write property test for invalid repository submission
    - Create `site/src/components/__tests__/tryYourCode.invalid.pbt.test.tsx`, reusing the invalid-repository arbitraries from `repoLink.invalid.pbt.test.ts`
    - **Property 3: Invalid repository submission always shows the hint and keeps the value**
    - **Validates: Requirements 3.3, 3.4**

- [x] 6. How it works pipeline
  - [x] 6.1 Rewrite HowItWorks as a pipeline list
    - Rewrite `site/src/components/HowItWorks.tsx` as a single-column ordered list (`<ol>`) with a connecting vertical rule, keeping the Parse, Analyze and Mutate steps as data
    - Update the pipeline styles in `site/src/sections.css`. Use no three-column icon grid and no emoji icons.
    - _Requirements: 11.1, 11.2_

  - [x] 6.2 Write unit tests for the pipeline
    - Add assertions to `site/src/components/__tests__/staticSections.test.tsx`: an ordered list with three steps in order
    - _Requirements: 11.2_

- [x] 7. Anatomy diagram
  - [x] 7.1 Build the Anatomy_Diagram
    - Verify each label against the repository first (`packages/morpheus-ast-core/src/index.ts`, `apps/infrashield-chaos/src/adapter.ts`, `apps/necro-compiler-game/src/adapter.ts`)
    - Create `site/src/components/Anatomy.tsx` and `anatomy.css`: inline SVG with `<title>` and `<desc>`, the engine as one central node, and the two applications as consumer nodes joined to it
    - Export the node labels as data so tests can read them
    - _Requirements: 4.1, 4.2, 4.3, 4.4_

  - [x] 7.2 Write unit tests for the Anatomy_Diagram
    - Create `site/src/components/__tests__/Anatomy.test.tsx`: `<title>` and `<desc>` exist, with one central and two consumer nodes
    - _Requirements: 4.1, 4.2_

  - [x] 7.3 Write property test for Anatomy labels
    - Create `site/src/components/__tests__/anatomy.pbt.test.tsx`
    - **Property 4: Anatomy diagram labels always name real repository paths**
    - **Validates: Requirements 4.3**

- [x] 8. Scan snippet
  - [x] 8.1 Capture output and build the Scan_Snippet
    - Run `pnpm morpheus scan .` in the repository if it runs, otherwise reuse the committed transcript in `docs/KIRO_USAGE.md`. Store the captured output verbatim, marking any truncation with an ellipsis line.
    - If neither source is real captured output, label the block as illustrative output
    - Create `site/src/components/ScanSnippet.tsx` and `scanSnippet.css`: a `<pre><code>` block with the command on the first line, inside a horizontally scrollable region with `tabIndex={0}`, `role="region"` and an accessible label
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

  - [x] 8.2 Write unit tests for the Scan_Snippet
    - Create `site/src/components/__tests__/ScanSnippet.test.tsx`: the first line equals the command, the container is focusable and labeled, and the illustrative label appears only when applicable
    - _Requirements: 5.3, 5.4, 5.5_

- [x] 9. Built with Kiro ledger
  - [x] 9.1 Recompute and render the Ledger
    - Count specs, steering files, agent hooks and tests with documented commands (for example `find .kiro/specs -maxdepth 1 -type d`, `ls .kiro/steering`, `ls .kiro/hooks`). Re-run after task 1 so the steering count includes `site-design-system.md`.
    - Update `site/src/components/BuiltWithKiro.tsx` so each `Feature` has `name`, `fact` and `command`, with the command in a `<code>` element in a secondary style. Use exact integers only, and omit any count that cannot be verified.
    - Update the ledger styles in `site/src/sections.css`
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

  - [x] 9.2 Write unit tests for the Ledger
    - Add assertions to `site/src/components/__tests__/staticSections.test.tsx`: each item renders its count and a visible command
    - _Requirements: 6.1, 6.3_

  - [x] 9.3 Write property test for ledger facts
    - Create `site/src/components/__tests__/ledger.pbt.test.ts`: assert every `Feature.fact` uses exact integers with no approximate or superlative words, and fuzz the matcher with generated strings
    - **Property 5: Ledger facts never contain approximate or superlative language**
    - **Validates: Requirements 6.5**

- [x] 10. Footer
  - [x] 10.1 Update the Footer
    - Update `site/src/components/Footer.tsx` as a `<footer>` with the repository link, the license named in `LICENSE`, and a link to each application
    - _Requirements: 7.1, 7.2, 7.3, 7.4_

  - [x] 10.2 Write unit tests for the Footer
    - Add footer assertions to `site/src/components/__tests__/staticSections.test.tsx`: landmark, repository link, license text, two application links
    - _Requirements: 7.1, 7.2, 7.3, 7.4_

- [x] 11. Page assembly
  - [x] 11.1 Wire the sections in App.tsx
    - Update `site/src/App.tsx` to render Hero, TryYourCode, HowItWorks, Anatomy, ScanSnippet, BuiltWithKiro and Footer in that order, inside `<header>`, `<main>` and `<footer>` landmarks
    - Keep exactly one `<h1>` and heading levels in order
    - Remove unused imports, components and CSS
    - _Requirements: 9.1, 9.2, 9.5_

  - [x] 11.2 Write property test for heading order
    - Create `site/src/components/__tests__/headings.pbt.test.tsx`
    - **Property 6: Heading levels never skip a level**
    - **Validates: Requirements 9.2**

  - [x] 11.3 Write property test for keyboard operability
    - Create `site/src/components/__tests__/keyboard.pbt.test.tsx`
    - **Property 8: Every interactive element stays keyboard-operable**
    - **Validates: Requirements 2.4, 2.5, 9.5**

  - [x] 11.4 Write property test for image loading attributes
    - Create `site/src/components/__tests__/imageLoading.pbt.test.tsx`
    - **Property 9: Image loading attributes always match fold position**
    - **Validates: Requirements 9.8**

- [x] 12. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 13. Document metadata and social tags
  - [x] 13.1 Update `site/index.html`
    - Set `lang`, the viewport tag, a `<title>` of at most 60 characters, and `<meta name="description">`
    - Add `og:title`, `og:description`, `og:type`, `og:image`, `og:image:width`, `og:image:height`, `twitter:card` (`summary_large_image`) and `twitter:image`, with both image values pointing to `og.png`
    - _Requirements: 9.6, 9.9, 10.5, 10.6_

  - [x] 13.2 Extend the index.html tests
    - Update `site/src/indexHtml.test.ts` to assert all tags above, the title length limit, and that `site/package.json` lists `sharp` as a devDependency and `build` does not invoke the OG script
    - _Requirements: 9.6, 9.9, 10.2, 10.3, 10.5, 10.6_

- [x] 14. Open Graph image
  - [x] 14.1 Write the OG_Script
    - Create `site/scripts/generate-og-image.mjs` using `sharp` to composite the two previews side by side into a 1200x630 PNG at `site/public/og.png`
    - Check `existsSync` for each preview first. On a missing file, write `Missing preview image: <path>` to stderr and call `process.exit(1)` without writing any output.
    - Add `"og:generate": "node scripts/generate-og-image.mjs"` to `site/package.json`. The `build` and `dev` scripts must not call it.
    - _Requirements: 10.1, 10.2, 10.3, 10.7_

  - [x] 14.2 Generate and commit the OG_Image
    - After task 2.2 passes, run `pnpm --filter ./site run og:generate` once and confirm `site/public/og.png` is 1200x630
    - _Requirements: 10.1, 10.4, 14.1, 14.2_

  - [x] 14.3 Write tests for the OG_Script output
    - Create `site/src/ogScript.test.ts`: the committed `og.png` exists with dimensions 1200x630, and the script exits non-zero and names the path when a preview is missing
    - _Requirements: 10.1, 10.4, 10.7_

- [x] 15. Static guards
  - [x] 15.1 Write property test for banned words
    - Create `site/src/copyAudit.pbt.test.ts` scanning component sources via `import.meta.glob(..., { query: "?raw" })`, and fuzz the matcher with generated strings
    - **Property 10: Rendered copy never contains banned words**
    - **Validates: Requirements 11.4**

  - [x] 15.2 Write property test for font allowlist
    - Create `site/src/fontAllowlist.pbt.test.ts`: read the allowlist from the steering file and check every `font-family` declaration in the site CSS
    - **Property 11: Font families are always drawn from the steering file's allowlist**
    - **Validates: Requirements 11.5**

  - [x] 15.3 Write property test for color literals
    - Create `site/src/colorLiterals.pbt.test.ts`: scan all CSS under `site/src` except the `:root` block of `site.css`, and fuzz the matcher with generated strings
    - **Property 12: Color literals never appear outside the token definition file**
    - **Validates: Requirements 11.6**

  - [x] 15.4 Write property test for external font hosts
    - Create `site/src/noExternalFonts.pbt.test.ts` scanning HTML and CSS under `site/`
    - **Property 13: No source file ever references an external font host**
    - **Validates: Requirements 12.2**

  - [x] 15.5 Write property test for contrast ratios
    - Create the pure helper `site/src/components/__tests__/contrast.ts` exporting `contrastRatio(fgHex, bgHex)` per the WCAG relative luminance formula, and `site/src/contrast.pbt.test.ts` that checks the helper on generated colors and every declared token pair
    - **Property 7: Design-token color pairs always meet their contrast threshold**
    - **Validates: Requirements 9.3**

  - [x] 15.6 Write guard tests for remaining static rules
    - Create `site/src/antiSlop.test.ts`: no `any` type, no `backdrop-filter`, no gradient backgrounds, no "Lorem ipsum", the `prefers-reduced-motion` block exists in `site.css`, and every file under `site/` changed by this feature is at most 150 lines
    - _Requirements: 8.2, 11.1, 11.3, 13.1, 13.7_

- [x] 16. Final gate run
  - Run `pnpm run lint:length`, `pnpm run lint:boundaries`, `pnpm run typecheck`, `pnpm run test` and `pnpm run build:site`
  - Fix any failure and re-run all five until each exits 0 with zero violations
  - Confirm `git status` shows changes only under `site/`, `.kiro/steering/site-design-system.md` and `.kiro/specs/landing-two-worlds/`
  - _Requirements: 13.2, 13.3, 13.4, 13.5, 13.6, 14.4_

## Notes

- All tasks are required, including tests and property tests. No task is optional or skippable.
- Task 2 verifies the preview images exist before any task depends on them. A missing file stops the work and goes to the user. No substitute image is created.
- Properties 4, 5, 10, 11, 12, 13 and 14 check static source text or the filesystem. Where the input is not generated, the test runs as a deterministic check and fuzzes only the matcher logic.
- Properties 7 and 12 rely on tokens being defined only in the `:root` block of `site/src/site.css`
- No file under `packages/morpheus-ast-core/`, `apps/infrashield-chaos/` or `apps/necro-compiler-game/` may change

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1"] },
    { "id": 2, "tasks": ["2.2"] },
    { "id": 3, "tasks": ["3.1"] },
    { "id": 4, "tasks": ["3.2"] },
    { "id": 5, "tasks": ["4.1", "5.1", "6.1", "7.1", "8.1"] },
    { "id": 6, "tasks": ["4.2", "9.1"] },
    { "id": 7, "tasks": ["2.3", "4.3", "4.4", "5.2", "5.3", "5.4", "7.2", "7.3", "8.2", "9.2", "9.3", "10.1"] },
    { "id": 8, "tasks": ["10.2", "11.1"] },
    { "id": 9, "tasks": ["6.2", "11.2", "11.3", "11.4"] },
    { "id": 10, "tasks": ["12"] },
    { "id": 11, "tasks": ["13.1", "14.1", "15.1", "15.2", "15.3", "15.5"] },
    { "id": 12, "tasks": ["13.2", "14.2", "15.4", "15.6"] },
    { "id": 13, "tasks": ["14.3"] },
    { "id": 14, "tasks": ["16"] }
  ]
}
```
