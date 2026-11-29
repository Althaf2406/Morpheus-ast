# Implementation Plan: First Impression Resilience

## Overview

TypeScript implementation, written once per App and duplicated in `apps/infrashield-chaos/` (Infra_App) and `apps/necro-compiler-game/` (Necro_App) with identical module names. No file under `packages/morpheus-ast-core/` changes and no shared package is added. Pure logic (milestone tracker, WebGL probe, scene mode reducer, bottom sheet state, finding rows) has no React import. Every source file stays at or below 150 lines, uses no `any`, and imports Core only through `contracts` (Adapter: `src/index`).

The workflow starts by capturing "before" chunk sizes, because the Vite `manualChunks` change would otherwise overwrite the baseline. It ends with lint, typecheck, builds, all tests (root `pnpm run test` plus both apps via `pnpm --filter`), and the "after" sizes in `bundle-sizes.md`.

Package names for `pnpm --filter`: `infrashield-chaos`, `necro-compiler-game`, `site`. Note that the root `pnpm run test` does not include the two apps, so they are run explicitly in task 10.3.

## Tasks

- [x] 1. Capture baseline chunk sizes before any change
  - On the unmodified code, run `pnpm --filter infrashield-chaos run build` and `pnpm --filter necro-compiler-game run build`
  - Gzip-size every emitted chunk in each `dist/assets/` (for example with `gzip -c <file> | wc -c`)
  - Create `.kiro/specs/first-impression-resilience/bundle-sizes.md` with a "Before" table per App: chunk name, gzip KB, plus the total gzip of the entry chunk and its static imports
  - Leave empty "After" placeholders per App to be filled in task 10.4
  - _Requirements: 2.3, 2.4_

- [x] 2. Milestone tracker and Loading_Screen (both Apps)
  - [x] 2.1 Implement milestone tracker, hook and Loading_Screen
    - Create `src/hud/milestoneTracker.ts` (no React import): `Milestone`, `MILESTONE_ORDER`, `TrackerState`, `createMilestoneTracker`, `STALL_TIMEOUT_MS = 15_000`; `reach` ignores out-of-order or repeated calls; `fail`; `checkStall`
    - Create `src/hud/useMilestoneTracker.ts`: holds the tracker in a ref, re-renders on `reach`/`fail`, runs the stall-check `setInterval`
    - Modify `src/hud/LoadingScreen.tsx` to take `state: TrackerState`: Stage_Label and Progress_Bar for `progress`, stalled message plus reload button, failure message plus CLI_Command `pnpm run morpheus -- scan .` for `failed`, not rendered for `done`
    - Add the `prefers-reduced-motion` check to Necro_App's `LoadingScreen.tsx` (Infra_App already has it)
    - Call `reach` for `script-loaded` on mount, `engine-ready` and `sample-analyzed` from `src/engine/useAdapterLoader.ts`, and `fail` from its existing `catch`
    - _Requirements: 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 8.2, 8.3, 8.4, 8.8_

  - [x] 2.2 Write property tests and unit tests for the milestone tracker
    - `src/hud/__tests__/milestoneTracker.pbt.test.ts` in both Apps, fast-check with at least 100 runs
    - **Property 1: Milestone progress is monotone and in order**
    - **Validates: Requirements 1.2**
    - **Property 2: A stalled milestone is reported after 15 seconds of no progress**
    - **Validates: Requirements 1.5**
    - Unit tests for ordering, progress value, stall detection and Engine failure
    - _Requirements: 7.1, 7.9_

- [x] 3. WebGL probe and scene mode (both Apps)
  - [x] 3.1 Implement probe, scene mode reducer and hook
    - Create `src/engine/webglProbe.ts`: `probeWebGL(canvas)` trying `webgl2` then `webgl`, returning `{ ok: false }` on null or on a thrown error
    - Create `src/engine/sceneMode.ts` (no React import): `SceneMode`, `SceneModeEvent`, `nextSceneMode`
    - Create `src/engine/useSceneMode.ts`: runs the probe once on mount before the scene mounts, listens for `webglcontextlost` (call `preventDefault()`) and `webglcontextrestored`, runs the 5 s restore timeout, and exposes a dispatch for `boundary-error`
    - Make the scene component load through a dynamic `import()` only when the mode is `scene-3d`, so the 3D chunk is not fetched in fallback mode
    - _Requirements: 3.1, 3.2, 3.10, 3.11, 3.12, 5.3, 8.2, 8.3_

  - [x] 3.2 Write property test and unit tests for the probe and scene mode
    - `src/engine/__tests__/sceneMode.pbt.test.ts` and `webglProbe.pbt.test.ts` in both Apps
    - **Property 3: Scene mode is a deterministic function of probe and lost/restored events**
    - **Validates: Requirements 3.2, 3.10, 3.11, 3.12, 5.3**
    - Unit tests for the probe with a created context, a null context and a throwing probe, and for lost/restored transitions including the 5 s timeout
    - _Requirements: 7.2, 7.3, 7.9_

