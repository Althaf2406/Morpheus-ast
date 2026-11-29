# Design Document

## Overview

This design gives the InfraShield_App the "Grid Control Room" look: a Steering_File written first, a token-driven design system (`design/tokens.ts`), bundled industrial type, steel Panels, physical Controls (Fault_Selector, Guarded_Switch, Push_Buttons, LEDs), instrument Readouts (Gauge, Segment_Readout, Annunciator, Counters, Alarm_Log), a restyle of every existing surface, and a Three.js night-city Scene whose fault/cascade/patch/rollback sequences are driven by a pure Phase_Reducer. It fully replaces the "Cyber City" look (neon cyan/steel-healthy/amber-affected) described in `chaos-engineering-sre.md`; that file is left for data-boundary and code-style rules and gets a superseded-notice pointing at the new Steering_File. Fault, patch, rollback, bugfix, and load logic is untouched; `packages/morpheus-ast-core/` is untouched. All work stays inside `apps/infrashield-chaos/` and `.kiro/steering/`.

Implementation order follows the Requirement 1 Introduction: (1) Steering_File; (2) tokens/fonts/panels/controls/readouts; (3) restyle of existing surfaces; (4) Scene including the Phase_Reducer; (5) final layout/lint/typecheck/test/build pass.

The plan reuses existing seams rather than rewriting them:

- **Design_Tokens** is a new pure module, `src/design/tokens.ts`, that every restyled component and every Scene module imports instead of today's inline `React.CSSProperties` literals (e.g. `FaultTypeSelect.tsx`'s `SELECT_STYLE`, `faultTypes.ts`'s `COLOR_FAULTED`/`COLOR_AFFECTED`/`COLOR_HEALTHY`).
- **Controls** replace today's plain `<select>`/`<button>` (`FaultTypeSelect.tsx`, `InjectFaultButton.tsx`, `FaultToolbar.tsx`) with `FaultSelector.tsx`, `GuardedSwitch.tsx`, `PushButton.tsx`, `Led.tsx`, each a thin presentational wrapper over a pure state/mapping module (`guardedSwitchMachine.ts`, `faultSelectorNav.ts`).
- **Readouts** replace `BlastRadiusCard.tsx`'s existing numeric display and `SecurityFindingsCard.tsx`'s list with `Gauge.tsx`/`gaugeMath.ts`, `Annunciator.tsx`, `AlarmLog.tsx`, keeping the same adapter-sourced props (`CyberCityLayout`, `SREDashboardData`, `Finding`).
- **Scene** keeps `useCityRenderer`, `useCityPositions`, `frameCamera`, `useBuildingPicking`, `instancePose.ts` unchanged. New sibling modules (`nightCity.ts`, `windowGrid.ts`, `roadPulses.ts`, `phaseReducer.ts`, `beacon.ts`, `groundRing.ts`, `strobe.ts`, `idleDrift.ts`) replace `faultTypes.ts`/`faultObjects.ts`/`faultTick.ts`'s look (not their event hooks: `onCascadeReveal`, `registerTick` keep their shapes) and are wired into `CyberCityScene.tsx` exactly as `FaultOverlay`/`BuildingHighlights` are today.
- **Surface restyle** (Load_Dialog, Inspector, Tour, WebGL_Fallback, Mobile_Sheet, Chrome_Buttons) changes only the `style`/CSS objects and wrapping markup (adding `Panel`, `IdTag`) of existing components; props, callbacks, and `aria-*`/`data-testid` attributes are preserved so existing behavioral tests keep passing once their styling assertions are updated (Requirement 8.7, 14.11).

## Architecture

