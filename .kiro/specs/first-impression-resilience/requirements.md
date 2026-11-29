# Requirements Document

## Introduction

A judge's first seconds with the project decide the impression. Today each App shows a blank page while the 3D bundle downloads, fails visibly when WebGL is unavailable or lost, is cramped on phones, and crashes whole on a render error. This feature adds a loading screen driven by real milestones, faster asset loading with measured chunk sizes, a WebGL fallback that still shows real engine findings in 2D, a small-screen bottom sheet, error boundaries, Landing_Site Lighthouse basics with a noscript message, and unit tests. All work lives in the Apps and the Landing_Site. The Core_Package is not changed.

## Glossary

- **Core_Package**: The workspace package at `packages/morpheus-ast-core/`.
- **Necro_App**: The gothic dungeon application at `apps/necro-compiler-game/`.
- **Infra_App**: The cyber city application at `apps/infrashield-chaos/`.
- **App**: Either Necro_App or Infra_App.
- **Landing_Site**: The static site at `site/`.
- **Engine**: The object returned by `createEngine()` and typed by `packages/morpheus-ast-core/src/contracts.ts`.
- **Adapter**: The file `apps/*/src/adapter.ts` of an App.
- **Loading_Screen**: The full-viewport screen an App shows from first paint until the first interactive frame.
- **Milestone**: A real, observable startup event of an App. The Milestones are, in order: Script_Loaded, Engine_Ready, Sample_Analyzed, Scene_Ready.
- **Script_Loaded**: The Milestone reached when the main JavaScript module of the App has started executing.
- **Engine_Ready**: The Milestone reached when the Adapter has created the Engine and its parser has finished initializing.
- **Sample_Analyzed**: The Milestone reached when the Engine has returned its first analysis result.
- **Scene_Ready**: The Milestone reached when the 3D scene has rendered its first frame.
- **Stage_Label**: The text on the Loading_Screen naming the Milestone currently pending.
- **Progress_Bar**: The bar on the Loading_Screen showing the count of reached Milestones divided by the total of 4.
- **Modulepreload_Hint**: A `<link rel="modulepreload">` element for a JavaScript chunk in the App's `index.html` build output.
- **Manual_Chunks**: The Vite `build.rollupOptions.output.manualChunks` configuration of an App.
- **Size_Report**: The file `.kiro/specs/first-impression-resilience/bundle-sizes.md` recording per-chunk gzip sizes before and after the change.
- **WebGL_Probe**: The function that tests whether a WebGL rendering context can be created.
- **Fallback_View**: The 2D view an App shows in place of the 3D scene when WebGL is unavailable or lost.
- **Finding_List**: The list in the Fallback_View of real findings returned by the Engine, each with severity, rule label, file and line.
- **World_Links**: The Switch_World_Link to the other App and the Hub_Link to the Landing_Site already defined in `.kiro/specs/landing-hub-and-onboarding/`.
- **CLI_Command**: The text `pnpm run morpheus -- scan .` shown to the user as a way to run the analysis without a browser.
- **Context_Lost_Event**: The `webglcontextlost` event on the render canvas.
- **Context_Restored_Event**: The `webglcontextrestored` event on the render canvas.
- **Small_Screen**: A viewport whose width is less than 768 CSS pixels.
- **Bottom_Sheet**: The panel docked to the bottom edge of the viewport on a Small_Screen that holds the inspector and finding panels.
- **Peek_Bar**: The collapsed state of the Bottom_Sheet, a single row of tab buttons.
- **Expanded_Sheet**: The expanded state of the Bottom_Sheet, covering 50% of the viewport height.
- **Error_Boundary**: A React error boundary component wrapping a region of an App.
- **Lighthouse_Basics**: The set of Landing_Site head and markup items that Lighthouse checks for SEO and accessibility: document title, meta description, viewport meta, `lang` attribute, favicon, and a single `h1`.
- **Noscript_Message**: The content of a `<noscript>` element in the Landing_Site and App `index.html` files.
- **Line_Limit**: The 150-line maximum per source file enforced by `pnpm run lint:length`.
- **Boundary_Check**: The root script `pnpm run lint:boundaries`.

## Requirements

### Requirement 1: Loading screen with real milestones

**User Story:** As a judge, I want to see what the App is doing while it starts, so that a slow first load does not look like a broken page.

#### Acceptance Criteria

