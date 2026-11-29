# Requirements Document

## Introduction

The infrashield-visual-world feature gives the InfraShield app the "Grid Control Room" look. InfraShield becomes the night-shift control room of a city's power-and-traffic grid. The UI is a physical mimic board and instrument panel: industrial, legible from across a room, and calm until an alarm trips. References are electrical grid control centers, railway signal boxes, ISO 3864 safety signage, and DIN 1451 lettering.

The feature adds a design system (tokens, bundled fonts, steel panels, physical controls, instrument readouts), restyles every existing surface (Load dialog, Inspector, tour, WebGL fallback, mobile sheet, chrome icon buttons), and replaces the Three.js scene look with a night city whose fault, cascade, patch, and rollback sequences are driven by a pure animation phase reducer.

The new look replaces the old look fully, with no feature flag and no legacy theme. The existing `.kiro/steering/chaos-engineering-sre.md` look statements are superseded by the new Steering_File. Tests that assert the old styling are updated to assert the new styling. Fault, patch, rollback, bugfix, and load logic is untouched. All work is confined to `apps/infrashield-chaos/` and `.kiro/steering/`, plus the new spec directory. The world is entirely different from `necro-visual-world` (that spec is a structural reference only and stays unchanged).

Implementation order is fixed: (1) Steering_File; (2) tokens, fonts, panels, controls, readouts; (3) restyle of Load dialog, Inspector, tour, WebGL fallback, mobile sheet, chrome buttons; (4) Three.js scene including the Phase_Reducer; (5) final layout check plus `lint:length`, `lint:boundaries`, typecheck, tests, and build.

## Glossary

- **InfraShield_App**: The application in `apps/infrashield-chaos/`.
- **Core_Engine**: The package `packages/morpheus-ast-core/`.
- **Steering_File**: The file `.kiro/steering/infrashield-design-system.md`.
- **Design_Tokens**: The single TypeScript module `apps/infrashield-chaos/src/design/tokens.ts` that defines every color, type size, spacing value, and radius, and that exports the matching CSS custom properties.
- **Palette**: night #0b0d0c (background), board #15181a (panel steel), rail #2b3133 (borders and rules), label #e9e4d4 (warm off-white text), muted #9a9a8c, sodium #ffa83a (city lights, neutral activity), safe #2fbf71 (ISO safe green: healthy and patched), caution #ffd21f (ISO safety yellow: affected and cascade), danger #e5242b (ISO safety red: faulted and HIGH), info #3b82c4 (ISO blue: informational and cycles), phosphor #9cff8a (instrument readout digits only).
- **Panel**: A flat steel plate that holds content in the InfraShield_App.
- **ID_Tag**: The engraved label strip at the top of a Panel, rendered yellow on black, for example `PNL-02 // FAULT CONSOLE`.
- **Fault_Console**: The Panel at the left of the layout holding the fault controls (PNL-02).
- **Instrument_Rack**: The group at the right of the layout holding the Gauge, Annunciator, Counters, Alarm_Log, Patch card, and Bugfix actions.
- **Fault_Selector**: The 4-position rotary or segmented control that selects the fault type.
- **Guarded_Switch**: The red Inject Fault control with a hinged safety cover.
- **Guard_State**: One of closed, armed, or fired.
- **Push_Button**: An illuminated button; Apply Patch is green and Rollback is yellow.
- **LED**: A status lamp that is off, steady, or blinking.
- **Gauge**: The analog needle gauge showing BLAST RADIUS from 0 to 100.
- **Segment_Readout**: The 7-segment-style numeric display in the phosphor color beneath the Gauge.
- **Annunciator**: The grid of labeled lamps showing the target and the affected functions.
- **Lamp**: One labeled cell of the Annunciator.
- **Counters**: Small labeled topology statistics.
- **Alarm_Log**: The printed list of security findings, one monospace line per finding.
- **Load_Dialog**: The existing dialog for loading a repository by paste, upload, or GitHub.
- **Inspector**: The existing `InspectorPanel` and `InspectorDock` showing details of the selected function.
- **Tour**: The existing onboarding overlay (`TourOverlay`) and its chrome.
- **WebGL_Fallback**: The existing non-WebGL view (`FallbackView`).
- **Mobile_Sheet**: The existing `BottomSheet` layout for small screens.
- **Chrome_Buttons**: The persistent icon buttons (replay tour, hub link, world switch, mute toggle).
- **Scene**: The 3D city rendered with Three.js.
- **Building**: The instanced 3D representation of one function; its height encodes complexity.
- **Road**: The instanced representation of one call edge.
- **Reveal_Order**: The existing order in which the cascade reveals affected Buildings.
- **Animation_Phase**: One of idle, fault, patch, or rollback.
- **Phase_Reducer**: The pure function that computes Scene animation state from Animation_Phase, elapsed time, and Reduced_Motion.
- **Selection_Marker**: The --caution ground marker under the selected Building.
- **Building_Tag**: The CSS2D label in signage style showing function name, file:line, and complexity.
- **Idle_Drift**: The slow automatic camera movement after inactivity.
- **Reduced_Motion**: The user setting `prefers-reduced-motion: reduce`.
- **Large_Text**: Text of 22px or larger.