```
src/design/
 ├─ tokens.ts              (Design_Tokens: PALETTE, TYPE_SCALE, RADIUS, CSS_VARS, applyCssVars)
 ├─ fonts.ts               (@fontsource side-effect imports; FONT_FAMILIES constants)
 ├─ typography.css         (Barlow Condensed / IBM Plex Mono / IBM Plex Sans rules, generic fallbacks only)
 ├─ panel.css              (.is-panel: board surface, rail border, screw heads, ID tag strip, hazard trim)
 └─ contrast.ts            (pure contrastRatio(fg, hex): number — used by the contrast test, not by UI)

src/design/components/
 ├─ Panel.tsx               (new: <Panel idTag="PNL-02 // FAULT CONSOLE" hazard?> wrapper)
 ├─ IdTag.tsx               (new: pure formatIdTag(n, name) + rendering)
 ├─ FaultSelector.tsx       (new: 4-position segmented control, wraps faultSelectorNav.ts)
 ├─ faultSelectorNav.ts     (new, pure: nextSelectorIndex(current, key, length))
 ├─ GuardedSwitch.tsx       (new: Inject Fault control, wraps guardedSwitchMachine.ts)
 ├─ guardedSwitchMachine.ts (new, pure: guardedSwitchReducer(state, action))
 ├─ PushButton.tsx          (new: Apply Patch / Rollback illuminated buttons)
 ├─ Led.tsx                 (new: ledClassName(state, reducedMotion))
 ├─ Gauge.tsx               (new: analog needle + Segment_Readout)
 ├─ gaugeMath.ts            (new, pure: clampGauge(value), needleAngle(clamped))
 ├─ Annunciator.tsx         (new: lamp grid)
 ├─ AlarmLog.tsx            (new: monospace finding lines)
 └─ alarmLogFormat.ts       (new, pure: formatAlarmLine(finding), severityTagClass(severity))

src/components/city/ (restyled in place, same filenames where logic is unchanged)
 ├─ FaultTypeSelect.tsx      (now renders FaultSelector; same Props/onChange contract)
 ├─ InjectFaultButton.tsx    (now renders GuardedSwitch; same Props/onInject/onReset contract)
 ├─ nightCity.ts             (new: Building block geometry/material built from tokens)
 ├─ windowGrid.ts            (new, pure: windowCells(buildingId, complexity) — deterministic seed)
 ├─ roadPulses.ts            (new: capped instanced light-pulse system, MAX_PULSES constant)
 ├─ phaseReducer.ts          (new, pure: phaseState(phase, elapsedMs, affectedOrder, reducedMotion))
 ├─ beacon.ts                (new: rotating roof beacon mesh, driven by phaseReducer output)
 ├─ groundRing.ts            (new: one-shot red ring pulse)
 ├─ strobe.ts                (new: screen-edge strobe overlay, driven by phaseReducer output)
 ├─ idleDrift.ts             (new, pure: isIdleDriftActive(lastInteractionMs, nowMs, reducedMotion))
 ├─ selectionMarker.ts       (new: ground marker mesh, show/hide by selectedId)
 ├─ buildingTag.ts           (new, pure: buildingTagText(node) — name/file:line/complexity strings)
 └─ CyberCityScene.tsx       (restyled; wires the above the same way FaultOverlay is wired today)

src/components/panels/ (restyled)
 ├─ BlastRadiusCard.tsx      (now renders Gauge instead of its own number display)
 ├─ SecurityFindingsCard.tsx (now renders AlarmLog)
 ├─ InspectorPanel.tsx, InspectorDock.tsx, BottomSheet.tsx, ... (wrapped in Panel, restyled only)

src/components/load/LoadDialog.tsx, src/tour/TourOverlay.tsx,
src/components/city/FallbackView.tsx, chrome icon buttons (restyled, wrapped in Panel/IdTag/PushButton)
```

### Component size budget

Every new/edited file stays at or under the enforced 150-line limit (`scripts/check-file-length.mjs`, Requirement 15.6). The existing codebase's median file size (~60–100 lines) is the target. Pure logic modules (`faultSelectorNav.ts`, `guardedSwitchMachine.ts`, `gaugeMath.ts`, `windowGrid.ts`, `phaseReducer.ts`, `idleDrift.ts`, `alarmLogFormat.ts`, `contrast.ts`) are kept under ~80 lines by holding one reducer/pure-function family each, following the shape `faultTypes.ts`/`faultTick.ts` already use (constants, then one or two exported pure functions). `phaseReducer.ts`, the largest, stays under 150 lines by delegating the per-phase timing tables to a small `phaseTimings.ts` constants module if it would otherwise grow past the limit.

## Components and Interfaces

### Design_Tokens (`src/design/tokens.ts`)

```typescript
export const PALETTE = {
  night: "#0b0d0c", board: "#15181a", rail: "#2b3133",
  label: "#e9e4d4", muted: "#9a9a8c", sodium: "#ffa83a",
  safe: "#2fbf71", caution: "#ffd21f", danger: "#e5242b",
  info: "#3b82c4", phosphor: "#9cff8a",
} as const;

export type PaletteKey = keyof typeof PALETTE;

export const TYPE_SCALE = [11, 12, 14, 16, 22, 32, 56] as const;
export const PANEL_RADIUS_PX = 0;
export const MAX_RADIUS_PX = 2;
export const LARGE_TEXT_PX = 22;

export const CSS_VARS: Readonly<Record<string, string>> =
  Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [`--is-${k}`, v]));

/** Applies CSS_VARS to document.documentElement; called once from App.tsx on mount. */
export function applyCssVars(root: CSSStyleDeclaration): void {
  for (const [name, value] of Object.entries(CSS_VARS)) root.setProperty(name, value);
}
```

Every other module — Scene materials, `Gauge.tsx`'s needle color, `Led.tsx`'s lamp colors — imports `PALETTE` (for Three.js `THREE.Color` construction, which needs the raw hex) or reads the `--is-*` CSS variable (for DOM/CSS). No module defines a second color table (Requirement 2.5, 14.1); the hex-literal scan (`src/design/__tests__/noHexLiterals.test.ts`) walks `src/` the same way `check-file-length.mjs` walks the repo and fails if a `/#[0-9a-fA-F]{3,8}\b/` literal appears outside `tokens.ts`.

### Fonts (`src/design/fonts.ts`, `typography.css`)

```typescript
import "@fontsource/barlow-condensed/600.css";
import "@fontsource/barlow-condensed/700.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-sans/400.css";

export const FONT_LABEL = "'Barlow Condensed', sans-serif";
export const FONT_MONO  = "'IBM Plex Mono', monospace";
export const FONT_PROSE = "'IBM Plex Sans', serif";
```

