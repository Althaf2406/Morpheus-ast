# Requirements Document

## Introduction

The necro-visual-world feature gives the Necro Compiler game a cohesive "Iron & Ember Grimoire" look. It adds a design system (tokens, typography, panels, buttons), a redesigned HUD (title plaque, Grimoire cast log, Altar), and a richer 3D scene (larger monsters, summoning circle, room tint by dominant finding, 900ms cast effects, victory plaque, ambient atmosphere).

This spec supersedes `necro-visual-polish` wherever the two overlap. The `necro-visual-polish` spec files remain untouched. All work is confined to `apps/necro-compiler-game/` and `.kiro/steering/`. Gameplay behavior (cast, undo, load) is unchanged.

## Glossary

- **Necro_App**: The application in `apps/necro-compiler-game/`.
- **Design_Tokens**: The single TypeScript module in the Necro_App that defines every color, type size, spacing value, and radius, and that exports the matching CSS custom properties.
- **Steering_File**: The file `.kiro/steering/necro-design-system.md`.
- **Panel**: A bordered HUD surface that holds content.
- **HUD**: The 2D overlay on top of the 3D scene.
- **Title_Plaque**: The HUD element at top-left showing the game title and tally counters.
- **Tally_Counters**: Counters in the Title_Plaque showing findings by category and purified count.
- **Grimoire**: The HUD panel at top-right listing the casts made in the current session.
- **Grimoire_Entry**: One row in the Grimoire with spell name, timestamp, and status (active or undone).
- **Altar**: The HUD element at bottom-center holding the selected monster card and the Cast and Undo buttons.
- **Monster_Card**: The card in the Altar describing the selected monster.
- **Bottom_Sheet**: The existing mobile layout that presents the Altar content as a sheet anchored to the bottom of the screen.
- **Scene**: The 3D dungeon rendered with Three.js.
- **Monster**: A 3D figure representing one finding.
- **Castable_Monster**: A Monster whose finding has a spell that can purify it.
- **Boss**: A Monster flagged as a boss in the existing game model.
- **Summoning_Circle**: The ground glyph ring shown under the selected Monster.
- **Dominant_Finding**: The finding category with the highest count in a room. Ties resolve by the fixed order uncaught, unused-var, loose-eq, empty-catch, var.
- **Room_Tint_Map**: The pure function mapping a Dominant_Finding (or none) to a room tint color and wall height.
- **Cast_VFX**: The 900ms visual sequence played when a spell is cast or undone.
- **VFX_Reducer**: The pure function that computes Cast_VFX state from elapsed time, direction, and reduced-motion preference.
- **Name_Label**: A CSS2DRenderer text label showing a Monster name.
- **Label_Visibility_Rule**: The pure function that decides whether a Name_Label is visible.
- **Victory_Plaque**: The "CRYPT IS CLEANSED" HUD element.
- **Ambient_Layer**: The drifting fog, floating embers, and vignette effects.
- **Reduced_Motion**: The user setting `prefers-reduced-motion: reduce`.
- **Palette**: void #07050a, crypt #120c10, iron #2a2226, iron-edge #5a4a3f, bone #e8dcc4, parchment #d9c7a1, ember #ff6a2b, ember-glow #ffb347, blood #b3202c, ectoplasm #7dffb2, spectral #9b7bff.

## Requirements

### Requirement 1: Steering File

**User Story:** As a maintainer, I want the design system documented in a steering file created first, so that every later change follows one visual language.

#### Acceptance Criteria

1. THE Necro_App implementation SHALL create the Steering_File before any other file in this feature.
2. THE Steering_File SHALL declare front matter with `inclusion: fileMatch` and `fileMatchPattern: apps/necro-compiler-game/**`.
3. THE Steering_File SHALL document the Palette with each color name and hex value.
4. THE Steering_File SHALL document the type scale, spacing scale, typefaces, Panel rules, and button rules defined in Requirements 2 to 4.
5. THE Steering_File SHALL document the rule that components consume Design_Tokens and contain no literal hex colors.

### Requirement 2: Design Tokens

**User Story:** As a developer, I want a single source of design tokens, so that colors and sizes stay consistent.

#### Acceptance Criteria

1. THE Design_Tokens SHALL define the eleven Palette colors with the hex values listed in the Glossary.
2. THE Design_Tokens SHALL define the type scale as 12, 14, 15, 18, 24, and 32 pixels.
3. THE Design_Tokens SHALL define the spacing scale as 4, 8, 12, 16, 24, and 32 pixels.
4. THE Design_Tokens SHALL define a maximum border radius of 2px.
5. THE Design_Tokens SHALL export CSS custom properties generated from the same definitions used by TypeScript code.
6. THE Necro_App SHALL apply uppercase Cinzel titles with letter-spacing 0.08em.
7. THE Necro_App SHALL apply body text in "Iowan Old Style", Georgia, serif at 15px with line-height 1.5.
8. THE Necro_App SHALL apply `ui-monospace` to code and keyboard text.
9. WHEN a component needs a color, size, or spacing value, THE component SHALL read the value from the Design_Tokens.

