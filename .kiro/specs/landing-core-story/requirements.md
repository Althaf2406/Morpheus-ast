# Requirements Document

## Introduction

This feature reworks the landing page in `site/` from "Two worlds" into "Three bodies, one skeleton". The hero tells one story: a single bug is found, measured, fixed and undone by the shared engine, and three bodies (the gothic game, the cloud-resilience tool and the CLI) show the same result. Below the hero, a full-bleed video section presents the two applications joined by a vertical spine line, followed by a CLI band that types a scan command.

The try-your-code section, anatomy diagram, scan output, Kiro ledger and footer are kept. The steering file `.kiro/steering/site-design-system.md` is updated to match. Scope is limited to `site/`, `.kiro/steering/site-design-system.md` and `scripts/check-boundaries.mjs` if the boundary allowance needs it. No file under `packages/morpheus-ast-core/`, `apps/infrashield-chaos/` or `apps/necro-compiler-game/` is changed.

## Glossary

- **Landing_Page**: The single-page site built from `site/index.html` and `site/src/`.
- **Hero**: The top section of the Landing_Page titled "One bug, three bodies".
- **Specimen_Diagram**: The animated diagram inside the Hero with the Code_Panel, Engine_Node, Body_Chips and Outcome_Strip.
- **Code_Panel**: The part of the Specimen_Diagram showing the sample source that contains the bug.
- **Engine_Node**: The part of the Specimen_Diagram showing the four stages Parse, Analyze, Mutate and Verify in order.
- **Body_Chip**: One of three links in the Specimen_Diagram, one per body (Necro Compiler, InfraShield 3D, morpheus CLI), each showing an exact result string.
- **Outcome_Strip**: The part of the Specimen_Diagram showing the try/catch diff and the Rollback_Badge.
- **Rollback_Badge**: The badge with the text "rollback verified · SHA-256 identical".
- **Specimen_Data**: The typed module in `site/src/` that holds every string shown in the Specimen_Diagram.
- **Sample_Repo**: The sample repository exported by the core's public entry (`packages/morpheus-ast-core/src/sample-repo`).
- **Core_Entry**: The public entry `packages/morpheus-ast-core/src/index`, which exports `createEngine()`.
- **Sequence_Reducer**: The pure function that maps the current Specimen_Diagram step and an event to the next step.
- **Bodies_Section**: The section titled "Three bodies, one skeleton" that contains the Body_Videos and carries `id="demo"`.
- **Body_Video**: A full-bleed looping video for one application, with a poster image.
- **Spine_Line**: The vertical line with node dots that runs through the Bodies_Section.
- **Pause_Control**: The small square button on each Body_Video that pauses and resumes playback.
- **Caption_CTA**: The call-to-action link overlaid at the bottom left of a Body_Video.
- **CLI_Band**: The band below the Body_Videos that types the scan command and shows three result lines.
- **Steering_File**: `.kiro/steering/site-design-system.md`.
- **Design_Tokens**: The CSS custom properties in the `:root` block of `site/src/site.css`.
- **Reduced_Motion**: The user preference expressed by the CSS media query `prefers-reduced-motion: reduce`.
- **Quality_Gates**: The commands `pnpm run lint:length`, `pnpm run lint:boundaries`, `pnpm run typecheck`, `pnpm run test` and `pnpm run build:site`.
- **Boundary_Checker**: The script `scripts/check-boundaries.mjs` run by `pnpm run lint:boundaries`.

## Requirements

### Requirement 1: Hero copy and calls to action

**User Story:** As a visitor, I want the hero to state the story in one line, so that I understand what the engine does before I scroll.

#### Acceptance Criteria

1. THE Hero SHALL render exactly one `<h1>` with the text "One bug, three bodies".
2. THE Hero SHALL render the headline "Find it. Measure it. Fix it. Undo it." directly below the `<h1>`.
3. THE Hero SHALL render one sub-headline sentence below the headline.
4. THE Hero SHALL left-align the `<h1>`, the headline and the sub-headline.
5. THE Hero SHALL render a primary call to action with the text "Try it on your own code" that links to the try-your-code section.
6. THE Hero SHALL render a secondary call to action with the text "Watch the demo" whose `href` is `#demo`.
7. THE Bodies_Section SHALL carry `id="demo"`.
8. THE Hero SHALL render no content that duplicates the Body_Videos or the Caption_CTAs.

### Requirement 2: Specimen diagram content

**User Story:** As a visitor, I want a diagram of one bug moving through the engine, so that I see the same result in three bodies.

#### Acceptance Criteria