1. THE App `index.html` SHALL contain a Loading_Screen in its static markup so that the Loading_Screen paints before any JavaScript executes.
2. WHEN an App reaches a Milestone, THE Loading_Screen SHALL update the Stage_Label to name the next pending Milestone and advance the Progress_Bar by one quarter.
3. THE Loading_Screen SHALL derive every Stage_Label and Progress_Bar value from Milestone events emitted by the App code, and from no timer or fixed delay.
4. WHEN the App reaches Scene_Ready, THE Loading_Screen SHALL be removed from the document within 500 ms.
5. IF a Milestone is not reached within 15 seconds after the previous Milestone, THEN THE Loading_Screen SHALL display a message naming the stalled Milestone and a reload button.
6. IF the Engine fails to initialize, THEN THE Loading_Screen SHALL display the failure message and the CLI_Command in place of the Progress_Bar.
7. WHERE the user agent reports `prefers-reduced-motion: reduce`, THE Loading_Screen SHALL render without animation.
8. THE Milestone tracker SHALL be a module that has no import from React, so that unit tests run in the node environment.

### Requirement 2: Faster asset loading and measured chunk sizes

**User Story:** As a judge on a cold connection, I want the App to fetch its code in parallel, so that the 3D scene appears sooner.

#### Acceptance Criteria

1. THE Manual_Chunks configuration of each App SHALL be written in TypeScript in the App's `vite.config.ts` and SHALL separate at least the 3D rendering libraries, the React libraries and the Engine WASM glue into distinct chunks.
2. WHEN `pnpm --filter <app> run build` completes, THE built `index.html` of each App SHALL contain a Modulepreload_Hint for every chunk the entry module imports statically.
3. THE Size_Report SHALL list, for each App and each chunk, the gzip size in kilobytes before and after this feature, measured from a production build.
4. THE Size_Report SHALL state the total gzip size of the entry chunk and its static imports before and after this feature for each App.
5. IF the entry chunk gzip size after this feature exceeds its size before this feature, THEN THE Size_Report SHALL state the reason for the increase.
6. THE Manual_Chunks configuration SHALL keep the build exit code equal to 0 for both Apps.
7. WHEN `pnpm run verify:dist` runs, THE script SHALL report no new failure caused by the chunk changes.

### Requirement 3: WebGL fallback with 2D findings

**User Story:** As a judge on a device without WebGL, I want to see real analysis results anyway, so that I can still judge the engine.

#### Acceptance Criteria

1. WHEN an App starts, THE WebGL_Probe SHALL attempt to create a WebGL rendering context before the 3D scene mounts.
2. IF the WebGL_Probe fails, THEN THE App SHALL mount the Fallback_View in place of the 3D scene and SHALL skip loading the 3D rendering chunk.
3. WHILE the Fallback_View is shown, THE App SHALL run the Engine on the loaded source through the Adapter exactly as it does with the 3D scene.
4. WHILE the Fallback_View is shown, THE Finding_List SHALL list every finding returned by the Engine, each with severity, rule label, file and line.
5. THE Finding_List SHALL contain only findings returned by the Engine and no static sample data.
6. IF the Engine returns zero findings, THEN THE Finding_List SHALL display the text "No findings".
7. WHILE the Fallback_View is shown, THE Fallback_View SHALL display the World_Links.
8. WHILE the Fallback_View is shown, THE Fallback_View SHALL display the CLI_Command with a copy button.
9. WHILE the Fallback_View is shown, THE Fallback_View SHALL keep the load dialog available so that the user can load other source code.
10. WHEN a Context_Lost_Event fires, THE App SHALL call `preventDefault()` on the event and SHALL mount the Fallback_View with the current Engine results.
11. WHEN a Context_Restored_Event fires, THE App SHALL unmount the Fallback_View and SHALL re-mount the 3D scene with the current Engine results.
12. IF a Context_Restored_Event does not fire within 5 seconds after a Context_Lost_Event, THEN THE Fallback_View SHALL display a message that the 3D view could not be restored and a reload button.
13. THE Fallback_View SHALL reach Scene_Ready equivalent state by emitting the Scene_Ready Milestone after the Finding_List first renders, so that the Loading_Screen is removed.

### Requirement 4: Small-screen bottom sheet

**User Story:** As a judge on a phone, I want the panels in a bottom sheet, so that the 3D view stays visible and the panels stay reachable.

#### Acceptance Criteria