`typography.css` declares `.is-label`/`.is-heading` (`font-family: var(--is-font-label); text-transform: uppercase; font-weight: 600|700`), `.is-mono` (`font-family: var(--is-font-mono); font-variant-numeric: tabular-nums`), and `.is-prose` (`font-family: var(--is-font-prose)`). `fonts.ts` is imported once from `App.tsx`, mirroring how `index.css`/`touch.css` are already imported today. A unit test (`src/design/__tests__/fontBundle.test.ts`) reads `fonts.ts` and `typography.css` as text and fails if either contains `http`/`https` (a CDN reference) or the case-insensitive strings `inter`, `roboto`, `arial`, or `system-ui` (Requirements 3.6, 3.7, 14.10).

### Panel / IdTag (`src/design/components/Panel.tsx`, `IdTag.tsx`, `panel.css`)

```typescript
export interface PanelProps {
  readonly idTag: string;       // e.g. "PNL-02 // FAULT CONSOLE"
  readonly hazard?: boolean;    // hazard-stripe trim; only the Fault_Console passes true
  readonly children: React.ReactNode;
}
export function Panel({ idTag, hazard = false, children }: PanelProps): JSX.Element;

export function formatIdTag(panelNumber: number, name: string): string {
  return `PNL-${String(panelNumber).padStart(2, "0")} // ${name.toUpperCase()}`;
}
```

`panel.css`'s `.is-panel` sets `background: var(--is-board); border: 1px solid var(--is-rail); border-radius: 0` and draws the four corner screw heads via `.is-panel::before`/`::after` `radial-gradient` corner dots (no image assets), matching `necro-visual-world`'s rivet technique but square-cornered. `.is-panel__id-tag` is the engraved strip (`background: var(--is-night); color: var(--is-caution)`). `.is-panel--hazard::before` adds a repeating diagonal-stripe `background-image` using `--is-caution`/`--is-night` only on the instance that sets `hazard`. No `backdrop-filter`, `filter: blur`, or `box-shadow` elevation rule exists anywhere in `panel.css` (Requirement 4.6); glow (`box-shadow: 0 0 … var(--is-caution)`) is declared only in `Led.tsx`'s CSS class (Requirement 4.7).

### FaultSelector / faultSelectorNav (`src/design/components/FaultSelector.tsx`, `faultSelectorNav.ts`)

```typescript
export type NavKey = "ArrowLeft" | "ArrowUp" | "ArrowRight" | "ArrowDown" | "Home" | "End";

/** Pure: computes the next index for a bounded, non-wrapping segmented control. */
export function nextSelectorIndex(current: number, key: NavKey, length: number): number {
  switch (key) {
    case "ArrowLeft": case "ArrowUp":   return Math.max(0, current - 1);
    case "ArrowRight": case "ArrowDown": return Math.min(length - 1, current + 1);
    case "Home": return 0;
    case "End":  return length - 1;
  }
}
```

`FaultSelector.tsx` keeps `FaultTypeSelect`'s existing `{ value, onChange }` Props shape, renders the four `FAULT_TYPES` as `role="radiogroup"` segmented buttons, and maps `onKeyDown` through `nextSelectorIndex`, calling `onChange(FAULT_TYPES[nextIndex])` when the index changes.

### GuardedSwitch / guardedSwitchMachine (`src/design/components/GuardedSwitch.tsx`, `guardedSwitchMachine.ts`)

```typescript
export type GuardState = "closed" | "armed" | "fired";
export type GuardAction = "ACTIVATE" | "ESCAPE" | "COMPLETE";

/** Pure transition table. Total: every (state, action) pair is defined. */
export function guardedSwitchReducer(state: GuardState, action: GuardAction): GuardState {
  if (action === "ESCAPE") return state === "armed" ? "closed" : state;
  if (action === "COMPLETE") return "closed";
  // ACTIVATE
  if (state === "closed") return "armed";
  if (state === "armed")  return "fired";
  return state; // fired ignores further ACTIVATE until COMPLETE
}
```

`GuardedSwitch.tsx` keeps `InjectFaultButton`'s `{ isActive, onInject, onReset }`-shaped Props (renamed internally but Requirement 8.7 is only about the *restyled surfaces* in Requirement 8, not this new control's own Props; `FaultToolbar.tsx`'s call site is updated once). It holds local `GuardState` via `useReducer(guardedSwitchReducer, "closed")`; `onClick`/`Enter` dispatch `"ACTIVATE"`, calling the real `onInject` exactly when the reducer transitions into `"fired"`; `Esc` dispatches `"ESCAPE"`; the existing fault-injection-complete signal (the `isActive` prop flipping `false`, already wired by `useCityController`) dispatches `"COMPLETE"`. Safety-cover CSS (`transform: rotateX(...)`) is suppressed under `reducedMotion` by rendering the armed/closed end-states directly instead of transitioning (Requirement 5.14).

### PushButton / Led (`src/design/components/PushButton.tsx`, `Led.tsx`)

```typescript
export type LedState = "off" | "steady" | "blinking";
export function ledClassName(state: LedState, reducedMotion: boolean): string {
  if (state === "blinking" && reducedMotion) return "is-led is-led--steady";
  return `is-led is-led--${state}`;
}
```

`PushButton.tsx` takes `{ kind: "patch" | "rollback"; label; onClick; disabled? }` and applies `.is-btn--safe` (patch, `--is-safe`) or `.is-btn--caution` (rollback, `--is-caution`); both set `min-width/min-height: 44px` and a `:focus-visible` ring in `--is-caution` shared with `FaultSelector`/`GuardedSwitch` via one `.is-control:focus-visible` rule (Requirement 5.13).

### Gauge / gaugeMath (`src/design/components/Gauge.tsx`, `gaugeMath.ts`)

```typescript
export const GAUGE_MIN_ANGLE_DEG = -120;
export const GAUGE_MAX_ANGLE_DEG = 120;