## Requirements

### Requirement 1: Steering File First

**User Story:** As a maintainer, I want the design system documented in a steering file created before any other work, so that every later UI task follows one visual language.

#### Acceptance Criteria

1. THE implementation SHALL create the Steering_File as the first task of this feature.
2. THE Steering_File SHALL declare front matter with `inclusion: fileMatch` and `fileMatchPattern: 'apps/infrashield-chaos/**'`.
3. THE Steering_File SHALL document the Grid Control Room concept, the Palette with each token name and hex value, the type families and scale, the Panel rules, the control rules, the readout rules, the layout, the Scene rules, and the Reduced_Motion rule.
4. THE Steering_File SHALL contain an "Anti-slop rules" section that forbids neon-cyan cyberpunk, purple gradients, Inter, Roboto, Arial and system-ui fonts, rounded soft-shadow cards, glassmorphism blur panels, and generic dashboard card grids.
5. THE Steering_File SHALL state that the Steering_File supersedes the look statements in `.kiro/steering/chaos-engineering-sre.md`.
6. THE implementation SHALL add a superseded-notice to `.kiro/steering/chaos-engineering-sre.md` that points to the Steering_File.
7. WHEN a later task changes UI code, THE implementation SHALL follow the Steering_File.

### Requirement 2: Design Tokens

**User Story:** As a developer, I want one source of design tokens, so that colors and sizes stay consistent.

#### Acceptance Criteria

1. THE Design_Tokens SHALL define the eleven Palette colors with the hex values listed in the Glossary.
2. THE Design_Tokens SHALL define the type scale as 11, 12, 14, 16, 22, 32, and 56 pixels.
3. THE Design_Tokens SHALL define a border radius of 0 for Panels and a maximum border radius of 2px for any other element.
4. THE Design_Tokens SHALL export CSS custom properties generated from the same definitions used by TypeScript code.
5. WHEN a component or Three.js module needs a color, size, or spacing value, THE component or module SHALL read the value from the Design_Tokens.
6. WHEN the InfraShield_App starts, THE InfraShield_App SHALL apply the custom properties to the document root.

### Requirement 3: Typography

**User Story:** As a user, I want DIN-style industrial lettering, so that labels and readouts read clearly from across a room.

#### Acceptance Criteria

1. THE InfraShield_App SHALL bundle the fonts Barlow Condensed (weights 600 and 700), IBM Plex Mono, and IBM Plex Sans through @fontsource packages.
2. THE InfraShield_App SHALL load fonts from the application bundle without any CDN request.
3. THE InfraShield_App SHALL render labels and headings in Barlow Condensed, weight 600 or 700, uppercase.
4. THE InfraShield_App SHALL render numbers, IDs, code, and readouts in IBM Plex Mono with tabular figures.
5. THE InfraShield_App SHALL render prose in IBM Plex Sans.
6. THE InfraShield_App SHALL declare only the generic families `monospace`, `sans-serif`, and `serif` as fallbacks.
7. THE InfraShield_App SHALL contain no reference to Inter, Roboto, Arial, or system-ui.

### Requirement 4: Panels

**User Story:** As a user, I want panels that look like steel instrument plates, so that the interface feels like a physical control board.

#### Acceptance Criteria

1. THE Panel SHALL render a flat board-colored surface with a 1px rail-colored border and square corners.
2. THE Panel SHALL render a screw head in each of its four corners using CSS only.
3. THE Panel SHALL render an ID_Tag at its top in the format `PNL-NN // NAME`.
4. THE Fault_Console SHALL render a thin hazard-stripe trim.
5. THE InfraShield_App SHALL render no hazard-stripe trim on any other Panel.
6. THE Panel SHALL render no blur, no `backdrop-filter`, and no drop-shadow elevation.
7. THE InfraShield_App SHALL render glow halos only on LEDs.