- [x] 4. Fallback_View (both Apps)
  - [x] 4.1 Implement finding rows and Fallback_View
    - Create the pure `findingRows.ts` with `renderFindingRow(finding: SecurityScanResult): FindingRow` (severity, `title` as rule label, `range.filePath`, `range.startLine`) in `src/components/city/` (Infra_App) and `src/components/dungeon/` (Necro_App)
    - Create `FallbackView.tsx` in the same folders: unrestorable banner with reload button, Finding_List or the text "No findings", World_Links (reuse the existing Switch_World_Link and Hub_Link), CLI_Command with a clipboard copy button, and the existing load dialog trigger
    - Feed `findings` from the same Adapter data the 3D panels use; add no parallel analysis path and no static sample data
    - Emit the `scene-ready` milestone in a `useEffect` after the first render
    - _Requirements: 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9, 3.13, 8.2, 8.3, 8.4, 8.8_

  - [x] 4.2 Write property test and unit tests for finding rows and Fallback_View
    - `findingRows.pbt.test.ts` beside the module in both Apps
    - **Property 4: Finding_List reflects the engine findings exactly**
    - **Validates: Requirements 3.4, 3.5, 3.6**
    - Unit tests for zero, one and many findings; jsdom render test that World_Links, CLI_Command with copy button, and the load dialog trigger are present
    - _Requirements: 7.5, 7.9_

- [x] 5. Bottom_Sheet (both Apps)
  - [x] 5.1 Implement sheet state, Bottom_Sheet and PanelLayout
    - Create `src/components/panels/bottomSheetState.ts` (no React import): `SheetState`, `nextSheetState`, `isSmallScreen` (`width < 768`)
    - Create `useIsSmallScreen.ts` using `matchMedia("(max-width: 767px)")` with a change listener
    - Create `BottomSheet.tsx`: starts in peek, tab buttons at least 44 px high, `aria-expanded` on each tab button, `role="tabpanel"` on the content area, 50vh when expanded
    - Create `PanelLayout.tsx` choosing the existing desktop panels or the Bottom_Sheet, rendering the same panel components in both cases (Infra_App: inspector and SRE dashboard; Necro_App: inspector, grimoire and spell bar)
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 4.10, 8.2, 8.3, 8.8_

  - [x] 5.2 Write property tests and unit tests for the Bottom_Sheet
    - `bottomSheetState.pbt.test.ts` in both Apps
    - **Property 5: Bottom_Sheet tab taps follow the collapse/expand transition table**
    - **Validates: Requirements 4.5, 4.6, 4.7**
    - **Property 6: Small-screen classification matches the 768px threshold**
    - **Validates: Requirements 4.1, 4.2, 4.8**
    - Unit tests for collapse, expand, tab switch and the 767/768 boundary
    - _Requirements: 7.4, 7.9_

- [x] 6. Error boundaries (both Apps)
  - [x] 6.1 Implement ErrorBoundary
    - Create `src/hud/ErrorBoundary.tsx` as a class component with `region`, optional `onSceneError`, `getDerivedStateFromError`, `componentDidCatch` logging message and component stack through `console.error`, and a retry button that clears the error state
    - _Requirements: 5.2, 5.4, 5.5, 8.2, 8.3, 8.8_

  - [x] 6.2 Write property test and unit tests for ErrorBoundary
    - `src/hud/__tests__/ErrorBoundary.pbt.test.ts` in both Apps (jsdom environment)
    - **Property 7: An Error_Boundary always shows a named, recoverable fallback**
    - **Validates: Requirements 5.2, 5.4, 5.5**
    - Unit tests for retry behavior
    - _Requirements: 7.6, 7.9_

- [x] 7. Wire everything into each App
  - [x] 7.1 Update `App.tsx` in both Apps
    - Drive `LoadingScreen` from `useMilestoneTracker`; stop mounting it once `scene-ready` is reached
    - Render `useSceneMode` output: `scene-3d` renders the lazily loaded scene, `fallback` and `fallback-unrestorable` render `FallbackView`; the scene's first rendered frame emits `scene-ready`
    - Wrap scene, panel area (`PanelLayout`) and `LoadDialog` each in its own sibling `ErrorBoundary`; pass `onSceneError` on the scene boundary to dispatch `boundary-error`
    - If `App.tsx` would exceed 150 lines, extract a small component into its own file
    - _Requirements: 1.4, 3.2, 3.10, 3.11, 3.12, 4.1, 4.2, 5.1, 5.3, 5.6, 8.2_

  - [x] 7.2 Write wiring tests for both Apps
    - jsdom tests in each App's `__tests__`
    - **Property 8: A failing region never unmounts its siblings**
    - **Validates: Requirements 5.6**
    - Example tests: Scene_Ready removes Loading_Screen; Engine failure shows the CLI_Command; a scene boundary error mounts Fallback_View; reduced-motion renders without the pulse style
    - _Requirements: 1.4, 1.6, 1.7, 5.3, 5.6, 7.9_

