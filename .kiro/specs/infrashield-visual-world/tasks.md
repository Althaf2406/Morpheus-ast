# Implementation Plan: infrashield-visual-world

## Overview

Implementation language: TypeScript (strict, no `any`). All work stays under `apps/infrashield-chaos/` and `.kiro/steering/`. Order: verify and finalize the steering file first, then design tokens, fonts, panels, controls, and readouts, then the restyle of existing surfaces (Load dialog, Inspector, tour, WebGL fallback, mobile bottom sheet, chrome icon buttons), then the Three.js scene (night city, fault, patch and rollback, hover and select tags, idle drift) with the Phase_Reducer, then the final layout check and the verification tasks (`lint:length`, `lint:boundaries`, typecheck, tests, build). Every task is required (no optional tasks), including every property test and every update to an existing test that asserts old styling. Every task follows `.kiro/steering/infrashield-design-system.md`. Every new or edited file stays at or under 150 lines. Components and Three.js modules read colors and sizes from Design_Tokens and contain no literal hex colors. Fault, patch, rollback, bugfix, and load logic and `packages/morpheus-ast-core/` are not modified. The `necro-visual-world` spec and `.kiro/steering/necro-design-system.md` stay unchanged.

## Tasks

- [x] 1. Verify and finalize the steering file (first task)
  - Follows `.kiro/steering/infrashield-design-system.md`. This is the very first task; nothing else starts until it is verified and final. The file already exists from the requirements phase, so verify it against `requirements.md` and fix gaps rather than recreating it
  - Verify front matter is `inclusion: fileMatch` and `fileMatchPattern: 'apps/infrashield-chaos/**'`
  - Verify it documents: the Grid Control Room concept, the full eleven-color Palette with names and hex values (night #0b0d0c, board #15181a, rail #2b3133, label #e9e4d4, muted #9a9a8c, sodium #ffa83a, safe #2fbf71, caution #ffd21f, danger #e5242b, info #3b82c4, phosphor #9cff8a), the type families and scale (11, 12, 14, 16, 22, 32, 56), Panel rules, control rules, readout rules, layout, Scene rules, and the Reduced_Motion rule
  - Verify the "Anti-slop rules" section forbids neon-cyan cyberpunk, purple gradients, Inter, Roboto, Arial and system-ui fonts, rounded soft-shadow cards, glassmorphism blur panels, and generic dashboard card grids
  - Verify it states that it supersedes the look statements in `.kiro/steering/chaos-engineering-sre.md`, and that components consume Design_Tokens with no literal hex colors
  - Add a superseded-notice at the top of `.kiro/steering/chaos-engineering-sre.md` pointing to the steering file (keep its data-boundary and code-style rules)
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7_

> **Design system rule for every later task:** every task below that creates or edits UI (CSS, controls, readouts, restyled surfaces, scene modules, wiring) MUST follow `.kiro/steering/infrashield-design-system.md`: read colors, sizes, and spacing from Design_Tokens, use no literal hex colors, use no blur, `backdrop-filter`, or drop-shadow elevation, glow only on LEDs, and honor the Panel, control, readout, layout, Scene, and Reduced_Motion rules.

- [x] 2. Design tokens, fonts, and panels
  - [x] 2.1 Create `src/design/tokens.ts` and `src/design/contrast.ts`
    - Follows `.kiro/steering/infrashield-design-system.md`
    - Define `PALETTE` (eleven colors), `PaletteKey`, `TYPE_SCALE`, `PANEL_RADIUS_PX = 0`, `MAX_RADIUS_PX = 2`, `LARGE_TEXT_PX = 22`, `CSS_VARS` (generated from `PALETTE`), and `applyCssVars`
    - Create pure `contrastRatio(a, b)` in `contrast.ts` (used by tests only)
    - Call `applyCssVars(document.documentElement.style)` once on mount in `App.tsx`
    - Replace the color constants in `faultTypes.ts` (`COLOR_FAULTED`, `COLOR_AFFECTED`, `COLOR_HEALTHY`) with imports from `design/tokens.ts`
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6_

  - [x] 2.2 Add bundled fonts: `src/design/fonts.ts` and `src/design/typography.css`
    - Follows `.kiro/steering/infrashield-design-system.md`
    - Add `@fontsource/barlow-condensed` (600, 700), `@fontsource/ibm-plex-mono` (400), and `@fontsource/ibm-plex-sans` (400) to `apps/infrashield-chaos/package.json` and install with pnpm
    - `fonts.ts` imports the font CSS and exports `FONT_LABEL`, `FONT_MONO`, `FONT_PROSE` (generic fallbacks `sans-serif`, `monospace`, `serif` only); import it once from `App.tsx`
    - `typography.css` declares `.is-label`/`.is-heading` (Barlow Condensed, uppercase, 600/700), `.is-mono` (IBM Plex Mono, tabular figures), `.is-prose` (IBM Plex Sans); no CDN URL and no Inter, Roboto, Arial, or system-ui anywhere
    - Replace remaining inline font-family strings in existing components with these classes or the exported constants
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7_

  - [x] 2.3 Create `Panel`, `IdTag`, and `panel.css` in `src/design/` and `src/design/components/`
    - Follows `.kiro/steering/infrashield-design-system.md`
    - `Panel({ idTag, hazard?, children })` with flat board surface, 1px rail border, square corners, four CSS-only screw heads, and an engraved ID_Tag strip (yellow on black)
    - Export pure `formatIdTag(panelNumber, name)` returning `PNL-NN // NAME`
    - `.is-panel--hazard` draws the hazard-stripe trim using only `--is-caution` and `--is-night`; used only by the Fault_Console
    - No blur, `backdrop-filter`, or drop-shadow in `panel.css`; glow halos are declared only for LEDs
    - Colors, sizes, and spacing come from the `--is-*` variables only
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7_

  - [x] 2.4 Write property test for CSS variables mirroring tokens
    - **Property 1: CSS variables mirror Design_Tokens**
    - **Validates: Requirements 2.4**
    - File: `src/design/__tests__/tokens.pbt.test.ts`

  - [x] 2.5 Write property test for ID tag formatting
    - **Property 2: ID tag formatting**
    - **Validates: Requirements 4.3**
    - File: `src/design/components/__tests__/idTag.pbt.test.ts`

  - [x] 2.6 Write property test for contrast ratio
    - **Property 22: Contrast ratio is symmetric and bounded below by 1**
    - **Validates: Requirements 14.3**
    - File: `src/design/__tests__/contrast.pbt.test.ts`

  - [x] 2.7 Write unit tests for tokens, fonts, panels, and scans
    - Exact Palette, type scale, and radius tables; single-source test that fails when a color, type size, or spacing value is defined in more than one source; scan that fails on any literal hex color under `src/` outside `tokens.ts` (`noHexLiterals.test.ts`)
    - Font bundle scan: `fontBundle.test.ts` reads `fonts.ts` and `typography.css` and fails on `http`/`https` or on `inter`, `roboto`, `arial`, `system-ui` (case-insensitive)
    - `paletteContrast.test.ts`: every text and background pair used by the app meets 4.5:1; `danger` and `info` text appears only at 22px or larger with 3:1 or higher
    - Panel checks: screw heads, ID tag, hazard trim only on the Fault_Console, no blur or drop-shadow, glow only on LEDs
    - _Requirements: 2.1, 2.2, 2.3, 2.5, 3.6, 3.7, 4.1, 4.2, 4.4, 4.5, 4.6, 4.7, 14.1, 14.2, 14.3, 14.10_

- [x] 3. Fault controls
  - [x] 3.1 Create `faultSelectorNav.ts` and `FaultSelector.tsx`; render it from `FaultTypeSelect.tsx`
    - Follows `.kiro/steering/infrashield-design-system.md`
    - Pure `nextSelectorIndex(current, key, length)`: bounded, non-wrapping, Home and End supported
    - `FaultSelector` renders the four `FAULT_TYPES` as a `role="radiogroup"` segmented control with 44px hit targets and the shared caution focus ring; `FaultTypeSelect` keeps its `{ value, onChange }` contract
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.12, 5.13_

  - [x] 3.2 Create `guardedSwitchMachine.ts` and `GuardedSwitch.tsx`; render it from `InjectFaultButton.tsx` and update `FaultToolbar.tsx`
    - Follows `.kiro/steering/infrashield-design-system.md`
    - Pure total `guardedSwitchReducer(state, action)` over `closed | armed | fired` and `ACTIVATE | ESCAPE | COMPLETE`
    - `GuardedSwitch` calls the existing inject action exactly once on entering `fired`, handles click and Enter, cancels on Esc while armed, returns to `closed` when the existing fault injection completes; the safety cover renders end states without a hinge transition under Reduced_Motion
    - Wrap the fault controls in a hazard-trim `Panel` with ID_Tag `PNL-02 // FAULT CONSOLE`
    - _Requirements: 5.5, 5.6, 5.7, 5.8, 5.9, 5.12, 5.13, 5.14, 4.4_

  - [x] 3.3 Create `PushButton.tsx`, `Led.tsx`, and the shared control CSS
    - Follows `.kiro/steering/infrashield-design-system.md`
    - `PushButton({ kind: "patch" | "rollback", label, onClick, disabled? })`: Apply Patch in `--is-safe`, Rollback in `--is-caution`, 44px minimum hit target, shared `.is-control:focus-visible` ring in the caution color
    - Pure `ledClassName(state, reducedMotion)` mapping `blinking` to steady under Reduced_Motion; LED glow halo is the only glow in the app
    - _Requirements: 5.10, 5.11, 5.12, 5.13, 5.14, 4.7_

  - [x] 3.4 Write property test for Fault_Selector navigation
    - **Property 3: Fault_Selector navigation is bounded and non-wrapping**
    - **Validates: Requirements 5.2, 5.3, 5.4, 14.6**
    - File: `src/design/components/__tests__/faultSelectorNav.pbt.test.ts`

  - [x] 3.5 Write property test for the Guarded_Switch state machine
    - **Property 4: Guarded_Switch state machine is total and matches the transition table**
    - **Validates: Requirements 5.5, 5.6, 5.7, 5.8, 5.9, 14.5**
    - File: `src/design/components/__tests__/guardedSwitchMachine.pbt.test.ts`

  - [x] 3.6 Write property test for reduced-motion LED and cover
    - **Property 5: Reduced motion suppresses LED blink and the safety-cover hinge**
    - **Validates: Requirements 5.14**
    - File: `src/design/components/__tests__/reducedMotionLed.pbt.test.ts`

  - [x] 3.7 Write unit tests for the controls
    - Selector arrow keys, Home, End, bounds; Guarded_Switch closed to armed to fired, Esc cancel, Enter activation, single inject call; Push_Button colors; LED modes; 44px hit targets; shared focus ring rule
    - _Requirements: 5.5, 5.6, 5.7, 5.8, 5.10, 5.11, 5.12, 5.13, 14.5, 14.6_

  - [x] 3.8 Update existing tests that assert the old fault-control styling
    - Update `src/components/city/__tests__/faultTypeSelect.test.tsx` and any `wiring.test.tsx` / `wiringFixtures.tsx` assertions on the old `<select>`, inject button, or color styling so they assert the new controls, keeping behavior assertions (callbacks, accessible names) intact
    - _Requirements: 14.11, 8.7_

- [x] 4. Instrument readouts and layout
  - [x] 4.1 Create `gaugeMath.ts` and `Gauge.tsx`; render it from `BlastRadiusCard.tsx`
    - Follows `.kiro/steering/infrashield-design-system.md`
    - Pure `clampGauge` (non-finite maps to 0) and `needleAngle` (linear between `GAUGE_MIN_ANGLE_DEG` and `GAUGE_MAX_ANGLE_DEG`); needle plus a Segment_Readout at 56px IBM Plex Mono in `--is-phosphor`
    - `BlastRadiusCard` keeps its existing data props
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

  - [x] 4.2 Create `Annunciator.tsx`
    - Follows `.kiro/steering/infrashield-design-system.md`
    - Props `{ lamps, litIds }`; one labeled Lamp per target and affected function in array order (Reveal_Order), target in `--is-danger`, affected in `--is-caution`, unlit lamps dim
    - _Requirements: 6.6, 6.7, 6.8_

  - [x] 4.3 Create `alarmLogFormat.ts` and `AlarmLog.tsx`; update `SecurityFindingsCard.tsx` and `TopologyMetricsCard.tsx`
    - Follows `.kiro/steering/infrashield-design-system.md`
    - Pure `formatAlarmLine` (time, severity, function name, file:line) and `severityTagBorderColor` (HIGH and CRITICAL danger, else caution); severity tag in label color on board; empty-state line `NO ACTIVE FINDINGS`
    - `SecurityFindingsCard` renders `AlarmLog`; `TopologyMetricsCard` renders small labeled Counters in IBM Plex Mono
    - _Requirements: 6.9, 6.10, 6.11, 6.12_

  - [x] 4.4 Restyle the layout in `PanelLayout.tsx`, `CityPanels.tsx`, and `SREDashboardPanel.tsx`
    - Follows `.kiro/steering/infrashield-design-system.md`
    - Fault_Console `Panel` at the left; Instrument_Rack at the right holding Gauge, Annunciator, Counters, Alarm_Log, Patch card (`AIPatchCard` with `PushButton`s), and Bugfix actions, arranged by function and not as equal-size card tiles; same content moves into the Mobile_Sheet on small screens
    - _Requirements: 7.1, 7.2, 7.3, 7.4_

  - [x] 4.5 Write property test for the Gauge
    - **Property 6: Gauge clamps and maps linearly, with non-finite input defined as zero**
    - **Validates: Requirements 6.2, 6.3, 6.4, 14.7**
    - File: `src/design/components/__tests__/gaugeMath.pbt.test.ts`

  - [x] 4.6 Write property test for the Annunciator
    - **Property 7: Annunciator renders exactly the target-and-affected lamp set, colored by kind, in Reveal_Order**
    - **Validates: Requirements 6.6, 6.7, 6.8, 14.8**
    - File: `src/design/components/__tests__/annunciator.pbt.test.ts`

  - [x] 4.7 Write property test for Alarm_Log formatting
    - **Property 8: Alarm log lines contain all four required fields and tag color follows severity**
    - **Validates: Requirements 6.10, 6.11**
    - File: `src/design/components/__tests__/alarmLogFormat.pbt.test.ts`

  - [x] 4.8 Write unit tests for readouts and layout placement
    - Gauge needle angle at 0, 50, and 100; Segment_Readout styling; Counters styling; Alarm_Log empty state; Fault_Console left and Instrument_Rack right; Mobile_Sheet holds rack content on small screens
    - _Requirements: 6.5, 6.9, 6.12, 7.1, 7.2, 7.3, 7.4, 14.7_

  - [x] 4.9 Update existing tests that assert the old readout and panel styling
    - Update `panels.test.tsx`, `patchAndCascade.test.tsx`, `findingLabels.test.tsx`, `sreDashboard.pbt.test.ts`, and `panelFixtures.ts` assertions on old card markup, colors, or fonts to assert the new readouts, keeping behavior assertions intact
    - _Requirements: 14.11_

- [x] 5. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 6. Restyle existing surfaces
  - [x] 6.1 Restyle the Load dialog
    - Follows `.kiro/steering/infrashield-design-system.md`
    - `LoadDialog.tsx` content in `<Panel idTag={formatIdTag(1, "LOAD REPOSITORY")}>`; `GitHubTab`, `PasteTab`, `UploadTab`, `LoadControls`, `LoadSummaryView`, and `loadStyles.ts` use the new Controls and tokens; props, callbacks, `aria-*`, and `data-testid` unchanged
    - _Requirements: 8.1, 8.7_

  - [x] 6.2 Restyle the Inspector
    - Follows `.kiro/steering/infrashield-design-system.md`
    - `InspectorPanel.tsx`, `InspectorDock.tsx`, `InspectorDiff.tsx`, and `inspectorStyles.ts`: `<Panel idTag="PNL-04 // INSPECTOR">`, findings in Alarm_Log style, Controls from this feature; behavior and accessible names unchanged
    - _Requirements: 8.2, 8.7_

  - [x] 6.3 Restyle the tour
    - Follows `.kiro/steering/infrashield-design-system.md`
    - `TourOverlay.tsx` and `TourChrome.tsx`: cards as `Panel` with ID_Tag, nav buttons as `PushButton`; tour state and gating logic unchanged
    - _Requirements: 8.3, 8.7_

  - [x] 6.4 Restyle the WebGL fallback
    - Follows `.kiro/steering/infrashield-design-system.md`
    - `FallbackView.tsx` and `fallbackStyles.ts`: `<Panel idTag="PNL-05 // FALLBACK">` with Counters
    - _Requirements: 8.4, 8.7_

  - [x] 6.5 Restyle the mobile bottom sheet
    - Follows `.kiro/steering/infrashield-design-system.md`
    - `BottomSheet.tsx`: Panel with ID_Tag `PNL-06 // RACK` and a drag handle in `--is-rail`; `bottomSheetState.ts` logic unchanged
    - _Requirements: 8.5, 8.7_

  - [x] 6.6 Restyle the chrome icon buttons
    - Follows `.kiro/steering/infrashield-design-system.md`
    - `ReplayButton.tsx`, `HubLink.tsx`, `SwitchWorldLink.tsx`, and the mute toggle (`audio/MuteToggle.tsx`): square `.is-chrome-btn`, rail border, 44px by 44px hit target, caution focus ring; accessible names unchanged
    - _Requirements: 8.6, 8.7, 5.13_

  - [x] 6.7 Update existing tests that assert the old surface styling
    - Update `LoadDialog.test.tsx`, `LoadControls.test.tsx`, `inspector.test.tsx`, `bottomSheetLayout.test.tsx`, `FallbackView.test.tsx`, `tourLinks.test.tsx`, `src/__tests__/App.test.tsx`, `indexHtml.test.ts`, and the audio `MuteToggle` test to assert the new styling and the Panel and ID_Tag wrapping; keep behavior assertions intact
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 14.11_

- [x] 7. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 8. Night city scene and Phase_Reducer
  - [x] 8.1 Create `src/components/city/phaseReducer.ts` (and `phaseTimings.ts` if needed for the 150-line limit)
    - Follows `.kiro/steering/infrashield-design-system.md`
    - Pure `phaseState(phase, elapsedMs, affectedOrder, reducedMotion)` returning `PhaseState` (`targetLit`, `beaconOn`, `groundRingProgress`, `litAffectedIds`, `strobeProgress`); `PHASE_DURATION_MS`; elapsed time clamped; Reduced_Motion evaluates at the final state; target step precedes affected steps in Reveal_Order; `rollback` delegates to `patch` at `duration - t`; empty `affectedOrder` still defines the target step
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 12.7, 12.8_

  - [x] 8.2 Write property test for Phase_Reducer purity
    - **Property 12: Phase_Reducer is a pure, deterministic function**
    - **Validates: Requirements 12.1, 12.2**
    - File: `src/components/city/__tests__/phaseReducerPure.pbt.test.ts`

  - [x] 8.3 Write property test for step ordering
    - **Property 13: Target step precedes every affected step, in Reveal_Order**
    - **Validates: Requirements 12.3, 12.8**
    - File: `src/components/city/__tests__/phaseReducerOrder.pbt.test.ts`

  - [x] 8.4 Write property test for start and end states
    - **Property 14: Elapsed time 0 yields the start state; elapsed time at or beyond duration yields the final state**
    - **Validates: Requirements 12.4, 12.5**
    - File: `src/components/city/__tests__/phaseReducerBounds.pbt.test.ts`

  - [x] 8.5 Write property test for reduced motion
    - **Property 15: Reduced motion always yields the final state**
    - **Validates: Requirements 12.6, 10.8, 11.5**
    - File: `src/components/city/__tests__/phaseReducerReduced.pbt.test.ts`

  - [x] 8.6 Write property test for rollback reversal
    - **Property 16: Rollback is the time-reverse of patch**
    - **Validates: Requirements 11.4, 12.7**
    - File: `src/components/city/__tests__/phaseReducerRollback.pbt.test.ts`

  - [x] 8.7 Create `nightCity.ts` and `windowGrid.ts`
    - Follows `.kiro/steering/infrashield-design-system.md`
    - `nightCity.ts`: dark concrete Building `InstancedMesh` with thin roof outline and existing complexity-based height, dark asphalt ground with faint road markings, every color from `PALETTE`; restyle `CityNodes.tsx` to use it
    - `windowGrid.ts`: pure seeded `windowCells(buildingId, cellCount)` feeding an emissive sparse sodium window grid shader; deterministic per Building
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.8, 9.9_

  - [x] 8.8 Write property test for window lighting
    - **Property 9: Window lighting is deterministic per building**
    - **Validates: Requirements 9.3**
    - File: `src/components/city/__tests__/windowGrid.pbt.test.ts`

  - [x] 8.9 Create `roadPulses.ts` and restyle `CityEdges.tsx`
    - Follows `.kiro/steering/infrashield-design-system.md`
    - Roads with a faint sodium glow; `MAX_ROAD_PULSES = 64` instanced light pulses moving in the call direction using `instancePose.ts`; Roads incident to an affected Building render in `--is-caution`; one `InstancedMesh` each for Buildings and Roads
    - _Requirements: 9.5, 9.6, 9.7, 9.8, 10.5_

  - [x] 8.10 Write property test for the pulse cap
    - **Property 10: Road pulses never exceed the fixed cap**
    - **Validates: Requirements 9.6, 9.7**
    - File: `src/components/city/__tests__/roadPulses.pbt.test.ts`

  - [x] 8.11 Write property test for draw-call independence
    - **Property 11: Draw call count for Buildings and Roads is independent of node/edge count**
    - **Validates: Requirements 9.8**
    - File: `src/components/city/__tests__/drawCallBudget.pbt.test.ts`

  - [x] 8.12 Write property test for affected roads
    - **Property 17: Affected roads equal exactly the roads incident to an affected building**
    - **Validates: Requirements 10.5**
    - File: `src/components/city/__tests__/affectedRoads.pbt.test.ts`

  - [x] 8.13 Create `beacon.ts`, `groundRing.ts`, and `strobe.ts`
    - Follows `.kiro/steering/infrashield-design-system.md`
    - Each is a `create*(scene) -> { tick(phaseState), dispose }` factory consuming `PhaseState` fields only (no independent timing): red rotating roof beacon on the target, one-shot red ground ring, one red screen-edge strobe pulse; target Building lights cut and affected Buildings flicker then turn caution via `PhaseState`; all disposed on unmount
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.7, 10.8, 15.11_

  - [x] 8.14 Create the patch and rollback visuals in `patchSweep.ts`
    - Follows `.kiro/steering/infrashield-design-system.md`
    - Green sweep over the target Building, affected Buildings re-lit in warm sodium one at a time in Reveal_Order, beacon off; rollback plays the same visuals from `phaseState("rollback", ...)`; final state shown at elapsed 0 under Reduced_Motion
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5, 15.11_

  - [x] 8.15 Create `buildingTag.ts` and `selectionMarker.ts`
    - Follows `.kiro/steering/infrashield-design-system.md`
    - Pure `buildingTagText(node)` returning `{ nameText, locationText, complexityText }`; CSS2D Building_Tag in signage style (ID_Tag colors, Barlow Condensed uppercase name, IBM Plex Mono file:line and complexity) shown for hovered or selected Buildings; `--is-caution` ground Selection_Marker shown only when the selected id is non-null and present in the position map
    - _Requirements: 13.1, 13.2, 13.3, 13.4_

  - [x] 8.16 Write property test for Building_Tag text
    - **Property 19: Building_Tag text contains the function's name, file:line, and complexity**
    - **Validates: Requirements 13.1, 13.2**
    - File: `src/components/city/__tests__/buildingTag.pbt.test.ts`

  - [x] 8.17 Write property test for the Selection_Marker
    - **Property 20: Selection_Marker tracks the selected id exactly**
    - **Validates: Requirements 13.3, 13.4**
    - File: `src/components/city/__tests__/selectionMarker.pbt.test.ts`

  - [x] 8.18 Create `idleDrift.ts`
    - Follows `.kiro/steering/infrashield-design-system.md`
    - Pure `isIdleDriftActive(lastInteractionMs, nowMs, reducedMotion)` (true iff not reduced and at least 10000 ms since last interaction); slow camera drift applied through the existing camera framing and stopped on interaction
    - _Requirements: 13.5, 13.6, 13.7_

  - [x] 8.19 Write property test for idle drift
    - **Property 21: Idle drift is active iff 10 seconds have elapsed since the last interaction and motion is not reduced**
    - **Validates: Requirements 13.5, 13.6, 13.7**
    - File: `src/components/city/__tests__/idleDrift.pbt.test.ts`

  - [x] 8.20 Wire the scene in `CyberCityScene.tsx`, `FaultOverlay.tsx`, `useFaultAnimation.ts`, and `BuildingHighlights.tsx`
    - Follows `.kiro/steering/infrashield-design-system.md`
    - Drive one elapsed clock per active phase (reset on phase change) through the existing `registerTick`, call `phaseState` once per tick, and feed `beacon`, `groundRing`, `strobe`, `patchSweep`, `roadPulses`, and Building lighting from it
    - Derive the Annunciator `lamps` and `litIds` from the same `phaseState(...).litAffectedIds` (one cascade timing source); mount Building_Tag, Selection_Marker, and Idle_Drift; the old Cyber City look in `faultObjects.ts` and `faultTick.ts` is replaced, keeping `onCascadeReveal` and `registerTick` shapes; no new `requestAnimationFrame` loop
    - _Requirements: 9.9, 10.1, 10.4, 10.6, 10.7, 11.2, 12.8, 13.1, 13.3, 13.5, 15.3, 15.11_

  - [x] 8.21 Write property test for Annunciator and Scene sync
    - **Property 18: Annunciator lit set matches the Scene's affected set at every elapsed time**
    - **Validates: Requirements 10.6, 12.8**
    - File: `src/components/city/__tests__/annunciatorSceneSync.pbt.test.ts`

  - [x] 8.22 Update existing scene tests that assert the old look
    - Update `faultAnimation.pbt.test.ts`, `faultAnimationMotion.pbt.test.ts`, `cascadeTickCap.pbt.test.ts`, `faultTarget.pbt.test.ts`, and any instancing, draw-call, or performance tests that assert old colors (cyan healthy, amber affected) or the old overlay structure, to assert the new look; keep behavior and budget assertions intact
    - _Requirements: 14.11, 15.9, 15.12_

  - [x] 8.23 Write unit tests for the Phase_Reducer and scene wiring
    - Phase_Reducer start, midpoint, end, step ordering, Reduced_Motion skip to the end state, rollback reversing patch; wiring tests that fault injection starts beacon, ground ring, and strobe, and that patch starts the sweep, re-light, and beacon off; Reduced_Motion shows the final state with no animation
    - _Requirements: 10.1, 10.2, 10.3, 10.7, 10.8, 11.1, 11.2, 11.3, 11.5, 14.4_

- [x] 9. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 10. Final layout check at 1440x900 and 375x812
  - Follows `.kiro/steering/infrashield-design-system.md`
  - Add `src/__tests__/controlOverlap.test.ts`: render the desktop layout at 1440x900 and the mobile layout at 375x812, collect every interactive control (`button`, `[role="radiogroup"] [role="radio"]`, `select`, `[role="tab"]`), and assert no control is covered by another element and no two controls overlap
  - Fix any overlap found in the restyled CSS (do not remove controls)
  - _Requirements: 7.5, 7.6, 14.9_

- [x] 11. Run `pnpm run lint:length`
  - Follows `.kiro/steering/infrashield-design-system.md`
  - Fix any file over 150 lines (split modules, do not shorten by removing behavior)
  - _Requirements: 15.6_

- [x] 12. Run `pnpm run lint:boundaries`
  - Follows `.kiro/steering/infrashield-design-system.md`
  - Must report zero violations; confirm `packages/morpheus-ast-core/` is unchanged and only `adapter.ts` imports `index`
  - _Requirements: 15.1, 15.2, 15.4, 15.7_

- [x] 13. Run the TypeScript typecheck
  - Follows `.kiro/steering/infrashield-design-system.md`
  - Run `pnpm --filter infrashield-chaos typecheck` (`tsc --noEmit`, `strict: true`); fix all errors and confirm no `any` was introduced
  - _Requirements: 15.5, 15.8_

- [x] 14. Run the full InfraShield_App test suite
  - Follows `.kiro/steering/infrashield-design-system.md`
  - Run `pnpm --filter infrashield-chaos test` (`vitest run`); all tests must pass, including the instancing, draw-call, and performance tests
  - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5, 14.6, 14.7, 14.8, 14.9, 14.10, 14.11, 15.9, 15.12_

- [x] 15. Run the InfraShield_App production build
  - Follows `.kiro/steering/infrashield-design-system.md`
  - Run `pnpm --filter infrashield-chaos build`; confirm it succeeds, fonts are bundled with no CDN request, and bundle size stays within the baseline plus the font files
  - _Requirements: 3.2, 15.10, 15.12_

## Notes

- All tasks are required, including every test task; no task is optional
- Task 1 (verify and finalize the steering file) is first, and every task follows `.kiro/steering/infrashield-design-system.md`
- Each task references specific requirements for traceability
- Property tests validate the 22 correctness properties in design.md. The five Phase_Reducer properties (12 to 16) use separate test files so their tasks can run in parallel
- Existing tests that assert the old styling are updated in tasks 3.8, 4.9, 6.7, and 8.22
- `necro-visual-world` spec files and `packages/morpheus-ast-core/` must remain unchanged

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1"] },
    { "id": 2, "tasks": ["2.2", "2.3", "2.4", "2.6"] },
    { "id": 3, "tasks": ["2.5", "2.7", "3.1", "3.2", "3.3", "4.1", "4.2", "4.3"] },
    { "id": 4, "tasks": ["3.4", "3.5", "3.6", "3.7", "3.8", "4.4", "4.5", "4.6", "4.7"] },
    { "id": 5, "tasks": ["4.8", "4.9"] },
    { "id": 6, "tasks": ["5"] },
    { "id": 7, "tasks": ["6.1", "6.2", "6.3", "6.4", "6.5", "6.6"] },
    { "id": 8, "tasks": ["6.7"] },
    { "id": 9, "tasks": ["7"] },
    { "id": 10, "tasks": ["8.1", "8.7", "8.9", "8.15", "8.18"] },
    { "id": 11, "tasks": ["8.2", "8.3", "8.4", "8.5", "8.6", "8.8", "8.10", "8.11", "8.12", "8.13", "8.14", "8.16", "8.17", "8.19"] },
    { "id": 12, "tasks": ["8.20"] },
    { "id": 13, "tasks": ["8.21", "8.22", "8.23"] },
    { "id": 14, "tasks": ["9"] },
    { "id": 15, "tasks": ["10"] },
    { "id": 16, "tasks": ["11"] },
    { "id": 17, "tasks": ["12"] },
    { "id": 18, "tasks": ["13"] },
    { "id": 19, "tasks": ["14"] },
    { "id": 20, "tasks": ["15"] }
  ]
}
```