/** Pure: clamps to [0, 100]; non-finite input (NaN, ±Infinity) maps to 0. */
export function clampGauge(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, value));
}

/** Pure: linear map from a clamped [0,100] value to a needle angle. */
export function needleAngle(clamped: number): number {
  const t = clamped / 100;
  return GAUGE_MIN_ANGLE_DEG + t * (GAUGE_MAX_ANGLE_DEG - GAUGE_MIN_ANGLE_DEG);
}
```

`Gauge.tsx` renders the needle at `rotate(${needleAngle(clampGauge(value))}deg)` and a `Segment_Readout` span (`font: 56px var(--is-font-mono); color: var(--is-phosphor)`) showing `Math.round(clampGauge(value))`, reusing `BlastRadiusCard.tsx`'s existing `activeBlastRadius` data without changing its shape.

### Annunciator (`src/design/components/Annunciator.tsx`)

```typescript
export interface LampSpec { readonly id: string; readonly label: string; readonly kind: "target" | "affected"; }
export interface AnnunciatorProps {
  readonly lamps: readonly LampSpec[]; // already in Reveal_Order, target first
  readonly litIds: ReadonlySet<string>; // which lamps are currently lit (drives the cascade reveal)
}
```

Renders one `.is-lamp` cell per `lamps` entry in array order (so DOM order equals Reveal_Order, satisfying Requirement 6.8/14.8 directly); `kind === "target"` lamps use `--is-danger`, `"affected"` use `--is-caution`, both only when `litIds.has(id)` — unlit lamps render dim/off. The `lamps` array and `litIds` set are derived in `CyberCityScene.tsx`/`BlastRadiusCard.tsx` from `phaseReducer`'s output (see Phase_Reducer below), so the Annunciator never computes cascade timing itself.

### AlarmLog / alarmLogFormat (`src/design/components/AlarmLog.tsx`, `alarmLogFormat.ts`)

```typescript
export function formatAlarmLine(f: {
  readonly time: string; readonly severity: Finding["severity"];
  readonly functionName: string; readonly fileLocation: string;
}): string {
  return `${f.time}  [${f.severity}]  ${f.functionName}  ${f.fileLocation}`;
}
export function severityTagBorderColor(severity: Finding["severity"]): "danger" | "caution" {
  return severity === "HIGH" || severity === "CRITICAL" ? "danger" : "caution";
}
```

`AlarmLog.tsx` renders `formatAlarmLine` per finding in `.is-mono` lines, the severity tag as `.is-tag` (`color: var(--is-label); background: var(--is-board); border: 1px solid var(--is-${severityTagBorderColor(severity)})`), and one empty-state line (`"NO ACTIVE FINDINGS"`) when `findings.length === 0` (Requirement 6.12).

### Phase_Reducer (`src/components/city/phaseReducer.ts`)

```typescript
export type AnimationPhase = "idle" | "fault" | "patch" | "rollback";

export interface PhaseState {
  readonly targetLit: boolean;        // false once target lights are cut (fault) / true once relit (patch)
  readonly beaconOn: boolean;
  readonly groundRingProgress: number; // 0..1, one-shot
  readonly litAffectedIds: readonly string[]; // ordered subset of affectedOrder, Reveal_Order
  readonly strobeProgress: number;     // 0..1, one-shot, fault only
}

export const PHASE_DURATION_MS: Readonly<Record<AnimationPhase, number>> = {
  idle: 0, fault: 1800, patch: 1800, rollback: 1800,
};