### Requirement 3: Iron Panels

**User Story:** As a player, I want panels that look like forged iron, so that the HUD matches the dungeon.

#### Acceptance Criteria

1. THE Panel SHALL render a 1px border in iron-edge.
2. THE Panel SHALL render an inner highlight.
3. THE Panel SHALL render a CSS-generated noise texture without image files.
4. THE Panel SHALL render CSS-generated rivets without image files.
5. THE Panel SHALL use a border radius of 2px or less.
6. WHILE a Panel is active, THE Panel SHALL render an ember inner glow.

### Requirement 4: Buttons

**User Story:** As a player, I want clear, accessible buttons, so that I can act with mouse, touch, or keyboard.

#### Acceptance Criteria

1. THE primary button SHALL render an ember gradient background.
2. WHILE a primary button is idle and enabled, THE primary button SHALL play a pulse animation.
3. THE secondary button SHALL render an iron background.
4. THE Necro_App SHALL render keyboard shortcut hints as engraved chips in monospace type.
5. WHEN a button receives keyboard focus, THE button SHALL render an ember-glow focus ring.
6. THE button SHALL provide a hit target of at least 44px by 44px.
7. WHILE Reduced_Motion is active, THE primary button SHALL display no pulse animation.

### Requirement 5: Title Plaque

**User Story:** As a player, I want a title plaque with live counters, so that I can see progress at a glance.

#### Acceptance Criteria

1. THE Title_Plaque SHALL render at the top-left of the HUD.
2. THE Title_Plaque SHALL display the game title in the Cinzel title style.
3. THE Title_Plaque SHALL display Tally_Counters for each finding category and for purified count.
4. WHEN the purified count changes, THE Tally_Counters SHALL display the new value.

### Requirement 6: Grimoire

**User Story:** As a player, I want a Grimoire of my casts, so that I can review and track what I did this session.

#### Acceptance Criteria

1. THE Grimoire SHALL render at the top-right of the HUD.
2. WHEN a spell is cast, THE Grimoire SHALL add a Grimoire_Entry containing the spell name and a timestamp.
3. WHEN a cast is undone, THE Grimoire SHALL keep the corresponding Grimoire_Entry, render its text with strikethrough, and mark the Grimoire_Entry as undone.
4. WHEN a previously undone spell is cast again, THE Grimoire SHALL add a new Grimoire_Entry and leave the undone Grimoire_Entry unchanged.
5. THE Grimoire SHALL list only casts made in the current session.
6. WHEN a new file is loaded, THE Grimoire SHALL clear all Grimoire_Entry items.
7. WHILE the session has no casts, THE Grimoire SHALL display an empty-state message.

### Requirement 7: Altar

**User Story:** As a player, I want an Altar with the selected monster and actions, so that I can cast and undo from one place.

#### Acceptance Criteria

1. THE Altar SHALL render at the bottom-center of the HUD.
2. WHILE a Monster is selected, THE Altar SHALL display the Monster_Card with the Monster name and finding description.
3. THE Altar SHALL display a Cast button and an Undo button with keyboard chips.
4. WHEN a Monster is not selected or has no applicable spell, THE Altar SHALL disable the Cast button.
5. WHILE the viewport is a mobile layout, THE Necro_App SHALL present the Altar content in the Bottom_Sheet.

### Requirement 8: Monsters and Labels

**User Story:** As a player, I want monsters that are easy to see and read, so that I can identify and pick them.

#### Acceptance Criteria

1. THE Scene SHALL render each Monster at 1.6 times its prior scale.
2. THE Scene SHALL render a shadow disc under each Monster.
3. THE Scene SHALL animate each Monster with a vertical bob.
4. WHILE Reduced_Motion is active, THE Scene SHALL render each Monster without bob.
5. THE Scene SHALL render Name_Labels through CSS2DRenderer.
6. THE Label_Visibility_Rule SHALL return visible only for a Monster that is hovered, selected, or a Boss.
7. IF a Monster is not hovered, not selected, and not a Boss, THEN THE Label_Visibility_Rule SHALL return hidden.

### Requirement 9: Selection

**User Story:** As a player, I want a clear selection effect, so that I can see which monster I picked.

#### Acceptance Criteria

1. WHILE a Monster is selected, THE Scene SHALL render the Summoning_Circle under that Monster.
2. WHILE a Monster is selected, THE Scene SHALL dim all other Monsters.
3. WHEN the selection is cleared, THE Scene SHALL remove the Summoning_Circle and restore the other Monsters to full brightness.

### Requirement 10: Room Tint

**User Story:** As a player, I want each room to look like its problem, so that I can read the dungeon's state at a glance.

#### Acceptance Criteria