1. THE Specimen_Diagram SHALL render the Code_Panel, the Engine_Node, three Body_Chips and the Outcome_Strip.
2. THE Engine_Node SHALL list the stages Parse, Analyze, Mutate and Verify in that order.
3. THE Specimen_Diagram SHALL render each Body_Chip with the exact string held for it in the Specimen_Data.
4. THE Outcome_Strip SHALL render a try/catch diff and the Rollback_Badge with the text "rollback verified · SHA-256 identical".
5. THE Specimen_Diagram SHALL read every displayed string from the Specimen_Data.
6. THE Specimen_Diagram SHALL expose a text alternative that describes the sequence from bug to verified rollback.

### Requirement 3: Specimen diagram animation

**User Story:** As a visitor, I want the diagram to play through once, so that I can follow the story without a loop distracting me.

#### Acceptance Criteria

1. WHEN the Hero mounts, THE Specimen_Diagram SHALL play its sequence once from the first step to the final step within 4 seconds, with a tolerance of 0.5 seconds.
2. WHEN the sequence reaches the final step, THE Specimen_Diagram SHALL remain in the final state without repeating.
3. WHILE Reduced_Motion is active, THE Specimen_Diagram SHALL render the final state on first paint with no step animation.
4. THE Sequence_Reducer SHALL return the same next step for the same step and event input.
5. WHEN the Sequence_Reducer receives an advance event at the final step, THE Sequence_Reducer SHALL return the final step.
6. THE Specimen_Diagram SHALL animate only `transform` and `opacity`, each transition lasting at most 400ms.
7. THE Specimen_Diagram SHALL reserve its full size from first paint so that the step changes cause no layout shift.

### Requirement 4: Specimen data matches the core

**User Story:** As a maintainer, I want the hero strings checked against the real engine, so that the page never claims a result the engine does not produce.

#### Acceptance Criteria

1. THE Landing_Page test suite SHALL include a test at `site/**/*.test.ts` that calls `createEngine()` imported from the Core_Entry and analyzes the Sample_Repo.
2. WHEN that test runs, THE test SHALL assert that each Body_Chip string and each Outcome_Strip string in the Specimen_Data matches the value derived from the engine result.
3. WHEN that test runs, THE test SHALL assert that the Specimen_Data contains the string "HIGH · uncaught exception" and that the engine result for the Sample_Repo reports a HIGH severity finding of the uncaught exception kind.
4. IF a Specimen_Data string differs from the value derived from the engine result, THEN THE test SHALL fail and name the differing string.
5. THE Boundary_Checker SHALL exit with code 0 while the test in criterion 1 imports the Core_Entry.
6. WHERE the Boundary_Checker needs an allowance for site test files, THE allowance SHALL be added only to `scripts/check-boundaries.mjs`, SHALL permit imports of the Core_Entry and `src/contracts` only, and SHALL apply only to files matching `site/**/*.test.ts`.
7. THE Landing_Page source files that are not test files SHALL import nothing from `packages/morpheus-ast-core/`.
8. THE change set SHALL contain no edit under `packages/morpheus-ast-core/`.

### Requirement 5: Specimen navigation

**User Story:** As a visitor, I want each body chip to take me to that body, so that I can go from the diagram to the real thing.

#### Acceptance Criteria

1. THE Specimen_Diagram SHALL render each Body_Chip as an `<a>` element with a non-empty `href`.
2. WHEN a visitor activates the Necro Compiler Body_Chip, THE Landing_Page SHALL navigate to the Necro Compiler application URL used by its Caption_CTA.
3. WHEN a visitor activates the InfraShield 3D Body_Chip, THE Landing_Page SHALL navigate to the InfraShield 3D application URL used by its Caption_CTA.
4. WHEN a visitor activates the morpheus CLI Body_Chip, THE Landing_Page SHALL move to the CLI_Band.
5. THE Landing_Page SHALL show the focus ring in the `--focus` token on every Body_Chip that has keyboard focus.

### Requirement 6: Full-bleed body videos

**User Story:** As a visitor, I want to see both applications running edge to edge, so that I feel each world before I open it.

#### Acceptance Criteria

1. THE Bodies_Section SHALL be titled "Three bodies, one skeleton" in a left-aligned `<h2>`.
2. THE Bodies_Section SHALL render the Body_Videos edge to edge across the viewport width.
3. THE Body_Video SHALL set the attributes `autoplay`, `muted`, `loop` and `playsinline`.
4. THE Body_Video SHALL reference a poster image in `webp` format under `site/public/previews/`.
5. THE Body_Video SHALL reserve a fixed aspect ratio from first paint so that loading causes no layout shift.
6. WHILE a Body_Video is below the first viewport, THE Body_Video SHALL defer loading its video sources until it approaches the viewport.
7. WHEN a Body_Video leaves the viewport, THE Body_Video SHALL pause playback, using an IntersectionObserver.
8. WHEN a Body_Video re-enters the viewport and the Pause_Control state is not paused, THE Body_Video SHALL resume playback.
9. WHILE Reduced_Motion is active, THE Body_Video SHALL show the poster image only and SHALL NOT start playback.
10. IF a Body_Video file fails to load, THEN THE Body_Video SHALL keep the poster image visible.