/** Pure, deterministic. elapsedMs is clamped to [0, duration] before computing. */
export function phaseState(
  phase: AnimationPhase,
  elapsedMs: number,
  affectedOrder: readonly string[],
  reducedMotion: boolean,
): PhaseState;
```

`phaseState` clamps `elapsedMs` into `[0, PHASE_DURATION_MS[phase]]`, and when `reducedMotion` is true it always evaluates at the clamped duration (the final state), regardless of the raw `elapsedMs` passed in (Requirement 12.6). For `"fault"`, the first `STEP_MS` (duration / (affectedOrder.length + 1)) window cuts the target's lights and starts the beacon/ring/strobe one-shots; each subsequent `STEP_MS` window appends the next id of `affectedOrder` to `litAffectedIds`, so the target step always precedes every affected step and affected ids appear in `affectedOrder`'s order (Requirement 12.3). `"rollback"` is implemented as `phaseState("rollback", t, order, reduced) === phaseState("patch", PHASE_DURATION_MS.patch - t, order, reduced)` — literally delegating to the patch computation with reversed elapsed time, which is how Requirement 12.7/11.4 is satisfied by construction rather than by a parallel implementation. `CyberCityScene.tsx` drives one `elapsedMs` clock per active phase (reset on phase change) through the existing `registerTick`, and both `beacon.ts`/`groundRing.ts`/`roadPulses.ts`'s styling and `Annunciator`'s `litIds` read the same `phaseState(...).litAffectedIds` (Requirement 12.8, no second cascade-timing implementation).

### Night City Scene modules

- `nightCity.ts`: builds the Building `InstancedMesh` (dark concrete color/material from `PALETTE.night`/`PALETTE.board`-derived tones) and the asphalt ground plane with faint road-marking decals, replacing `COLOR_HEALTHY`'s cyan look; height continues to come from the existing `buildingHeight(complexity)` (Requirement 9.1 — unchanged formula, restyled material).
- `windowGrid.ts`: `export function windowCells(buildingId: string, cellCount: number): readonly boolean[]` — a seeded pure function (hash of `buildingId` drives a deterministic bit pattern), consumed by an emissive grid shader's instanced attribute buffer; calling it twice with the same `buildingId`/`cellCount` returns the identical array (Requirement 9.3).
- `roadPulses.ts`: `export const MAX_ROAD_PULSES = 64;` and a pulse-instance pool capped at that constant regardless of edge count, reusing `instancePose.ts`'s `setBoxPose` the way `faultTick.ts` already does (Requirement 9.6, 9.7); Buildings/Roads keep one `InstancedMesh` each, so draw-call count stays O(1) in node/edge count (Requirement 9.8).
- `beacon.ts`, `groundRing.ts`, `strobe.ts`: each a `create*(scene) → { tick(phaseState), dispose }` factory consuming `PhaseState` fields (`beaconOn`, `groundRingProgress`, `strobeProgress`) — no independent timing logic.
- `idleDrift.ts`: `export function isIdleDriftActive(lastInteractionMs: number, nowMs: number, reducedMotion: boolean): boolean { return !reducedMotion && nowMs - lastInteractionMs >= 10_000; }` — pure, consumed by `CyberCityScene.tsx`'s existing `useBuildingPicking` interaction callback (which already fires on hover/select) to update `lastInteractionMs`.
- `selectionMarker.ts`, `buildingTag.ts`: `buildingTagText(node) → { nameText; locationText; complexityText }` is pure; `selectionMarker`'s mesh visibility/position is `selectedId == null ? hidden : positions.get(selectedId)`, mirroring `BuildingHighlights.tsx`'s existing selection-prop pattern.

### Surface restyle

Each existing surface keeps its current component boundary and Props:

| Surface | File(s) | Change |
|---|---|---|
| Load_Dialog | `components/load/LoadDialog.tsx` | wrap content in `<Panel idTag={formatIdTag(1,"LOAD REPOSITORY")}>`; `GitHubTab`/`PasteTab`/`UploadTab` controls restyled via `Controls` CSS, same props |
| Inspector | `components/panels/InspectorPanel.tsx`, `InspectorDock.tsx` | `<Panel idTag="PNL-04 // INSPECTOR">`; `InspectorDiff` findings rendered through `alarmLogFormat` styling |
| Tour | `tour/TourOverlay.tsx`, `tour/TourChrome.tsx` | cards wrapped in `Panel`; nav buttons become `PushButton` |
| WebGL_Fallback | `components/city/FallbackView.tsx` | `<Panel idTag="PNL-05 // FALLBACK">`; existing stats rendered as `Counters` |
| Mobile_Sheet | `components/panels/BottomSheet.tsx` | `<Panel idTag="PNL-06 // RACK" >`-styled sheet; drag handle in `--is-rail` |
| Chrome_Buttons | tour replay / hub link / world switch / mute toggle buttons | square `.is-chrome-btn` (44px, `--is-rail` border, `--is-caution` focus ring) |

No `Props` interface, callback signature, `aria-label`, `role`, or `data-testid` changes in this pass; only `style`/class usage inside each render changes, so the existing behavioral tests (`panels.test.tsx`, `wiring.test.tsx`, `inspector.test.tsx`, etc.) continue to exercise the same contracts and only their color/font/class assertions are updated (Requirement 8.7, 14.11).

## Data Models

No persisted or wire data model changes. Every new type is either a static token table or a value derived in-memory from existing adapter data (`CyberCityLayout`, `SREDashboardData`, `Finding`) or from local UI state (`GuardState`, elapsed-time clocks):

```typescript
// design/tokens.ts — static
type PaletteKey = keyof typeof PALETTE; // 11 fixed keys

// design/components/guardedSwitchMachine.ts — local UI state only
type GuardState = "closed" | "armed" | "fired";

// design/components/gaugeMath.ts — derived each render from CyberCityLayout.activeBlastRadius
// (no new field on CyberCityLayout)