### Requirement 5: Fault Controls

**User Story:** As an SRE, I want physical-feeling controls with a guarded fault switch, so that injecting a fault is deliberate and unmistakable.

#### Acceptance Criteria

1. THE Fault_Selector SHALL offer four positions, one per existing fault type.
2. WHEN a user presses the left or up arrow key on a focused Fault_Selector, THE Fault_Selector SHALL select the previous position.
3. WHEN a user presses the right or down arrow key on a focused Fault_Selector, THE Fault_Selector SHALL select the next position.
4. WHEN a user presses Home or End on a focused Fault_Selector, THE Fault_Selector SHALL select the first or last position respectively.
5. WHILE the Guard_State is closed, THE Guarded_Switch SHALL render the safety cover down.
6. WHEN a user clicks the Guarded_Switch or presses Enter on it while the Guard_State is closed, THE Guarded_Switch SHALL set the Guard_State to armed and render the safety cover up.
7. WHEN a user clicks the Guarded_Switch or presses Enter on it while the Guard_State is armed, THE Guarded_Switch SHALL set the Guard_State to fired and invoke the existing fault injection action once.
8. WHEN a user presses Esc while the Guard_State is armed, THE Guarded_Switch SHALL set the Guard_State to closed without invoking the fault injection action.
9. WHEN the existing fault injection completes, THE Guarded_Switch SHALL return the Guard_State to closed.
10. THE Push_Button for Apply Patch SHALL render in the safe color and THE Push_Button for Rollback SHALL render in the caution color.
11. THE InfraShield_App SHALL render each LED as off, steady, or blinking according to the state it reports.
12. THE Fault_Selector, Guarded_Switch, and Push_Button SHALL provide a hit target of at least 44px by 44px.
13. WHEN a Control receives keyboard focus, THE Control SHALL render a visible focus ring in the caution color.
14. WHILE Reduced_Motion is active, THE InfraShield_App SHALL render blinking LEDs as steady and the safety cover without a hinge animation.

### Requirement 6: Instrument Readouts

**User Story:** As an SRE, I want instrument-style readouts, so that I can read blast radius and cascade state at a glance.

#### Acceptance Criteria

1. THE Gauge SHALL render an analog needle for BLAST RADIUS.
2. THE Gauge SHALL clamp the displayed value to the range 0 to 100 inclusive.
3. THE Gauge SHALL map the clamped value linearly to a needle angle from the minimum angle at 0 to the maximum angle at 100.
4. IF the Gauge receives a value that is not a finite number, THEN THE Gauge SHALL display 0.
5. THE Segment_Readout SHALL render the Gauge value beneath the Gauge in the phosphor color at 56px in IBM Plex Mono.
6. THE Annunciator SHALL render one labeled Lamp per function in the target and affected set.
7. THE Annunciator SHALL light the target Lamp in the danger color and each affected Lamp in the caution color.
8. WHEN the cascade is revealed, THE Annunciator SHALL light the Lamps in the Reveal_Order.
9. THE Counters SHALL render the existing topology statistics as small labeled values in IBM Plex Mono.
10. THE Alarm_Log SHALL render each security finding as one monospace line containing time, severity tag, function name, and file:line.
11. THE Alarm_Log SHALL render each severity tag in the label color on the board color with a border in the danger color for HIGH and the caution color for other severities.
12. WHILE the Alarm_Log has no findings, THE Alarm_Log SHALL display an empty-state line.

### Requirement 7: Layout

**User Story:** As an SRE, I want a stable console layout, so that controls and instruments are always reachable.

#### Acceptance Criteria

1. THE InfraShield_App SHALL place the Fault_Console at the left of the layout.
2. THE InfraShield_App SHALL place the Instrument_Rack at the right of the layout, containing the Gauge, Annunciator, Counters, Alarm_Log, Patch card, and Bugfix actions.
3. WHILE the viewport is a mobile layout, THE InfraShield_App SHALL present the Instrument_Rack content in the Mobile_Sheet.
4. THE InfraShield_App SHALL arrange instruments by function and SHALL NOT arrange them as equal-size card tiles.
5. WHILE the viewport is 1440x900, THE InfraShield_App SHALL leave every interactive control uncovered by any other element.
6. WHILE the viewport is 375x812, THE InfraShield_App SHALL leave every interactive control uncovered by any other element.

### Requirement 8: Surface Restyle

**User Story:** As a user, I want every existing surface to share the control-room language, so that the app feels like one product.