1. WHILE the viewport is a Small_Screen, THE App SHALL render the inspector and finding panels inside the Bottom_Sheet.
2. WHILE the viewport is not a Small_Screen, THE App SHALL render the panels in their existing desktop layout and SHALL NOT render the Bottom_Sheet.
3. WHEN the Bottom_Sheet mounts, THE Bottom_Sheet SHALL start in the Peek_Bar state.
4. THE Peek_Bar SHALL show one tab button per panel, each at least 44 CSS pixels high.
5. WHEN the user taps a tab button on the Peek_Bar, THE Bottom_Sheet SHALL expand to the Expanded_Sheet and SHALL show the tapped panel.
6. WHEN the user taps the active tab button on the Expanded_Sheet, THE Bottom_Sheet SHALL collapse to the Peek_Bar.
7. WHEN the user taps a different tab button on the Expanded_Sheet, THE Bottom_Sheet SHALL stay expanded and SHALL show the tapped panel.
8. WHEN the viewport width changes across the 768 pixel threshold, THE App SHALL switch between the Bottom_Sheet and the desktop layout without reloading.
9. THE Bottom_Sheet SHALL set `aria-expanded` on the tab buttons and `role="tabpanel"` on the panel area.
10. THE Bottom_Sheet state logic SHALL be a module that has no import from React, so that unit tests run in the node environment.

### Requirement 5: Error boundaries

**User Story:** As a judge, I want a failure in one panel to leave the rest of the App usable, so that one bug does not blank the page.

#### Acceptance Criteria

1. THE App SHALL wrap the 3D scene, the panel area and the load dialog each in a separate Error_Boundary.
2. IF a component inside an Error_Boundary throws during render, THEN THE Error_Boundary SHALL replace that region with a message naming the region and a retry button.
3. IF the 3D scene Error_Boundary catches an error, THEN THE App SHALL mount the Fallback_View.
4. WHEN the user presses the retry button, THE Error_Boundary SHALL re-render its children.
5. WHEN an Error_Boundary catches an error, THE Error_Boundary SHALL write the error message and component stack to `console.error`.
6. THE App SHALL keep the sibling regions of a failed Error_Boundary mounted and interactive.

### Requirement 6: Landing site Lighthouse basics and noscript

**User Story:** As a judge opening the hub URL, I want the page to be fast, accessible and readable without JavaScript, so that the first impression is clean.

#### Acceptance Criteria

1. THE Landing_Site `index.html` SHALL contain every Lighthouse_Basics item.
2. THE Landing_Site SHALL contain exactly one `h1` element.
3. THE Landing_Site `index.html` SHALL contain a Noscript_Message with the project description and plain links to both Apps and to the repository.
4. THE `index.html` of each App SHALL contain a Noscript_Message stating that JavaScript is required and showing the CLI_Command.
5. THE Landing_Site SHALL give every `img` element an `alt` attribute and every interactive element an accessible name.
6. THE Landing_Site SHALL render text with a contrast ratio of at least 4.5:1 against its background.
7. WHEN Lighthouse runs against the Landing_Site production build, THE Landing_Site SHALL score at least 90 in each of the Accessibility, Best Practices and SEO categories.

### Requirement 7: Unit tests

**User Story:** As a maintainer, I want the new logic covered by tests, so that regressions in first-load behavior are caught.

#### Acceptance Criteria

1. THE test suite SHALL include unit tests for the Milestone tracker covering ordering, progress value, stall detection and Engine failure.
2. THE test suite SHALL include unit tests for the WebGL_Probe covering a context that is created, a context that is null, and a probe that throws.
3. THE test suite SHALL include unit tests for the context lost and restored state transitions including the 5 second restore timeout.
4. THE test suite SHALL include unit tests for the Bottom_Sheet state logic covering collapse, expand, tab switch and the 768 pixel threshold.
5. THE test suite SHALL include unit tests for the Finding_List mapping covering zero findings, one finding and many findings.
6. THE test suite SHALL include unit tests for the Error_Boundary retry behavior.
7. THE test suite SHALL include a unit test that verifies the `index.html` of each App and the Landing_Site contains the required Noscript_Message and Lighthouse_Basics items.
8. WHEN `pnpm run test` runs, THE test suite SHALL pass with exit code 0.
9. THE tests for Necro_App and Infra_App SHALL each cover the same behaviors listed in criteria 1 to 6.

### Requirement 8: Repository constraints

**User Story:** As a maintainer, I want this feature to respect the Skeleton Crew rules, so that the repository checks stay green.

#### Acceptance Criteria

1. THE feature SHALL leave every file under `packages/morpheus-ast-core/` unchanged.
2. THE feature SHALL keep every new and modified source file at or below the Line_Limit.
3. THE feature SHALL introduce no use of the TypeScript type `any`.
4. THE App code SHALL import from `packages/morpheus-ast-core/` only through `contracts` and, in the Adapter, `src/index`.
5. WHEN `pnpm run lint` runs, THE repository SHALL report zero violations of the Boundary_Check and the Line_Limit.
6. WHEN `pnpm run typecheck` runs, THE repository SHALL report zero errors.
7. THE feature SHALL add no runtime dependency to the Core_Package.
8. THE feature SHALL implement Loading_Screen, Fallback_View, Bottom_Sheet and Error_Boundary code separately in each App, with no new shared package.