// components/city/phaseReducer.ts — derived each tick from the existing fault/patch/rollback
// event stream (CyberCityLayout.activeFault / activeBlastRadius.cascadePath) plus a local clock;
// PhaseState is never persisted and carries no adapter data of its own
```

`CityNode`, `CityEdge`, `CyberCityLayout`, `SREDashboardData`, `Finding` (`adapter/types.ts`, `components/panels/SecurityFindingsCard.tsx`) are read, not modified.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — a formal statement of what the system should do, bridging human-readable specs and machine-verifiable guarantees.*

### Property 1: CSS variables mirror Design_Tokens

For any key/value pair in the Design_Tokens `PALETTE`, the generated `CSS_VARS` entry for that key SHALL encode the same hex value as the TypeScript source.

**Validates: Requirements 2.4**

### Property 2: ID tag formatting

For any panel number from 0 to 99 and any non-empty name string, `formatIdTag` SHALL return a string matching `PNL-NN // NAME` where `NN` is the number zero-padded to two digits and `NAME` is the input uppercased.

**Validates: Requirements 4.3**

### Property 3: Fault_Selector navigation is bounded and non-wrapping

For any current index in `[0, length)`, any navigation key, and any `length` of 4, `nextSelectorIndex` SHALL return an index within `[0, length)`, SHALL decrease by exactly one on ArrowLeft/ArrowUp except clamping at 0, SHALL increase by exactly one on ArrowRight/ArrowDown except clamping at `length - 1`, and SHALL return `0` on Home and `length - 1` on End.

**Validates: Requirements 5.2, 5.3, 5.4, 14.6**

### Property 4: Guarded_Switch state machine is total and matches the transition table

For any `GuardState` and any `GuardAction`, `guardedSwitchReducer` SHALL return a defined `GuardState`, SHALL transition `closed --ACTIVATE--> armed --ACTIVATE--> fired`, SHALL transition `armed --ESCAPE--> closed` without changing any other state on `ESCAPE`, and SHALL transition any state `--COMPLETE--> closed`.

**Validates: Requirements 5.5, 5.6, 5.7, 5.8, 5.9, 14.5**

### Property 5: Reduced motion suppresses LED blink and the safety-cover hinge

For any `LedState` and any `GuardState`, when Reduced_Motion is active, `ledClassName` SHALL never return the `"blinking"` class, and the rendered Guarded_Switch cover SHALL show the end position for the current `GuardState` with no hinge transition class.

**Validates: Requirements 5.14**

### Property 6: Gauge clamps and maps linearly, with non-finite input defined as zero

For any number, `clampGauge` SHALL return a value in `[0, 100]`, and for any non-finite number (`NaN`, `Infinity`, `-Infinity`) SHALL return `0`; for any two clamped values `a < b`, `needleAngle(a) < needleAngle(b)` SHALL hold, and `needleAngle(0)`/`needleAngle(100)` SHALL equal `GAUGE_MIN_ANGLE_DEG`/`GAUGE_MAX_ANGLE_DEG`.

**Validates: Requirements 6.2, 6.3, 6.4, 14.7**

### Property 7: Annunciator renders exactly the target-and-affected lamp set, colored by kind, in Reveal_Order

For any target id and any list of affected ids (the Reveal_Order), the Annunciator SHALL render exactly one lamp per id in the union of `{target} ∪ affected`, SHALL render the target's lamp with the danger color and each affected lamp with the caution color, and the DOM order of rendered lamps SHALL equal `[target, ...affected]`.

**Validates: Requirements 6.6, 6.7, 6.8, 14.8**

### Property 8: Alarm log lines contain all four required fields and tag color follows severity

For any finding with a time, severity, function name, and file:line, `formatAlarmLine` SHALL return a single-line string containing the time, the severity, the function name, and the file:line, and `severityTagBorderColor` SHALL return `"danger"` for HIGH/CRITICAL severities and `"caution"` for all others.

**Validates: Requirements 6.10, 6.11**

### Property 9: Window lighting is deterministic per building

For any building id and any cell count, calling `windowCells` twice with the same arguments SHALL return arrays that are element-wise equal.

**Validates: Requirements 9.3**

### Property 10: Road pulses never exceed the fixed cap

For any number of roads from 0 to an arbitrarily large count, the number of concurrently active road-pulse instances produced by `roadPulses` SHALL never exceed `MAX_ROAD_PULSES`.

**Validates: Requirements 9.6, 9.7**

### Property 11: Draw call count for Buildings and Roads is independent of node/edge count

For any two node/edge counts, the number of draw calls issued to render Buildings and Roads SHALL be equal between the two counts (both render through one `InstancedMesh` each).

**Validates: Requirements 9.8**

### Property 12: Phase_Reducer is a pure, deterministic function

For any `AnimationPhase`, elapsed time, affected-id order, and Reduced_Motion value, two calls to `phaseState` with identical arguments SHALL return deep-equal results.

**Validates: Requirements 12.1, 12.2**

### Property 13: Target step precedes every affected step, in Reveal_Order

For any non-empty affected-id order, the elapsed time at which the fault phase's `litAffectedIds` first includes an id SHALL be, for every id, greater than or equal to the elapsed time at which `targetLit` first becomes `false`, and for any two affected ids, the one earlier in the Reveal_Order SHALL become lit at an elapsed time less than or equal to the one later in the Reveal_Order.

**Validates: Requirements 12.3, 12.8**

### Property 14: Elapsed time 0 yields the start state; elapsed time at or beyond duration yields the final state