- [x] 8. Faster asset loading
  - [x] 8.1 Add `manualChunks` to both `vite.config.ts` files
    - Split `three`, `react`/`react-dom` and the Engine glue into distinct chunks via `build.rollupOptions.output.manualChunks`
    - Add no runtime dependency
    - _Requirements: 2.1, 2.6, 8.7_

- [x] 9. Static HTML, noscript and Landing_Site basics
  - [x] 9.1 Update `index.html` files and `main.tsx`
    - Add static `<div id="boot-loading">` Loading_Screen markup with inline styles to both App `index.html` files; remove that node in each `main.tsx` right before the first render
    - Add a `<noscript>` block to both App `index.html` files stating JavaScript is required and showing `pnpm run morpheus -- scan .`
    - Add a `<noscript>` block to `site/index.html` with the project description and plain links to both Apps and the repository
    - Verify `site/index.html` has title, meta description, viewport meta, `lang`, favicon, and that the site has exactly one `h1`; fix `alt` attributes, accessible names and contrast on the Landing_Site where missing
    - _Requirements: 1.1, 6.1, 6.2, 6.3, 6.4, 6.5, 6.6_

  - [x] 9.2 Write HTML content tests
    - One test file per package (`infrashield-chaos`, `necro-compiler-game`, `site`) reading the source `index.html`
    - Assert the Loading_Screen markup (Apps), the Noscript_Message content, each Lighthouse_Basics item, and exactly one `h1` in `site/src`
    - _Requirements: 7.7_

- [x] 10. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 11. Final verification and size report
  - [x] 11.1 Run lint and typecheck
    - Run `pnpm run lint` (Boundary_Check and Line_Limit) and `pnpm run typecheck`
    - Fix any violations, including files over 150 lines, then re-run until both exit 0
    - _Requirements: 8.2, 8.3, 8.4, 8.5, 8.6_

  - [x] 11.2 Run both app builds and verify dist
    - Run `pnpm --filter infrashield-chaos run build` and `pnpm --filter necro-compiler-game run build`, both exit code 0
    - Run `pnpm run build:site` and `pnpm run verify:dist`; confirm no new failure
    - _Requirements: 2.2, 2.6, 2.7_

  - [x] 11.3 Write built-output modulepreload test
    - In each App, add a test that reads the built `dist/index.html` and asserts a `modulepreload` link for every statically imported chunk of the entry; it runs after the builds from 11.2
    - _Requirements: 2.2_

  - [x] 11.4 Run all tests, including app tests
    - Run `pnpm run test` (Core, CLI, site)
    - Run `pnpm --filter infrashield-chaos run test` and `pnpm --filter necro-compiler-game run test`
    - Run `pnpm run test:pbt`
    - All commands must exit 0; fix any failure and re-run
    - _Requirements: 7.8, 7.9_

  - [x] 11.5 Record after sizes in `bundle-sizes.md`
    - Re-gzip every chunk from the fresh builds of 11.2 and fill the "After" tables per App, with the same method as task 1
    - Add per-chunk before/after delta and the entry-chunk-plus-static-imports total before and after
    - If an entry chunk grew, state the reason in the file
    - _Requirements: 2.3, 2.4, 2.5_

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Task 1 must finish before task 8.1, since it records the "before" sizes
- Task 11 sub-tasks are required and run in order: lint/typecheck, builds, built-output test, all tests, size report
- Property tests validate universal properties, unit tests validate examples and edge cases
- Every new file must be at most 150 lines and every mutation of `packages/morpheus-ast-core/` is out of scope

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1", "3.1", "5.1", "6.1", "8.1"] },
    { "id": 2, "tasks": ["4.1", "2.2", "3.2", "5.2", "6.2"] },
    { "id": 3, "tasks": ["4.2", "7.1"] },
    { "id": 4, "tasks": ["7.2", "9.1"] },
    { "id": 5, "tasks": ["9.2"] },
    { "id": 6, "tasks": ["10"] },
    { "id": 7, "tasks": ["11.1"] },
    { "id": 8, "tasks": ["11.2"] },
    { "id": 9, "tasks": ["11.3"] },
    { "id": 10, "tasks": ["11.4"] },
    { "id": 11, "tasks": ["11.5"] }
  ]
}
```
