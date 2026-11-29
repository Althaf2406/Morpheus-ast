# Implementation Plan: necro-visual-world

## Overview

Implementation language: TypeScript (strict, no `any`). All work stays under `apps/necro-compiler-game/` plus `.kiro/steering/necro-design-system.md`. Order: steering file first, then design tokens and CSS, then pure modules (tint, VFX reducer, label rule, victory, tally), then HUD components, then scene components, then wiring, then the final verification tasks. Every task is required (no optional tasks). Every UI task must follow the design system in the steering file from Task 1. Every new or edited file must stay at or under 150 lines. Components read colors and sizes from Design_Tokens and contain no literal hex colors. Gameplay logic (`spells/`, `adapter/`) and `packages/morpheus-ast-core/` are not modified.

## Tasks

- [x] 1. Create the steering file
  - Create `.kiro/steering/necro-design-system.md` before any other file in this feature. This is the very first task; nothing else starts until it exists
  - Front matter: `inclusion: fileMatch` and `fileMatchPattern: apps/necro-compiler-game/**`
  - Document the full Iron & Ember Grimoire design system:
    - Mood: forged iron, dying embers, parchment and bone text on near-black crypt surfaces; serious, gothic, readable
    - Palette: all eleven colors with hex values (void #07050a, crypt #120c10, iron #2a2226, iron-edge #5a4a3f, bone #e8dcc4, parchment #d9c7a1, ember #ff6a2b, ember-glow #ffb347, blood #b3202c, ectoplasm #7dffb2, spectral #9b7bff)
    - Severity and finding colors: uncaught = blood, unused-var = sickly green, loose-eq = spectral violet, empty-catch = cold blue, var = parchment, clean room = dark stone
    - Type scale (12, 14, 15, 18, 24, 32 px) and fonts: uppercase Cinzel titles with 0.08em letter-spacing, body in "Iowan Old Style", Georgia, serif at 15px/1.5, `ui-monospace` for code and keys
    - Spacing scale (4, 8, 12, 16, 24, 32 px) and max border radius 2px
    - Panels: 1px iron-edge border, inner highlight, CSS-only noise and rivets, ember inner glow when active
    - Buttons: primary ember gradient with idle pulse, secondary iron, engraved monospace key chips, ember-glow focus ring, 44px minimum hit target, no pulse under Reduced_Motion
    - HUD layout: Title_Plaque top-left, Grimoire top-right, Altar bottom-center, Bottom_Sheet on mobile, vignette overlay passing pointer events through, Victory_Plaque "CRYPT IS CLEANSED"
    - Scene readability rules: monsters at 1.6x scale with shadow disc and bob, Name_Labels only for hovered, selected, or Boss monsters, Summoning_Circle under the selected monster with others dimmed, room tint and wall height by Dominant_Finding, 900ms Cast_VFX, all animation disabled under Reduced_Motion, text contrast at least WCAG AA 4.5:1
  - Document the rule that components consume Design_Tokens and contain no literal hex colors
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

> **Design system rule for every later UI task:** every task below that creates or edits UI (CSS, HUD components, scene components, wiring) MUST follow `.kiro/steering/necro-design-system.md`: read colors, sizes, and spacing from Design_Tokens, use no literal hex colors, and honor the Panel, button, HUD layout, scene readability, and Reduced_Motion rules.

- [x] 2. Design tokens and CSS design system
  - [x] 2.1 Create `src/design/tokens.ts`
    - Define PALETTE, TYPE_SCALE, SPACING_SCALE, MAX_RADIUS_PX, CSS_VARS (colors, `--iw-size-N`, `--iw-space-N`) and `tokensStyle`
    - Delete `src/hud/palette.ts` and update its caller (`Dungeon.tsx`) to import from `design/tokens.ts`
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.9_

  - [x] 2.2 Create `src/design/typography.css`, `panel.css`, `button.css`
    - Typography: uppercase Cinzel titles with 0.08em letter-spacing, body in "Iowan Old Style", Georgia, serif at 15px/1.5, `ui-monospace` for code and keys
    - Panel (`iw-panel`): 1px iron-edge border, radius ≤ 2px, inner highlight, CSS-only noise and rivets, `iw-panel--active` ember glow
    - Buttons: `iw-btn-primary` ember gradient and pulse, `iw-btn-secondary` iron, `iw-chip` engraved monospace, ember-glow `:focus-visible` ring, 44px minimum hit target
    - Disable pulse and every new animation under `prefers-reduced-motion: reduce`
    - Colors, sizes, and spacing come from the `--iw-*` variables only
    - _Requirements: 2.6, 2.7, 2.8, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 15.11_

  - [x] 2.3 Write property test for CSS variables mirroring tokens
    - **Property 1: CSS variables mirror Design_Tokens**
    - **Validates: Requirements 2.5**
    - File: `src/design/__tests__/tokens.pbt.test.ts`

  - [x] 2.4 Write unit tests for tokens and scans
    - Exact token tables, single-source test for colors/type/spacing, no literal hex outside `tokens.ts` under `src/`, WCAG AA 4.5:1 contrast of bone and parchment on void, crypt, iron
    - Panel/button CSS presence checks
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 3.1, 3.5, 4.1, 4.6, 14.1, 14.2, 14.3_

- [x] 3. Pure view modules
  - [x] 3.1 Create `src/components/dungeon/roomTint.ts`
    - `FindingCategoryTag`, `DominantFinding`, `RoomTint`, `ROOM_TINT_MAP`, `dominantFinding` (tie order uncaught, unused-var, loose-eq, empty-catch, var), `tintFor`
    - Add `findingCategoryTag` mapping in `adapter/entities.ts` (additive, returns `null` for unmapped categories)
    - Tint colors come from tokens or documented token-derived values, not new hex literals in components
    - _Requirements: 10.1, 10.2, 10.3_

  - [x] 3.2 Create `src/components/dungeon/castVfx.ts`
    - `castVfxState(elapsedMs, direction, reducedMotion)`, `CAST_VFX_DURATION_MS = 900`, clamped easing, UNDO evaluated at `1 - p`, reduced motion returns the final state
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5_

  - [x] 3.3 Create label visibility rule in `src/components/dungeon/nameLabels.ts`
    - Export pure `isLabelVisible(isHovered, isSelected, isBoss)`; keep CSS2DRenderer construction out of this pure function
    - _Requirements: 8.6, 8.7_

  - [x] 3.4 Create `src/hud/victory.ts`
    - `isVictory(castableIds, states)` returns `false` for an empty set
    - _Requirements: 12.1, 12.2_

  - [x] 3.5 Create `src/hud/tallyCounters.ts`
    - `tallyModel(findings, states)` returning per-category counts and the purified count
    - _Requirements: 5.3, 5.4_

  - [x] 3.6 Write property tests for room tint
    - **Property 13: Room_Tint_Map covers every Dominant_Finding and the clean state with a valid wall-height scale**
    - **Property 14: Dominant finding resolves ties by the fixed order and tint follows it**
    - **Validates: Requirements 10.1, 10.2, 10.3, 10.4, 10.5**
    - File: `src/components/dungeon/__tests__/roomTint.pbt.test.ts`; also unit tests for each category, clean state, tie ordering, wall height (14.5)

  - [x] 3.7 Write property tests for Cast_VFX
    - **Property 15: Undo VFX is the time-reverse of cast VFX**
    - **Property 16: Cast VFX is a deterministic pure function**
    - **Property 17: Reduced motion shows the final VFX state immediately**
    - **Property 18: Elapsed time at or beyond the duration yields the final state**
    - **Validates: Requirements 11.2, 11.3, 11.4, 11.5**
    - File: `src/components/dungeon/__tests__/castVfx.pbt.test.ts`; also unit tests for start, midpoint, end, reverse, reduced motion (14.4)

  - [x] 3.8 Write property test for label visibility
    - **Property 10: Label visibility is hovered-or-selected-or-boss**
    - **Validates: Requirements 8.6, 8.7**
    - File: `src/components/dungeon/__tests__/nameLabels.pbt.test.ts`; unit cases for hovered, selected, Boss, none (14.6)

  - [x] 3.9 Write property test for victory predicate
    - **Property 19: Victory_Plaque is visible iff every Castable_Monster is purified**
    - **Validates: Requirements 12.1, 12.2**
    - File: `src/hud/__tests__/victory.pbt.test.ts`

  - [x] 3.10 Write property test for tally counters
    - **Property 2: Tally counters reflect the current finding/state snapshot**
    - **Validates: Requirements 5.3, 5.4**
    - File: `src/hud/__tests__/tallyCounters.pbt.test.ts`

- [x] 4. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 5. HUD components
  - [x] 5.1 Create `src/hud/TitlePlaque.tsx`
    - Top-left `iw-panel` with the Cinzel game title and Tally_Counters from `tallyModel`; replaces `HudTitle.tsx` and `CounterBar.tsx` usage
    - _Requirements: 5.1, 5.2, 5.3, 5.4_

  - [x] 5.2 Restyle `src/hud/Grimoire.tsx`
    - Apply `iw-panel`, top-right placement, empty-state message, strikethrough for undone entries; no change to reducer logic
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 15.3_

  - [x] 5.3 Write property and unit tests for Grimoire
    - **Property 3: Casting adds a new active Grimoire entry**
    - **Property 4: Undo preserves entry count and only flips the undone entry**
    - **Property 5: Re-casting after undo adds a new entry and preserves the old one**
    - **Property 6: Loading a new file clears the Grimoire**
    - **Validates: Requirements 6.2, 6.3, 6.4, 6.6**
    - File: `src/spells/__tests__/grimoire.pbt.test.ts`; unit tests for entry creation, strikethrough with entry retained, re-cast, clear on load, empty state (14.7)

  - [x] 5.4 Create `src/hud/Altar.tsx`
    - Bottom-center `iw-panel` holding Monster_Card, Cast (primary) and Undo (secondary) buttons with `iw-chip` key hints; Cast disabled when nothing is selected or no spell applies; renders inside the existing Bottom_Sheet on mobile
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

  - [x] 5.5 Write property test for Cast enablement
    - **Property 7: Cast button is enabled iff a spell-capable monster is selected**
    - **Validates: Requirements 7.4**
    - File: `src/hud/__tests__/altarCastEnabled.pbt.test.ts`

  - [x] 5.6 Create `src/hud/VictoryPlaque.tsx`
    - Presentational plaque with the text "CRYPT IS CLEANSED", styled as an `iw-panel`, hidden unless a `visible` prop is true
    - _Requirements: 12.1, 12.2, 12.3_

- [x] 6. Scene components
  - [x] 6.1 Update monster scale, shadow disc, and bob
    - Multiply monster radius by 1.6 in the scale module, add a shadow disc under each Monster, add vertical bob that is zero under Reduced_Motion
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 15.11_

  - [x] 6.2 Write property tests for scale and bob
    - **Property 8: Monster radius is 1.6 times the prior formula's radius**
    - **Property 9: Reduced motion freezes the monster bob offset**
    - **Validates: Requirements 8.1, 8.4**
    - Files: `src/entities/__tests__/scale.pbt.test.ts` (extend), `src/components/dungeon/__tests__/bobReducedMotion.pbt.test.ts`

  - [x] 6.3 Wire Name_Labels in `EntityLayer.tsx`
    - Build a CSS2DRenderer overlay with one CSS2DObject per entity, update `.visible` each tick through the existing tick registry using `isLabelVisible`; dispose on unmount
    - _Requirements: 8.5, 8.6, 8.7_

  - [x] 6.4 Create `src/components/dungeon/summoningCircle.ts` and dimming
    - Ring mesh with `show`/`hide`/`dispose` modeled on `monsterGlow.ts`; add `dimOthers` in `entityDriver.ts`; drive both from selection in `DungeonInteraction.tsx`
    - _Requirements: 9.1, 9.2, 9.3_

  - [x] 6.5 Write property tests for selection effects
    - **Property 11: Summoning Circle tracks selection**
    - **Property 12: Selecting a monster dims every other monster, and only those**
    - **Validates: Requirements 9.1, 9.2, 9.3**
    - Files: `src/components/dungeon/__tests__/summoningCircle.pbt.test.ts`, `entityDriverDim.pbt.test.ts`

  - [x] 6.6 Apply Room_Tint_Map in `DungeonRooms.tsx`
    - Tint each room and scale its wall height from `tintFor` of the room's remaining findings; recompute when the dominant finding changes; keep Boss torches
    - _Requirements: 10.4, 10.5, 10.6_

  - [x] 6.7 Create `src/components/dungeon/castVfxLayer.ts`
    - Beam, burst, dissolve uniform, room tint fade, and tally flash class driven by one `castVfxState` call per tick via `useTickRegistry`; local elapsed clock reset on new `pending`; read-only with respect to `SpellState`
    - _Requirements: 11.1, 11.2, 11.6, 15.3, 15.11_

  - [x] 6.8 Create the Ambient_Layer
    - Drifting fog and floating embers in the scene, vignette overlay with `pointer-events: none`, static fog and embers under Reduced_Motion; expose a pure drift-offset function
    - _Requirements: 13.1, 13.2, 13.3, 13.4, 15.11_

  - [x] 6.9 Write property test for ambient drift
    - **Property 20: Reduced motion freezes ambient drift**
    - **Validates: Requirements 13.4**
    - File: `src/components/dungeon/__tests__/atmosphereDrift.pbt.test.ts`

- [x] 7. Wiring
  - [x] 7.1 Wire everything in `Dungeon.tsx`, `DungeonPanels.tsx`, `DungeonScene.tsx`
    - Apply `tokensStyle` and import design CSS; mount TitlePlaque, Grimoire, Altar, vignette; compute `castableIds` and `isVictory` and render VictoryPlaque; mount castVfxLayer and ambient layer in the scene; confirm new-file load clears Grimoire and Victory_Plaque through the existing key remount
    - _Requirements: 2.9, 5.1, 6.1, 6.6, 7.1, 11.6, 12.1, 12.2, 12.3, 13.3, 15.3_

  - [x] 7.2 Write perf tests
    - `src/perf/__tests__/bundleSize.perf.test.ts` (≤ 320 KB app JS+CSS) and a frame tick test with VFX, labels, and tint active (≤ 18 ms median)
    - _Requirements: 15.12_

- [x] 8. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 9. Run `pnpm run lint:length`
  - Fix any file over 150 lines (split modules, do not shorten by removing behavior)
  - _Requirements: 15.6_

- [x] 10. Run `pnpm run lint:boundaries`
  - Must report zero violations; confirm `packages/morpheus-ast-core/` is unchanged and no `any` was introduced
  - _Requirements: 15.1, 15.2, 15.5, 15.7_

- [x] 11. Run the TypeScript typecheck
  - Run `tsc --noEmit` for `apps/necro-compiler-game` with `strict: true`; fix all errors
  - _Requirements: 15.5, 15.8_

- [x] 12. Run the full Necro_App test suite
  - Run the app's tests in single-run mode (e.g. `pnpm --filter necro-compiler-game test -- --run`); all must pass
  - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5, 14.6, 14.7, 15.9_

- [x] 13. Run the Necro_App production build
  - Run the app's `build` script; confirm it succeeds and bundle size stays within budget
  - _Requirements: 15.10, 15.12_

## Notes

- All tasks are required, including every test task and the perf tests in 7.2; no task is optional
- Task 1 (steering file) is first, and every later UI task must follow `.kiro/steering/necro-design-system.md`
- Each task references specific requirements for traceability
- Property tests validate the 20 correctness properties in design.md
- `necro-visual-polish` spec files and `packages/morpheus-ast-core/` must remain unchanged

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1", "3.1", "3.2", "3.3", "3.4", "3.5"] },
    { "id": 2, "tasks": ["2.2", "2.3", "3.6", "3.7", "3.8", "3.9", "3.10"] },
    { "id": 3, "tasks": ["2.4"] },
    { "id": 4, "tasks": ["4"] },
    { "id": 5, "tasks": ["5.1", "5.2", "5.4", "5.6", "6.1", "6.6", "6.7", "6.8"] },
    { "id": 6, "tasks": ["5.3", "5.5", "6.2", "6.3", "6.4", "6.9"] },
    { "id": 7, "tasks": ["6.5", "7.1"] },
    { "id": 8, "tasks": ["7.2"] },
    { "id": 9, "tasks": ["8"] },
    { "id": 10, "tasks": ["9"] },
    { "id": 11, "tasks": ["10"] },
    { "id": 12, "tasks": ["11"] },
    { "id": 13, "tasks": ["12"] },
    { "id": 14, "tasks": ["13"] }
  ]
}
```