For any phase (not idle) and any affected-id order with Reduced_Motion false, `phaseState(phase, 0, order, false)` SHALL equal the documented start state for that phase, and for any two elapsed times both greater than or equal to `PHASE_DURATION_MS[phase]`, `phaseState` SHALL return deep-equal results for that phase.

**Validates: Requirements 12.4, 12.5**

### Property 15: Reduced motion always yields the final state

For any phase, affected-id order, and two distinct elapsed times, when Reduced_Motion is active `phaseState` SHALL return deep-equal results for both elapsed times, equal to the phase's final state.

**Validates: Requirements 12.6**

### Property 16: Rollback is the time-reverse of patch

For any elapsed time `t` in `[0, PHASE_DURATION_MS.patch]` and any affected-id order, `phaseState("rollback", t, order, false)` SHALL deep-equal `phaseState("patch", PHASE_DURATION_MS.patch - t, order, false)`.

**Validates: Requirements 11.4, 12.7**

### Property 17: Affected roads equal exactly the roads incident to an affected building

For any set of city nodes and edges and any subset of node ids marked affected, the set of roads rendered in the caution color SHALL equal exactly the set of edges whose source or target id is in the affected subset.

**Validates: Requirements 10.5**

### Property 18: Annunciator lit set matches the Scene's affected set at every elapsed time

For any phase, elapsed time, and affected-id order, the Annunciator's lit lamp ids (excluding the target) SHALL equal `phaseState(...).litAffectedIds` as a set.

**Validates: Requirements 10.6, 12.8**

### Property 19: Building_Tag text contains the function's name, file:line, and complexity

For any city node, `buildingTagText` SHALL return a `nameText` containing the node's name, a `locationText` containing the node's `filePath`, and a `complexityText` containing the node's complexity value as a string.

**Validates: Requirements 13.1, 13.2**

### Property 20: Selection_Marker tracks the selected id exactly

For any selected id or `null`, and any set of node positions, the Selection_Marker SHALL be visible and positioned at the selected node's position when the selected id is non-null and present in the position map, and SHALL be hidden when the selected id is `null`.

**Validates: Requirements 13.3, 13.4**

### Property 21: Idle drift is active iff 10 seconds have elapsed since the last interaction and motion is not reduced

For any last-interaction time, any query time at or after it, and any Reduced_Motion value, `isIdleDriftActive` SHALL return `true` if and only if Reduced_Motion is `false` and the query time minus the last-interaction time is at least 10000 milliseconds.

**Validates: Requirements 13.5, 13.6, 13.7**

### Property 22: Contrast ratio is symmetric and bounded below by 1

For any two colors, `contrastRatio(a, b)` SHALL equal `contrastRatio(b, a)`, and SHALL be greater than or equal to `1`.

**Validates: Requirements 14.3**

## Error Handling

- **Non-finite Gauge input**: `clampGauge` maps `NaN`/`±Infinity` to `0` rather than propagating `NaN` into `needleAngle` or the Segment_Readout, so a malformed `activeBlastRadius` score never rotates the needle off-scale or renders `"NaN"` (Property 6).
- **Guarded_Switch double-activation**: the `"fired"` state ignores further `ACTIVATE` actions (Property 4), so a repeated click/Enter while the real fault injection is in flight cannot invoke `onInject` twice; `onReset`/`COMPLETE` is the only path back to `"closed"`.
- **Empty affected-id order**: `phaseState` with an empty `affectedOrder` still defines the target step and produces an empty `litAffectedIds`, so a fault with no cascade (isolated function) renders the target beacon/ring/strobe without an Annunciator lamp beyond the target lamp.
- **Unknown finding severity**: `severityTagBorderColor` only special-cases `HIGH`/`CRITICAL`; any other `Finding["severity"]` value falls through to `"caution"` rather than throwing, matching the existing `severityColor` switch's exhaustive-by-type guarantee from `adapter/types.ts`.
- **Selected id not present in the position map**: `selectionMarker` treats a selected id missing from `positions` (e.g. a stale id after a repository reload) the same as `null` — hidden — rather than throwing or rendering at the origin.
- **Reduced-motion flag read failure**: `window.matchMedia` is read once per mount exactly as `CyberCityScene.tsx` already does today; if `matchMedia` is unavailable (as `useIsSmallScreen.ts` already guards for), Reduced_Motion is treated as `false`, the same fallback already in place for the small-screen check.

## Testing Strategy

**Unit/example tests** cover fixed, non-generative checks: Steering_File content and front matter (1.1–1.6), the superseded-notice in `chaos-engineering-sre.md` (1.6), Design_Tokens' exact Palette/type-scale/radius tables (2.1–2.3), the hex-literal and duplicate-token-source scans (2.5, 14.1, 14.2), the font-bundle scan for CDN URLs and forbidden family names (3.6, 3.7, 14.10), Panel screw-heads/ID-tag/hazard-trim/no-blur rendering (4.1, 4.2, 4.4–4.7), Push_Button and LED fixed color/mode mapping (5.10, 5.11), 44px hit targets and the shared focus-ring rule (5.12, 5.13), Segment_Readout/Counters fixed styling (6.5, 6.9), the Alarm_Log empty state (6.12), layout placement and the no-covered-control checks at 1440×900 and 375×812 (7.1–7.7, 14.9), each restyled surface's Panel/ID-tag/Push-Button wrapping (8.1–8.6) with its existing behavior test updated for the new styling (8.7, 14.11), Scene wiring for beacon/ring/strobe/sweep/beacon-off timing hookup (9.4, 9.5, 9.9, 10.1–10.3, 10.7, 11.1–11.3), and the four process/scope constraints verified by existing tooling (`pnpm run lint:boundaries`, `pnpm run lint:length`, `tsc --noEmit`, `pnpm test`, `pnpm run build`) rather than new test code (15.1–15.10, 15.12).