### Requirement 7: Pause control

**User Story:** As a visitor, I want to pause each looping video, so that motion does not distract me while I read.

#### Acceptance Criteria

1. THE Body_Video SHALL render one Pause_Control as a `<button>` that is square and no larger than 44px on each side.
2. THE Pause_Control SHALL have an accessible name that states the action and the video, for example "Pause Necro Compiler video".
3. WHEN a visitor activates the Pause_Control while the video plays, THE Body_Video SHALL pause and THE Pause_Control SHALL change its accessible name to the resume action.
4. WHEN a visitor activates the Pause_Control while the video is paused, THE Body_Video SHALL resume playback.
5. THE Pause_Control SHALL show the focus ring in the `--focus` token when focused by keyboard.
6. WHILE Reduced_Motion is active, THE Landing_Page SHALL hide the Pause_Control.
7. THE Pause_Control SHALL be reachable and operable by keyboard alone.

### Requirement 8: Spine line and hover expansion

**User Story:** As a visitor, I want the two videos joined by a spine, so that they read as parts of one skeleton.

#### Acceptance Criteria

1. THE Bodies_Section SHALL render the Spine_Line as a vertical line with node dots between the Body_Videos.
2. THE Spine_Line SHALL be hidden from assistive technology.
3. WHEN a Body_Video receives pointer hover or keyboard focus, THE Bodies_Section SHALL change that video's `flex-grow` from 1 to 1.35 and keep the other video at 1.
4. THE Bodies_Section SHALL complete the `flex-grow` transition within 400ms.
5. WHILE Reduced_Motion is active, THE Bodies_Section SHALL apply the `flex-grow` change with no transition.
6. THE Bodies_Section SHALL render no horizontal hairline rules between sections.

### Requirement 9: Captions and world-styled calls to action

**User Story:** As a visitor, I want a clear way into each application, so that I can open the one that interests me.

#### Acceptance Criteria

1. THE Body_Video SHALL overlay its caption at the bottom left.
2. THE Necro Compiler caption SHALL contain a Caption_CTA with the text "Enter the crypt →" styled as an ember iron plaque using the `--ember` token.
3. THE InfraShield 3D caption SHALL contain a Caption_CTA with the text "Open the control room →" styled as a yellow-on-black ID tag using the `--tag-yellow` and `--tag-black` tokens.
4. THE Bodies_Section SHALL render the Caption_CTAs without pill shapes, meaning no `border-radius` of 999px or a fully rounded value.
5. THE Caption_CTA text SHALL meet a contrast ratio of at least 4.5:1 against its background.
6. THE Caption_CTA SHALL link to the application URL already used by the existing World_Card links.

### Requirement 10: CLI band

**User Story:** As a visitor, I want to see the CLI run, so that I know the third body is a real command.

#### Acceptance Criteria

1. THE CLI_Band SHALL render the command `pnpm morpheus scan owner/repo` typed out character by character.
2. WHEN the CLI_Band enters the viewport, THE CLI_Band SHALL start typing the command once.
3. WHEN the command is fully typed, THE CLI_Band SHALL render three result lines labelled "Body 3 · morpheus CLI".
4. WHILE Reduced_Motion is active, THE CLI_Band SHALL render the full command and the three result lines with no typing.
5. THE CLI_Band SHALL expose the full command text to assistive technology from first render.
6. THE CLI_Band SHALL reserve the height of the full command and three result lines from first paint.
7. THE CLI_Band SHALL render the three result lines from the same Specimen_Data source as the CLI Body_Chip.

### Requirement 11: Page structure and copy replacement

**User Story:** As a maintainer, I want the old framing removed and the useful sections kept, so that the page tells one consistent story.

#### Acceptance Criteria

1. THE Landing_Page SHALL contain no occurrence of the phrase "Two worlds" in `site/` source, markup or metadata.
2. THE Landing_Page SHALL keep the try-your-code section, the anatomy section, the scan output section, the Kiro ledger and the footer.
3. THE Landing_Page SHALL left-align every section heading.
4. THE Landing_Page SHALL render exactly one `<h1>` and no skipped heading levels.
5. THE Landing_Page SHALL keep the existing behavior and assertions of `site/src/repoLink.ts` and its tests.
6. THE Landing_Page SHALL keep every count shown in the ledger equal to the value verified by `site/src/ledgerCounts.test.ts`.

