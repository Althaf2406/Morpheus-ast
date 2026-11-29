# Design Document

## Overview

This design gives the Necro_App an "Iron & Ember Grimoire" look: a token-driven design system, iron Panels and buttons, a redesigned HUD (Title_Plaque, Grimoire, Altar), and scene upgrades (bigger monsters, Name_Labels, Summoning_Circle, Room_Tint_Map, Cast_VFX, Victory_Plaque, Ambient_Layer). It supersedes `necro-visual-polish` wherever the two overlap (bloom/torches/fog stay; HUD, monster scale and bob are redefined here) without editing that spec's files. All work stays inside `apps/necro-compiler-game/` and `.kiro/steering/necro-design-system.md`; `packages/morpheus-ast-core/` and gameplay logic (`spells/`, `adapter/`) are untouched except for new, additive read-only view state (Grimoire entries already exist in `spellState.ts`; VFX timing state is new and purely visual).

The plan reuses existing seams:

- **Design_Tokens**: new pure module `src/design/tokens.ts`, replacing `hud/palette.ts`'s ad hoc `PALETTE` object as the single source of color/type/spacing. `hud/palette.ts` re-exports from it for compatibility, or is deleted and its one caller (`paletteStyle` consumer) updated — this design deletes it and updates the one import (`Dungeon.tsx`) to `design/tokens.ts`.
- **Panels/Buttons**: new CSS classes under `src/design/`, consumed by existing HUD components (`Grimoire.tsx`, `SpellBar.tsx`, new `TitlePlaque.tsx`, `Altar.tsx`) in place of today's generic `hud-panel`/button rules in `hud/hud.css`.
- **Scene additions**: new sibling modules beside the existing `components/dungeon/` files (`summoningCircle.ts`, `nameLabels.ts`, `roomTint.ts`, `castVfx.ts`), wired into `EntityLayer.tsx`, `DungeonRooms.tsx`, and `DungeonScene.tsx` exactly like `torches.ts`/`emberField.ts` already are, through the existing `useTickRegistry` map. No second `requestAnimationFrame` loop is added.
- **Victory_Plaque**: derived state in `Dungeon.tsx` from the existing `state.states` map (already used by `countMonsters`), no adapter change.

## Architecture

```
src/design/
 ├─ tokens.ts            (Design_Tokens: colors, type scale, spacing, radius, CSS vars)
 ├─ typography.css       (Cinzel / Iowan Old Style / ui-monospace rules)
 ├─ panel.css            (Panel border, highlight, noise, rivets, active glow)
 └─ button.css           (primary/secondary buttons, chips, focus ring, pulse)

src/hud/
 ├─ TitlePlaque.tsx       (new: title + Tally_Counters, replaces HudTitle.tsx + CounterBar.tsx)
 ├─ tallyCounters.ts      (new: pure render-model for per-category + purified counts)
 ├─ Grimoire.tsx           (restyled with Panel; logic unchanged)
 ├─ Altar.tsx             (new: MonsterCard + Cast/Undo, replaces SpellBar.tsx usage in DungeonPanels)
 ├─ VictoryPlaque.tsx     (new)
 └─ victory.ts            (new: pure isVictory(castableIds, states) predicate)

src/components/dungeon/
 ├─ roomTint.ts            (new, pure: ROOM_TINT_MAP, dominantFinding, tintFor)
 ├─ summoningCircle.ts     (new: ring mesh, show/hide/dispose, mirrors monsterGlow.ts)
 ├─ nameLabels.ts          (new: CSS2DRenderer labels + Label_Visibility_Rule)
 ├─ castVfx.ts             (new, pure: VFX_Reducer — CastVfxState from elapsed/direction/reducedMotion)
 ├─ castVfxLayer.ts        (new: beam/burst meshes driven by castVfx.ts, ticks via useTickRegistry)
 ├─ entityMeshes.ts        (unchanged structure; monster scale constant moves to scale.ts update)
 ├─ DungeonRooms.tsx        (tint/wall-height now read from roomTint.ts per room's findings)
 ├─ EntityLayer.tsx         (adds nameLabels + summoningCircle wiring, bob reads Reduced_Motion)
 └─ DungeonInteraction.tsx (selection drives summoningCircle + dim/undim of other monsters)
```