1. THE Room_Tint_Map SHALL map uncaught to blood, unused-var to sickly green, loose-eq to spectral violet, empty-catch to cold blue, and var to parchment.
2. IF a room has no remaining findings, THEN THE Room_Tint_Map SHALL return a dark stone tint.
3. THE Room_Tint_Map SHALL return a wall height for every Dominant_Finding and for the clean state.
4. THE Scene SHALL tint each room and set its wall height from the Room_Tint_Map result for the Dominant_Finding of that room.
5. WHEN the Dominant_Finding of a room changes, THE Scene SHALL update the tint and wall height of that room.
6. THE Scene SHALL keep the existing Boss torches.

### Requirement 11: Cast VFX

**User Story:** As a player, I want a satisfying cast animation, so that purifying a monster feels powerful.

#### Acceptance Criteria

1. WHEN a spell is cast, THE Scene SHALL play the Cast_VFX over 900 milliseconds comprising a beam, a burst, an upward dissolve of the Monster, a room tint fade, and a tally tick flash.
2. WHEN a cast is undone, THE Scene SHALL play the Cast_VFX in reverse over 900 milliseconds.
3. THE VFX_Reducer SHALL compute Cast_VFX state as a pure function of elapsed time, direction, and Reduced_Motion.
4. WHILE Reduced_Motion is active, THE VFX_Reducer SHALL return the final state at elapsed time 0.
5. WHEN elapsed time is 900 milliseconds or more, THE VFX_Reducer SHALL return the final state for the given direction.
6. WHEN a cast or undo finishes, THE Necro_App SHALL show the same game state as before this feature for the same input.

### Requirement 12: Victory Plaque

**User Story:** As a player, I want a victory moment, so that clearing the crypt feels rewarding.

#### Acceptance Criteria

1. WHEN every Castable_Monster is purified, THE HUD SHALL display the Victory_Plaque with the text "CRYPT IS CLEANSED".
2. WHEN a purified Castable_Monster is restored by undo, THE HUD SHALL hide the Victory_Plaque.
3. WHEN a new file is loaded, THE HUD SHALL hide the Victory_Plaque.

### Requirement 13: Atmosphere

**User Story:** As a player, I want atmosphere in the dungeon, so that the world feels alive.

#### Acceptance Criteria

1. THE Scene SHALL render drifting fog.
2. THE Scene SHALL render floating embers.
3. THE HUD SHALL render a vignette overlay that passes pointer events through to the Scene.
4. WHILE Reduced_Motion is active, THE Ambient_Layer SHALL render static fog and embers without drift.

### Requirement 14: Tests

**User Story:** As a maintainer, I want automated tests for the visual rules, so that regressions are caught.

#### Acceptance Criteria

1. THE Necro_App test suite SHALL include a test that fails when a color, type size, or spacing value is defined in more than one source.
2. THE Necro_App test suite SHALL include a test that fails when a component file under `apps/necro-compiler-game/src/` outside the Design_Tokens module contains a literal hex color.
3. THE Necro_App test suite SHALL include a contrast test that verifies the bone and parchment text colors against void, crypt, and iron backgrounds meet WCAG AA ratio 4.5:1.
4. THE Necro_App test suite SHALL include tests of the VFX_Reducer covering start, midpoint, end, reverse direction, and Reduced_Motion.
5. THE Necro_App test suite SHALL include tests of the Room_Tint_Map covering each Dominant_Finding, the clean state, tie ordering, and wall height.
6. THE Necro_App test suite SHALL include tests of the Label_Visibility_Rule covering hovered, selected, Boss, and none.
7. THE Necro_App test suite SHALL include a Grimoire test covering cast entry creation, undo strikethrough with the entry retained, re-cast adding a new entry, and clearing on load.

### Requirement 15: Constraints

**User Story:** As a maintainer, I want this feature to stay inside its boundaries, so that the core engine and gameplay remain stable.

#### Acceptance Criteria

1. THE implementation SHALL modify files only under `apps/necro-compiler-game/` and `.kiro/steering/necro-design-system.md`, plus the new spec directory.
2. THE implementation SHALL leave `packages/morpheus-ast-core/` unchanged.
3. THE implementation SHALL leave the cast, undo, and load behavior of the Necro_App unchanged.
4. THE implementation SHALL leave the `necro-visual-polish` spec files unchanged.
5. THE implementation SHALL contain no use of the TypeScript type `any`.
6. THE implementation SHALL pass `pnpm run lint:length` with a maximum of 150 lines per file.
7. THE implementation SHALL pass `pnpm run lint:boundaries` with zero violations.
8. THE implementation SHALL pass the TypeScript typecheck with `strict: true`.
9. THE implementation SHALL pass the full test suite of the Necro_App.
10. THE implementation SHALL pass the production build of the Necro_App.
11. WHILE Reduced_Motion is active, THE Necro_App SHALL disable every animation introduced by this feature.
12. THE implementation SHALL keep the production bundle size and the frame rate within the performance budgets recorded in the existing `necro-visual-polish` and `necro-compiler-game` specs.