#### Acceptance Criteria

1. THE Load_Dialog SHALL render as a Panel with an ID_Tag and Controls from this feature.
2. THE Inspector SHALL render as a Panel with an ID_Tag, Alarm_Log style findings, and Controls from this feature.
3. THE Tour SHALL render its cards as Panels with an ID_Tag and its buttons as Push_Buttons.
4. THE WebGL_Fallback SHALL render as a Panel with an ID_Tag and Counters.
5. THE Mobile_Sheet SHALL render as a Panel with an ID_Tag and a drag handle in the rail color.
6. THE Chrome_Buttons SHALL render as square icon buttons with a rail border, a 44px by 44px hit target, and the caution focus ring.
7. THE restyle SHALL leave the behavior, props, and accessible names of the restyled surfaces unchanged.

### Requirement 9: Night City Scene

**User Story:** As an SRE, I want the city to look like a real city at night, so that faults stand out against a calm baseline.

#### Acceptance Criteria

1. THE Scene SHALL render each Building as a dark concrete block with a thin roof outline, with its height equal to the existing complexity-based height.
2. THE Scene SHALL render sparse warm sodium window lights on each Building using an emissive grid shader.
3. WHEN the same function is rendered twice, THE Scene SHALL light the same window cells (deterministic per Building).
4. THE Scene SHALL render the ground as dark asphalt with faint road markings.
5. THE Scene SHALL render each Road with a faint sodium glow.
6. THE Scene SHALL render small light pulses moving along each Road in the call direction using instanced geometry.
7. THE Scene SHALL cap the number of light pulses at a fixed maximum defined in one constant.
8. THE Scene SHALL render Buildings and Roads with instancing, with no per-function draw calls added.
9. THE Scene SHALL read every color from the Design_Tokens.

### Requirement 10: Fault and Cascade Animation

**User Story:** As an SRE, I want the fault to read as an alarm that spreads, so that I understand cause and effect in seconds.

#### Acceptance Criteria

1. WHEN a fault is injected, THE Scene SHALL cut the lights of the target Building.
2. WHEN a fault is injected, THE Scene SHALL show a red rotating beacon on the roof of the target Building.
3. WHEN a fault is injected, THE Scene SHALL pulse a red ground ring under the target Building once.
4. WHEN a fault is injected, THE Scene SHALL spread the cascade Building by Building in the Reveal_Order, flickering each affected Building's lights and then setting them to the caution color.
5. WHEN a Building becomes affected, THE Scene SHALL set the Roads connected to the affected set to the caution color.
6. WHEN a Building becomes affected, THE Annunciator SHALL light its Lamp in the same step.
7. WHEN a fault is injected, THE InfraShield_App SHALL play one red strobe pulse at the screen edge.
8. WHILE Reduced_Motion is active, THE Scene SHALL show the final fault state at elapsed time 0 with no flicker, rotation, pulse, or strobe animation.

### Requirement 11: Patch and Rollback Animation

**User Story:** As an SRE, I want patching to visibly restore the grid, so that I see the fix take effect.

#### Acceptance Criteria

1. WHEN a patch is applied, THE Scene SHALL play a green sweep over the target Building.
2. WHEN a patch is applied, THE Scene SHALL re-light the affected Buildings in warm sodium one at a time in the Reveal_Order.
3. WHEN a patch is applied, THE Scene SHALL turn the beacon off.
4. WHEN a rollback is performed, THE Scene SHALL play the patch animation in reverse.
5. WHILE Reduced_Motion is active, THE Scene SHALL show the final state of the patch or rollback at elapsed time 0.

### Requirement 12: Phase Reducer

**User Story:** As a developer, I want a pure animation reducer, so that sequences are testable without WebGL.

#### Acceptance Criteria

1. THE Phase_Reducer SHALL compute Scene animation state as a pure function of Animation_Phase, elapsed time, the ordered list of affected function identifiers, and Reduced_Motion.
2. THE Phase_Reducer SHALL return the same output for the same input.
3. THE Phase_Reducer SHALL order the target step before every affected step, and the affected steps in the Reveal_Order.
4. WHEN elapsed time is 0 and Reduced_Motion is not active, THE Phase_Reducer SHALL return the start state of the given Animation_Phase.
5. WHEN elapsed time is at or beyond the phase duration, THE Phase_Reducer SHALL return the final state of the given Animation_Phase.
6. WHILE Reduced_Motion is active, THE Phase_Reducer SHALL return the final state at elapsed time 0.
7. THE Phase_Reducer for the rollback phase SHALL return, at elapsed time t, the state that the patch phase returns at the duration minus t.
8. THE Phase_Reducer SHALL expose, for every elapsed time, the set of Lamps to light, and that set SHALL list the Lamps in the same order as the Scene lights the Buildings.