### Component size budget

Every new/edited file stays at or under 150 lines (Requirement 15.6). `tokens.ts` (~90 lines, data tables), `roomTint.ts` (~60 lines), `castVfx.ts` (~90 lines, pure reducer), `tallyCounters.ts` (~30 lines), `victory.ts` (~15 lines) are small pure modules. Scene wiring files (`castVfxLayer.ts`, `nameLabels.ts`, `summoningCircle.ts`) follow the existing `torches.ts`/`monsterGlow.ts` shape (~60–120 lines): one `create*` factory returning `{ tick, show/hide, dispose }`.

## Components and Interfaces

### Design_Tokens (`src/design/tokens.ts`)

```typescript
export const PALETTE = {
  void: "#07050a", crypt: "#120c10", iron: "#2a2226", ironEdge: "#5a4a3f",
  bone: "#e8dcc4", parchment: "#d9c7a1", ember: "#ff6a2b", emberGlow: "#ffb347",
  blood: "#b3202c", ectoplasm: "#7dffb2", spectral: "#9b7bff",
} as const;

export const TYPE_SCALE = [12, 14, 15, 18, 24, 32] as const;
export const SPACING_SCALE = [4, 8, 12, 16, 24, 32] as const;
export const MAX_RADIUS_PX = 2;

export const CSS_VARS: Readonly<Record<string, string>> =
  Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [`--iw-${k}`, v]));
```

`tokensStyle: CSSProperties` (the one place a React style object is built) maps `CSS_VARS` onto `--iw-*` custom properties set on the HUD root, mirroring today's `paletteStyle`. Type/spacing values are also emitted as `--iw-size-N` / `--iw-space-N` CSS vars so CSS files never hardcode a pixel number outside `tokens.ts` (Requirement 2.5, 14.1).

### Panel (`src/design/panel.css`, class `iw-panel`)

A single class applied to `Grimoire`, `TitlePlaque`, `Altar`/`MonsterCard`, replacing `hud-panel`:

- `border: 1px solid var(--iw-iron-edge)`, `border-radius: 2px` (Requirement 3.1, 3.5).
- Inner highlight via `box-shadow: inset 0 1px 0 color-mix(in srgb, var(--iw-bone) 18%, transparent)` (3.2).
- Noise via a repeating `background-image: radial-gradient(...)` tiled pattern at low opacity, no `url()` (3.3).
- Rivets via four small `::before`/`::after`-free absolutely-positioned `radial-gradient` corner dots declared once on `.iw-panel::after` using `background-image`, no image files (3.4).
- `.iw-panel--active` adds `box-shadow: ... 0 0 12px var(--iw-ember-glow)` for the ember inner glow (3.6), toggled by a `active` boolean prop on panels that have one (Altar while a spell is pending).

### Buttons (`src/design/button.css`)

- `.iw-btn-primary`: ember gradient background (`linear-gradient(var(--iw-ember), var(--iw-ember-glow))`), `animation: iw-pulse 1.8s ease-in-out infinite` when `:not(:disabled)` and not under `prefers-reduced-motion: reduce` (4.1, 4.2, 4.7 via a plain media query — no JS branch needed, satisfying 15.11 for this case for free).
- `.iw-btn-secondary`: `background: var(--iw-iron)` (4.3).
- `.iw-chip`: `font-family: var(--iw-mono)`, small bordered inline element for keyboard hints (4.4).
- `.iw-btn:focus-visible`: `box-shadow: 0 0 0 3px var(--iw-ember-glow)` (4.5).
- `.iw-btn`: `min-width: 44px; min-height: 44px;` (4.6).

### TitlePlaque / tallyCounters (`src/hud/TitlePlaque.tsx`, `src/hud/tallyCounters.ts`)

```typescript
export interface CategoryCount { readonly category: FindingCategoryLabel; readonly count: number; }
export interface TallyModel {
  readonly categories: readonly CategoryCount[];
  readonly purified: number;
}
export function tallyModel(
  findings: readonly { readonly category: FindingCategoryLabel }[],
  states: ReadonlyMap<string, EntityVisualState>
): TallyModel;
```