### Requirement 12: Accessibility and layout stability

**User Story:** As a visitor using assistive technology or a small screen, I want the page to be usable, so that no part of the story is out of reach.

#### Acceptance Criteria

1. THE Landing_Page SHALL pass an axe-core test with zero violations for the page in its default state and in its Reduced_Motion state.
2. THE Landing_Page SHALL meet a contrast ratio of at least 4.5:1 for body text and at least 3:1 for large text and component boundaries.
3. THE Landing_Page SHALL show the focus ring in the `--focus` token on every interactive element.
4. THE Landing_Page SHALL cause no horizontal scrolling at a viewport width of 320px.
5. THE Landing_Page SHALL provide a labeled, focusable scroll region for any code block wider than its container.
6. THE Landing_Page SHALL cause no layout shift from the Specimen_Diagram, the Body_Videos or the CLI_Band after first paint.

### Requirement 13: Design token and typography compliance

**User Story:** As a maintainer, I want the new components to follow the design system, so that the page stays consistent and checkable.

#### Acceptance Criteria

1. THE Landing_Page SHALL read every color, spacing value and motion duration through `var(--token)` outside the `:root` block of `site/src/site.css`.
2. THE Landing_Page SHALL contain no hex, `rgb()` or `rgba()` literal under `site/src/` outside the `:root` block of `site/src/site.css`.
3. THE Landing_Page SHALL use only the font sizes 12, 14, 16, 18, 24, 32 and 56 px.
4. THE Landing_Page SHALL use only font families listed in the font allowlist of the Steering_File.
5. THE Landing_Page SHALL use no UI transition or animation longer than 400ms.
6. THE Landing_Page SHALL use no gradient backgrounds, no `backdrop-filter` and no emoji used as icons.
7. THE Landing_Page SHALL define one `@media (prefers-reduced-motion: reduce)` block in `site/src/site.css` that covers every new animation and transition.

### Requirement 14: Test coverage for the new behavior

**User Story:** As a maintainer, I want tests for each new behavior, so that regressions fail the build.

#### Acceptance Criteria

1. THE Landing_Page test suite SHALL include a property-based test for the Sequence_Reducer that checks determinism and that the final step is absorbing.
2. THE Landing_Page test suite SHALL include a test that, under Reduced_Motion, no Body_Video starts playback, the poster remains and the Pause_Control is hidden.
3. THE Landing_Page test suite SHALL include a test that, without Reduced_Motion, each Body_Video has `autoplay`, `muted`, `loop`, `playsinline` and a `webp` poster.
4. THE Landing_Page test suite SHALL include a test of the Pause_Control accessible name and toggle behavior.
5. THE Landing_Page test suite SHALL include a test that every Body_Chip and Caption_CTA has the expected `href`, that "Watch the demo" has `href="#demo"` and that `id="demo"` is on the Bodies_Section.
6. THE Landing_Page test suite SHALL include a test that no source under `site/` contains the phrase "Two worlds".
7. THE Landing_Page test suite SHALL keep the existing axe test and extend it to the new sections.

### Requirement 15: Steering file update

**User Story:** As a maintainer, I want the steering file to describe the new design, so that future edits follow it.

#### Acceptance Criteria

1. THE Steering_File SHALL rename its title and references from "Two Worlds" to "Three Bodies".
2. THE Steering_File SHALL describe the new Hero with the Specimen_Diagram, replacing the split-hero and hairline description.
3. THE Steering_File SHALL describe the full-bleed Body_Videos with the Spine_Line, the CLI_Band and the Pause_Control.
4. THE Steering_File SHALL remove the hairline rules and the hero hairline motion description.
5. THE Steering_File SHALL keep the type scale 12, 14, 16, 18, 24, 32 and 56, the token-only color rule, the font allowlist block, the 400ms UI motion cap, the five Quality_Gates and the axe test requirement.
6. THE Steering_File SHALL have at most 150 lines.

### Requirement 16: Quality gates

**User Story:** As a maintainer, I want every gate green, so that the change is safe to merge.

#### Acceptance Criteria

1. THE change set SHALL leave every file under `site/` that is written or changed with at most 150 lines.
2. WHEN the Quality_Gates run, THE repository SHALL pass `pnpm run lint:length`, `pnpm run lint:boundaries`, `pnpm run typecheck`, `pnpm run test` and `pnpm run build:site` with exit code 0.
3. THE change set SHALL contain no use of the TypeScript type `any`.
4. THE change set SHALL load the Body_Video sources and poster images from `site/public/previews/` and SHALL add no external host.