### Requirement 13: Hover, Selection, and Camera

**User Story:** As a user, I want clear hover and selection feedback and a living camera, so that I can inspect functions and the city feels alive.

#### Acceptance Criteria

1. WHEN a Building is hovered or selected, THE Scene SHALL show a Building_Tag with the function name, file:line, and complexity.
2. THE Building_Tag SHALL render in the signage style: ID_Tag colors, Barlow Condensed uppercase for the name, and IBM Plex Mono for file:line and complexity.
3. WHILE a Building is selected, THE Scene SHALL render the Selection_Marker under that Building.
4. WHEN the selection is cleared, THE Scene SHALL remove the Selection_Marker.
5. WHEN the user has not interacted with the Scene for 10 seconds, THE Scene SHALL start the Idle_Drift.
6. WHEN the user interacts with the Scene, THE Scene SHALL stop the Idle_Drift.
7. WHILE Reduced_Motion is active, THE Scene SHALL render no Idle_Drift.

### Requirement 14: Tests

**User Story:** As a maintainer, I want automated tests for the visual rules, so that regressions are caught.

#### Acceptance Criteria

1. THE InfraShield_App test suite SHALL include a test that fails when a color, type size, or spacing value is defined in more than one source.
2. THE InfraShield_App test suite SHALL include a test that fails when any file under `apps/infrashield-chaos/src/` outside the Design_Tokens module contains a literal hex color.
3. THE InfraShield_App test suite SHALL include a contrast test that verifies every text and background pair used by the InfraShield_App meets WCAG AA at 4.5:1, and that danger and info text appears only as Large_Text at 3:1 or higher.
4. THE InfraShield_App test suite SHALL include Phase_Reducer tests covering start, midpoint, end, step ordering, Reduced_Motion skipping to the end state, and rollback reversing the patch phase.
5. THE InfraShield_App test suite SHALL include Guarded_Switch state machine tests covering closed to armed to fired, Esc cancelling from armed, and keyboard activation with Enter.
6. THE InfraShield_App test suite SHALL include Fault_Selector tests covering arrow keys, Home, End, and wrap-free bounds.
7. THE InfraShield_App test suite SHALL include Gauge tests covering clamping to 0 to 100, non-finite input, and the needle angle at 0, 50, and 100.
8. THE InfraShield_App test suite SHALL include an Annunciator test that verifies the Lamp order equals the Reveal_Order.
9. THE InfraShield_App test suite SHALL include a layout test that verifies no interactive control is covered by another element at 1440x900 and at 375x812.
10. THE InfraShield_App test suite SHALL include a test that verifies the font bundle references no CDN URL and no Inter, Roboto, Arial, or system-ui family.
11. THE InfraShield_App test suite SHALL update every existing test that asserts the old styling to assert the new styling.

### Requirement 15: Constraints

**User Story:** As a maintainer, I want this feature to stay inside its boundaries, so that the core engine and logic remain stable.

#### Acceptance Criteria

1. THE implementation SHALL modify files only under `apps/infrashield-chaos/` and `.kiro/steering/`, plus the new spec directory.
2. THE implementation SHALL leave the Core_Engine unchanged.
3. THE implementation SHALL leave the fault, patch, rollback, bugfix, and load logic of the InfraShield_App unchanged.
4. THE implementation SHALL import only `contracts` and `./adapter` from the app UI code, and SHALL import `index` only from `apps/infrashield-chaos/src/adapter.ts`.
5. THE implementation SHALL contain no use of the TypeScript type `any`, and every `tsconfig.json` SHALL keep `strict: true`.
6. THE implementation SHALL pass `pnpm run lint:length`.
7. THE implementation SHALL pass `pnpm run lint:boundaries` with zero violations.
8. THE implementation SHALL pass the TypeScript typecheck.
9. THE implementation SHALL pass the full test suite of the InfraShield_App, including the instancing, draw-call, and performance tests.
10. THE implementation SHALL pass the production build of the InfraShield_App.
11. WHILE Reduced_Motion is active, THE InfraShield_App SHALL disable every animation introduced by this feature.
12. THE implementation SHALL keep the frame rate and bundle size within the budgets recorded in the existing InfraShield specs.