Pure function of the room findings and the current visual-state map; `TitlePlaque` renders it with no logic of its own, positioned top-left (Requirement 5.1) in Cinzel (5.2).

### Grimoire — unchanged logic, restyled

`Grimoire.tsx` keeps its existing props and `GrimoireEntry` shape (`spellState.ts`); only its CSS classes change to `iw-panel`. All add/undo/re-cast/clear-on-load behavior (Requirements 6.2–6.6) is already implemented by `spellReducer` and `useLayoutRefresh`; this feature adds no new state, only verifies it with properties below.

### Altar (`src/hud/Altar.tsx`)

Replaces the desktop placement of `SpellBar`/`MonsterCard` with one `iw-panel` holding both, bottom-center (7.1). Keeps `MonsterCard`'s existing name/description rendering (7.2) and `SpellBar`'s existing `castEnabled`/`undoEnabled` wiring (7.4), adding `.iw-chip` keyboard hints (7.3). On small screens it renders inside the existing `BottomSheet` tab exactly as `SpellBar` does today (7.5) — no change to `bottomSheetState.ts`.

### Victory_Plaque (`src/hud/VictoryPlaque.tsx`, `src/hud/victory.ts`)

```typescript
export function isVictory(
  castableIds: ReadonlySet<string>,
  states: ReadonlyMap<string, EntityVisualState>
): boolean {
  if (castableIds.size === 0) return false;
  for (const id of castableIds) if (states.get(id) !== "PURIFIED") return false;
  return true;
}
```

`castableIds` is derived once per layout in `Dungeon.tsx` from entities whose `suggestedSpell !== null` (Castable_Monster, Glossary). `Dungeon.tsx` computes `isVictory(castableIds, state.states)` each render and passes it to `VictoryPlaque`; loading a new file resets `state.states` to empty via the existing reducer/key-remount (`Game.tsx`'s `key={repo.version}`), which already makes `isVictory` false (12.3) without new plumbing.

### Room_Tint_Map (`src/components/dungeon/roomTint.ts`)

```typescript
export type FindingCategoryTag = "uncaught" | "unused-var" | "loose-eq" | "empty-catch" | "var";
export type DominantFinding = FindingCategoryTag | "none";

export interface RoomTint { readonly color: string; readonly wallHeightScale: number; }

const TIE_ORDER: readonly FindingCategoryTag[] =
  ["uncaught", "unused-var", "loose-eq", "empty-catch", "var"];

const ROOM_TINT_MAP: Readonly<Record<DominantFinding, RoomTint>> = {
  uncaught:    { color: "#b3202c", wallHeightScale: 1.15 }, // blood
  "unused-var":{ color: "#5f8f2a", wallHeightScale: 0.90 }, // sickly green
  "loose-eq":  { color: "#9b7bff", wallHeightScale: 1.00 }, // spectral violet
  "empty-catch":{color: "#4fb3d9", wallHeightScale: 1.05 }, // cold blue
  var:         { color: "#d9c7a1", wallHeightScale: 0.95 }, // parchment
  none:        { color: "#241d22", wallHeightScale: 0.80 }, // dark stone
};

export function dominantFinding(categories: readonly FindingCategoryTag[]): DominantFinding {
  if (categories.length === 0) return "none";
  const counts = new Map<FindingCategoryTag, number>();
  for (const c of categories) counts.set(c, (counts.get(c) ?? 0) + 1);
  const max = Math.max(...counts.values());
  for (const tag of TIE_ORDER) if (counts.get(tag) === max) return tag;
  return "none";
}

export function tintFor(categories: readonly FindingCategoryTag[]): RoomTint {
  return ROOM_TINT_MAP[dominantFinding(categories)];
}
```

`findingCategoryTag(category: FindingCategory): FindingCategoryTag | null` in `adapter/entities.ts`'s existing category space maps `UNCAUGHT_EXCEPTION → uncaught`, `UNUSED_VARIABLE → unused-var`, `LOOSE_EQUALITY → loose-eq`, `EMPTY_CATCH → empty-catch`, `VAR_DECLARATION → var`; other categories contribute no tag (ignored by `dominantFinding`, so a room of only untagged findings reads as `"none"`, matching Requirement 10.2's "no remaining findings" when combined with the existing alive/purified filter). `DungeonRooms.tsx`'s per-room-size `wallHeightFor` (today a constant per `RoomSize`) is multiplied by `tintFor(...).wallHeightScale`, and the room's stone-shader `uColor` uses `tintFor(...).color`, recomputed from `state.states`-filtered findings on every render the room's dominant finding could change (10.4, 10.5). Boss torches are untouched (10.6).