**Property tests** (fast-check, ≥100 iterations each, tagged `**Feature: infrashield-visual-world, Property N: ...**`) cover Properties 1–22 above. Files:

- `src/design/__tests__/tokens.pbt.test.ts` — Property 1
- `src/design/components/__tests__/idTag.pbt.test.ts` — Property 2
- `src/design/components/__tests__/faultSelectorNav.pbt.test.ts` — Property 3
- `src/design/components/__tests__/guardedSwitchMachine.pbt.test.ts` — Property 4
- `src/design/components/__tests__/reducedMotionLed.pbt.test.ts` — Property 5
- `src/design/components/__tests__/gaugeMath.pbt.test.ts` — Property 6
- `src/design/components/__tests__/annunciator.pbt.test.ts` — Property 7
- `src/design/components/__tests__/alarmLogFormat.pbt.test.ts` — Property 8
- `src/components/city/__tests__/windowGrid.pbt.test.ts` — Property 9
- `src/components/city/__tests__/roadPulses.pbt.test.ts` — Property 10
- `src/components/city/__tests__/drawCallBudget.pbt.test.ts` — Property 11 (extends the existing instancing/draw-call test style)
- `src/components/city/__tests__/phaseReducer.pbt.test.ts` — Properties 12, 13, 14, 15, 16
- `src/components/city/__tests__/affectedRoads.pbt.test.ts` — Property 17
- `src/components/city/__tests__/annunciatorSceneSync.pbt.test.ts` — Property 18
- `src/components/city/__tests__/buildingTag.pbt.test.ts` — Property 19
- `src/components/city/__tests__/selectionMarker.pbt.test.ts` — Property 20
- `src/components/city/__tests__/idleDrift.pbt.test.ts` — Property 21
- `src/design/__tests__/contrast.pbt.test.ts` — Property 22

**Contrast checks (Requirement 14.3).** `contrast.ts`'s `contrastRatio` is property-tested generically (Property 22); separately, one fixed example test (`src/design/__tests__/paletteContrast.test.ts`) enumerates the actual foreground/background pairs the app uses (`label`/`muted`/`sodium`/`safe`/`caution`/`phosphor` on `night`/`board`/`rail`) and asserts each meets 4.5:1, plus asserts `danger` and `info` are used only as fills/borders/lamps or as text at `LARGE_TEXT_PX` (22px) or larger, meeting 3:1 — this finite enumeration, not a generated input space, is why it is an example test rather than a property test (matching the PBT decision guide: the palette is fixed, not varying with input).

**Layout checks (Requirement 7.6, 7.7, 14.9).** `src/__tests__/controlOverlap.test.ts` renders the full desktop layout at a 1440×900 JSDOM/`window.resizeTo` viewport and the mobile layout at 375×812, collects every element matching the existing interactive-control selectors (`button`, `[role="radiogroup"] [role="radio"]`, `select`, `[role="tab"]`), and asserts no two controls' `getBoundingClientRect()` rectangles overlap and no non-control element's rectangle contains a control's rectangle — one deterministic check per viewport, not a property (the layout is fixed CSS, not a generated input space), per the PBT decision guide's "Is it cost-effective / does behavior vary with input" tests.

**Performance budgets.** This feature restyles existing instanced rendering and adds bounded per-frame work (`phaseState` lookups, `windowGrid`/`roadPulses` reads) with no new `requestAnimationFrame` loop — all new per-frame work rides the existing `registerTick`. It reuses `infrashield-chaos`'s existing frame-rate, draw-call, and instancing tests unchanged (Requirement 15.9, 15.12) and the existing bundle-size budget; `@fontsource` packages are added as new dependencies, so `vite build` output size is checked against the current baseline with headroom for the bundled font files (woff2, typically a few KB each for the four weight files used).

| Check | Budget | Notes |
|---|---|---|
| Draw calls for Buildings + Roads | unchanged from pre-feature baseline (two `InstancedMesh` draw calls regardless of node/edge count) | Verified by `drawCallBudget.pbt.test.ts` (Property 11) and the existing instancing test. |
| Road pulse instance count | `MAX_ROAD_PULSES` (64) | Verified by `roadPulses.pbt.test.ts` (Property 10). |
| Frame rate | existing `infrashield-chaos` budget, unchanged | Carried from the current test suite; no regression expected since all new per-frame work is O(1) pure-function lookups through the existing tick registry. |
| Bundle size | existing baseline + bundled font files only | Checked via the existing build/size test, extended to allow the four `@fontsource` weight files. |