### Cast_VFX (`src/components/dungeon/castVfx.ts`)

```typescript
export type VfxDirection = "CAST" | "UNDO";

export interface CastVfxState {
  readonly beam: number;      // 0..1
  readonly burst: number;     // 0..1
  readonly dissolve: number;  // 0..1, upward dissolve of the monster
  readonly roomTintFade: number; // 0..1
  readonly tallyFlash: number;   // 0..1
}

export const CAST_VFX_DURATION_MS = 900;

export function castVfxState(
  elapsedMs: number, direction: VfxDirection, reducedMotion: boolean
): CastVfxState;
```

`elapsedMs` clamps to `[0, CAST_VFX_DURATION_MS]` before computing a shared easing curve `p = clamp01(elapsedMs / 900)`; `CAST` uses `p` directly for all five fields, `UNDO` evaluates the same curve at `1 - p` (so `castVfxState(t, "UNDO", false) === castVfxState(900 - t, "CAST", false)`, Requirement 11.2/11.3). `reducedMotion` short-circuits to the `p = 1` (final) output regardless of `elapsedMs` (11.4). `elapsedMs >= 900` returns the same final object every time (11.5). `castVfxLayer.ts` drives a beam line, a burst sprite/particle burst, the monster's existing dissolve shader uniform, a per-room tint-fade multiplier, and a one-shot CSS class flash on the relevant Tally_Counter — each read from one `castVfxState` call per tick, registered through `useTickRegistry` like `entityDriver`. No gameplay state is read or written by this module; it only observes `CAST_START`/`UNDO_START`→`..._SUCCESS` transitions already present in `SpellState` to start/stop its own local elapsed clock (11.6: `spellReducer` and its existing tests are untouched).

### Name_Labels / Label_Visibility_Rule (`src/components/dungeon/nameLabels.ts`)

```typescript
import { CSS2DObject, CSS2DRenderer } from "three/examples/jsm/renderers/CSS2DRenderer.js";

export function isLabelVisible(isHovered: boolean, isSelected: boolean, isBoss: boolean): boolean {
  return isHovered || isSelected || isBoss;
}
```

One `CSS2DRenderer` overlay (sized to the canvas, pointer-events none except where a label needs it — labels are not interactive, so `pointer-events: none` throughout) holds one `CSS2DObject` per entity, created alongside `MonsterBatch` build in `EntityLayer.tsx`. Each tick, `isLabelVisible` decides `.visible` from the current hover id, `selectedEntityId`, and `entity.type === "POLTERGEIST_DEMON_BOSS"` (Boss, per existing `isBossSized`/type check).

### Summoning_Circle (`src/components/dungeon/summoningCircle.ts`)

Mirrors `monsterGlow.ts`'s shape: a flat ring (`THREE.RingGeometry`) with an ember-tinted `MeshBasicMaterial`, `show(spot)`/`hide()`/`dispose()`. `DungeonInteraction.tsx` calls `show` on selection and `hide` on `selectedEntityId === null`, in the same effect that already drives `monsterGlow` (9.1, 9.3). Dimming other monsters (9.2) reuses the per-instance `aIntensity` attribute already present on `MonsterBatch` (`entityMeshes.ts`): a new `dimOthers(batches, selectedId, factor)` helper in `entityDriver.ts` multiplies `aIntensity` by `0.35` for every instance whose id is not the selected one, and restores `1.0` for all when `selectedId` is null.

## Data Models

No new persisted or wire data model is introduced. This feature adds purely in-memory, derived, or presentational types, all computed from data the Necro_App already holds:

```typescript
// src/design/tokens.ts — static data, not persisted
interface PaletteTokens { readonly [name: string]: string; } // 11 fixed keys, see Palette

// src/hud/tallyCounters.ts — derived each render from room findings + SpellState.states
interface CategoryCount { readonly category: FindingCategoryLabel; readonly count: number; }
interface TallyModel { readonly categories: readonly CategoryCount[]; readonly purified: number; }

// src/components/dungeon/roomTint.ts — derived each render from a room's remaining findings
type FindingCategoryTag = "uncaught" | "unused-var" | "loose-eq" | "empty-catch" | "var";
type DominantFinding = FindingCategoryTag | "none";
interface RoomTint { readonly color: string; readonly wallHeightScale: number; }

// src/components/dungeon/castVfx.ts — local, ephemeral per active cast/undo; not part of SpellState
type VfxDirection = "CAST" | "UNDO";
interface CastVfxState {
  readonly beam: number;
  readonly burst: number;
  readonly dissolve: number;
  readonly roomTintFade: number;
  readonly tallyFlash: number;
}

// src/hud/victory.ts — derived each render from the existing SpellState.states map
// isVictory(castableIds: ReadonlySet<string>, states: ReadonlyMap<string, EntityVisualState>): boolean
```

`GrimoireEntry` (existing, `src/spells/spellState.ts`) and `EntityVisualState`/`SpellState` (existing) are read but not changed by this feature; no new field is added to either. `CastVfxState` is intentionally kept out of `SpellState` — it is view-only animation progress, recomputed from `SpellState.pending`/`history` plus a local elapsed-time clock in `castVfxLayer.ts`, so undo/redo and persistence semantics of the real game state are unaffected (Requirement 11.6, 15.3).

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — a formal statement of what the system should do, bridging human-readable specs and machine-verifiable guarantees.*

### Property 1: CSS variables mirror Design_Tokens

For any key/value pair in the Design_Tokens palette, type scale, or spacing scale, the generated CSS custom property for that key SHALL encode the same value as the TypeScript source.

**Validates: Requirements 2.5**

### Property 2: Tally counters reflect the current finding/state snapshot

For any set of findings with arbitrary categories and any visual-state map over their entity ids, `tallyModel` SHALL report, for each category, the count of findings in that category, and a `purified` count equal to the number of entities whose state is `PURIFIED`; re-evaluating after the state map changes SHALL report the new counts.

**Validates: Requirements 5.3, 5.4**

### Property 3: Casting adds a new active Grimoire entry

For any Grimoire history and any spell outcome (title, filePath, splicesApplied) cast on an entity, appending the resulting `CAST_SUCCESS` action SHALL produce a history one entry longer, whose last entry has `undone === false` and the given title.

**Validates: Requirements 6.2**

### Property 4: Undo preserves entry count and only flips the undone entry

For any Grimoire history with at least one active entry, undoing SHALL leave the history length unchanged, SHALL set `undone` to `true` on exactly the entry that was undone, and SHALL leave every other entry's fields unchanged.

**Validates: Requirements 6.3**

### Property 5: Re-casting after undo adds a new entry and preserves the old one

For any Grimoire history containing an undone entry for entity E, casting again on E SHALL append a new active entry and SHALL leave the previously-undone entry's fields unchanged.

**Validates: Requirements 6.4**

### Property 6: Loading a new file clears the Grimoire

For any non-empty Grimoire history, applying the load-new-file reset SHALL produce an empty history.

**Validates: Requirements 6.6**

### Property 7: Cast button is enabled iff a spell-capable monster is selected

For any combination of (a monster is selected or not) and (that monster has an applicable spell or not), the Cast button SHALL be disabled exactly when no monster is selected or the selected monster has no applicable spell, and enabled otherwise.

**Validates: Requirements 7.4**

### Property 8: Monster radius is 1.6 times the prior formula's radius

For any wall height, boss flag, and severity scale, the new monster radius function SHALL equal 1.6 times the value the prior (pre-feature) `monsterRadius` formula would return for the same inputs.

**Validates: Requirements 8.1**

### Property 9: Reduced motion freezes the monster bob offset

For any two distinct elapsed times, the computed vertical bob offset SHALL be equal at both times when Reduced_Motion is active, and the offset function SHALL be capable of differing between them when Reduced_Motion is inactive and the amplitude is nonzero.

**Validates: Requirements 8.4**

### Property 10: Label visibility is hovered-or-selected-or-boss

For any combination of the `isHovered`, `isSelected`, and `isBoss` booleans, `isLabelVisible` SHALL return `true` if and only if at least one of the three is `true`.

**Validates: Requirements 8.6, 8.7**

### Property 11: Summoning Circle tracks selection

For any selected entity id, the Summoning_Circle SHALL be visible and positioned at that entity's instance spot; for no selection, the Summoning_Circle SHALL be hidden.

**Validates: Requirements 9.1, 9.3**

### Property 12: Selecting a monster dims every other monster, and only those

For any selection and any set of other monster ids, `dimOthers` SHALL reduce the intensity attribute of every id other than the selected one below its full value, and SHALL leave the selected id's intensity at full value; clearing the selection SHALL restore every id to full value.

**Validates: Requirements 9.2, 9.3**

### Property 13: Room_Tint_Map covers every Dominant_Finding and the clean state with a valid wall-height scale

For any Dominant_Finding value, including `none`, `ROOM_TINT_MAP` SHALL return a defined entry whose `wallHeightScale` is a finite positive number, and the returned color SHALL match the documented mapping for that value.

**Validates: Requirements 10.1, 10.2, 10.3**

### Property 14: Dominant finding resolves ties by the fixed order and tint follows it

For any non-empty list of finding category tags, `dominantFinding` SHALL return the tag with the strictly highest count when one exists, and SHALL return the first tag in the fixed order `[uncaught, unused-var, loose-eq, empty-catch, var]` among those tied for the highest count otherwise; re-evaluating `tintFor` on two different category lists for the same room SHALL return the tint and wall-height scale of each list's own dominant finding.

**Validates: Requirements 10.1, 10.4, 10.5**

### Property 15: Undo VFX is the time-reverse of cast VFX

For any elapsed time in `[0, 900]` milliseconds, `castVfxState(elapsedMs, "UNDO", false)` SHALL equal `castVfxState(900 - elapsedMs, "CAST", false)`.

**Validates: Requirements 11.2, 11.3**

### Property 16: Cast VFX is a deterministic pure function

For any elapsed time, direction, and Reduced_Motion value, calling `castVfxState` twice with the same inputs SHALL return deep-equal results.

**Validates: Requirements 11.3**

### Property 17: Reduced motion shows the final VFX state immediately

For any direction, `castVfxState(0, direction, true)` SHALL deep-equal `castVfxState(900, direction, true)`.

**Validates: Requirements 11.4**

### Property 18: Elapsed time at or beyond the duration yields the final state

For any direction and any two elapsed times both greater than or equal to 900 milliseconds, `castVfxState` (Reduced_Motion false) SHALL return deep-equal results for that direction.

**Validates: Requirements 11.5**

### Property 19: Victory_Plaque is visible iff every Castable_Monster is purified

For any non-empty set of Castable_Monster ids and any subset of them marked `PURIFIED`, `isVictory` SHALL return `true` if and only if the purified subset equals the full set; for an empty set of Castable_Monster ids, `isVictory` SHALL return `false`.

**Validates: Requirements 12.1, 12.2**

### Property 20: Reduced motion freezes ambient drift

For any two distinct elapsed times, the Ambient_Layer's drift offset SHALL be equal at both times when Reduced_Motion is active.

**Validates: Requirements 13.4**

## Error Handling

- **Missing or malformed finding category**: `findingCategoryTag` returns `null` for any `FindingCategory` outside the five mapped ones; `dominantFinding` ignores untagged findings rather than throwing, so a room with only out-of-scope findings renders as `none` (dark stone) instead of crashing.
- **Empty Castable_Monster set**: `isVictory` returns `false` for an empty set rather than vacuously `true`, so a layout with no spellable monsters never shows the Victory_Plaque (Property 19).
- **VFX started twice / interrupted**: `castVfxLayer.ts` keys its local elapsed clock by the active `(entityId, direction)` pair from `SpellState.pending`; a new `pending` value resets the clock, so an interrupted animation cannot leave stale beam/burst meshes visible — the next tick's `castVfxState` call always reflects the current `pending`/`history` pair, and clearing `pending` without a new one hides the layer.
- **CSS2DRenderer absence in test environments**: `nameLabels.ts`'s factory is only invoked from `EntityLayer.tsx`'s effect (browser/jsdom with a DOM), never from the pure `isLabelVisible` function, so Property 10's tests exercise the pure rule without constructing a renderer.
- **Design token drift**: Requirement 14.1/14.2's scans fail the test suite (not the build) if a second color/size/spacing source or a stray hex literal appears outside `tokens.ts`, surfacing the regression immediately rather than at runtime.

## Testing Strategy

**Unit tests** cover fixed, non-generative checks: steering-file content (1.2–1.5), Design_Tokens exact tables (2.1–2.4, 2.6–2.8), Panel/button CSS presence (3.1–3.4, 3.6, 4.1–4.6), Title_Plaque/Grimoire/Altar layout and empty-state (5.1, 5.2, 6.1, 6.7, 7.1, 7.3, 7.5), `ROOM_TINT_MAP`'s "no findings" case (10.2), vignette pointer-events (13.3), the token/hex-literal/contrast scans (14.1–14.3), and the four scope/process constraints verified by existing tooling (`pnpm run lint:boundaries`, `pnpm run lint:length`, `tsc --noEmit`, `pnpm test`, `pnpm run build`) rather than new test code (15.1, 15.4, 15.6–15.10).

**Property tests** (fast-check, ≥100 iterations each, tagged `**Feature: necro-visual-world, Property N: ...**`) cover Properties 1–20 above. Files: `src/design/__tests__/tokens.pbt.test.ts` (Property 1), `src/hud/__tests__/tallyCounters.pbt.test.ts` (Property 2), `src/spells/__tests__/grimoire.pbt.test.ts` (Properties 3–6, extending `spellState`'s existing reducer tests), `src/hud/__tests__/altarCastEnabled.pbt.test.ts` (Property 7), `src/entities/__tests__/scale.pbt.test.ts` (Property 8, extending the existing file), `src/components/dungeon/__tests__/bobReducedMotion.pbt.test.ts` (Property 9), `src/components/dungeon/__tests__/nameLabels.pbt.test.ts` (Property 10), `src/components/dungeon/__tests__/summoningCircle.pbt.test.ts` (Property 11), `src/components/dungeon/__tests__/entityDriverDim.pbt.test.ts` (Property 12), `src/components/dungeon/__tests__/roomTint.pbt.test.ts` (Properties 13–14), `src/components/dungeon/__tests__/castVfx.pbt.test.ts` (Properties 15–18), `src/hud/__tests__/victory.pbt.test.ts` (Property 19), `src/components/dungeon/__tests__/atmosphereDrift.pbt.test.ts` (Property 20).

**Performance budgets.** This feature adds bounded per-frame work (name-label visibility, VFX reducer, tint lookup) and bounded bundle size (new CSS/TS modules, no new runtime dependency). It reuses `necro-visual-polish`'s existing CPU budgets unchanged (Requirement 15.12) and adds:

| Check | Budget | Notes |
|---|---|---|
| App JS + CSS size (all chunks except the `typescript`, `three`, `react-vendor`, and `engine-glue` chunks) | **≤ 320 KB** uncompressed | Current baseline is ~89 KB (`index` 49 KB + `adapter` 10 KB + `DungeonScene` 30 KB); the `engine-glue` chunk (221 KB) is budgeted elsewhere and excluded, and this feature's own new modules target a **+40 KB** uncompressed ceiling, so the 320 KB ceiling leaves headroom. Checked in `src/perf/__tests__/bundleSize.perf.test.ts` by reading `dist/assets/*.js`/`*.css` sizes after `vite build`. |
| One Frame_Loop tick with Cast_VFX, Name_Labels, and Room_Tint active, Large_Layout | **18 ms** per tick | Extends `necro-visual-polish`'s 16 ms budget (`frameTick.perf.test.ts`) by 2 ms for the added pure lookups; CPU only. |
| 60 FPS target unchanged | **≥ 30 FPS**, 300 rooms | Carried from `necro-compiler-game`'s existing budget; no regression expected since all new per-frame work is O(1) lookups driven through the existing tick registry. |

Both new perf tests follow the existing pattern in `src/perf/__tests__/`: one warm-up run, median of five measured runs with `performance.now()` for the tick budget; a single `statSync` read for the bundle-size check (deterministic, no iteration needed).
