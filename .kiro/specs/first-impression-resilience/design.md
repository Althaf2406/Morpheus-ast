# Design Document

## Overview

This feature touches only `apps/infrashield-chaos/`, `apps/necro-compiler-game/` and `site/`. It adds, per App: a Milestone tracker driving a real Loading_Screen, a WebGL probe with a 2D Fallback_View, a context-lost/restored state machine, a Bottom_Sheet for small screens, and Error_Boundary wrapping. It adds Vite `manualChunks` and modulepreload measurement to both Apps, and Lighthouse-basics markup plus `noscript` messages to the Landing_Site and both App `index.html` files. No file under `packages/morpheus-ast-core/` changes, and no new shared package is introduced — the logic is duplicated per App exactly as `src/hud/LoadingScreen.tsx`, `src/engine/useAdapterLoader.ts`, `src/adapter.ts` and `src/tour/` already are today.

Everything below is written once and implemented twice (Infra_App, Necro_App) with the same module names and shapes so the two apps stay easy to compare, following the existing pattern where `src/hud/ErrorPanel.tsx` and `src/engine/useAdapterLoader.ts` are near-identical files in both Apps today.

## Architecture

```
index.html (static Loading_Screen markup + noscript + modulepreload hints)
  └─ main.tsx
       └─ App.tsx
            ├─ useAdapterLoader()        (existing: loading | error | ready)
            │     └─ emits Script_Loaded, Engine_Ready, Sample_Analyzed milestones
            ├─ <LoadingScreen/>          (existing, now driven by milestoneTracker)
            ├─ <ErrorPanel/>             (existing)
            └─ <City/> | <Dungeon/>      (ready state)
                 ├─ <ErrorBoundary region="scene">
                 │     └─ useWebGLMode()  -> "probing" | "3d" | "fallback"
                 │           ├─ <CyberCityScene/> | <DungeonScene/>   (emits Scene_Ready)
                 │           └─ <FallbackView/>                        (emits Scene_Ready)
                 ├─ <ErrorBoundary region="panels">
                 │     └─ <PanelLayout/>  -> desktop panels | <BottomSheet/> (useIsSmallScreen)
                 └─ <ErrorBoundary region="load-dialog">
                       └─ <LoadDialog/>   (existing)
```

The Milestone tracker, the WebGL probe, the context-lost/restored state machine and the Bottom_Sheet state machine are all plain TypeScript modules with no React import (Requirements 1.8, 4.10), mirroring the existing `src/adapter/*.ts` pure-module style. Each is wrapped by a thin React hook per App, mirroring `useAdapterLoader.ts`.

## Components and Interfaces

### 1. Milestone tracker — `src/hud/milestoneTracker.ts` (new, both Apps)

```typescript
export type Milestone = "script-loaded" | "engine-ready" | "sample-analyzed" | "scene-ready";
export const MILESTONE_ORDER: readonly Milestone[] =
  ["script-loaded", "engine-ready", "sample-analyzed", "scene-ready"];

export type TrackerState =
  | { readonly kind: "progress"; readonly reached: number; readonly next: Milestone }
  | { readonly kind: "stalled"; readonly reached: number; readonly stalledOn: Milestone }
  | { readonly kind: "failed"; readonly message: string }
  | { readonly kind: "done" };

export interface MilestoneTracker {
  reach(milestone: Milestone, atMs: number): TrackerState;
  fail(message: string): TrackerState;
  checkStall(nowMs: number): TrackerState;
  readonly state: TrackerState;
}

export function createMilestoneTracker(startMs: number): MilestoneTracker;
export const STALL_TIMEOUT_MS = 15_000;
```

`reach` only advances `reached` when `milestone` is the next in `MILESTONE_ORDER` after the current count (out-of-order or repeated calls are no-ops, keeping the tracker a pure, idempotent-on-repeat state machine). `checkStall` is called from a `setInterval` in the hook, not from inside the tracker, keeping the module free of timers and of React (Requirement 1.3, 1.8). `script-loaded` is reached by the hook immediately on mount (the module has started executing), `engine-ready` after `createEngine()`/adapter construction, `sample-analyzed` after `loadSampleRepository()` resolves, `scene-ready` from the 3D scene's first rendered frame or the Fallback_View's first render (Requirement 3.13).

`src/hud/useMilestoneTracker.ts` (new, both Apps) is the thin hook: owns a `createMilestoneTracker` instance in a ref, re-renders on `reach`/`fail`, and runs the stall-check interval.

### 2. Loading_Screen — `src/hud/LoadingScreen.tsx` (modified, both Apps)

Takes `state: TrackerState` as a prop instead of rendering a fixed string. Renders:
- `kind: "progress"` → Stage_Label naming `next`, Progress_Bar at `reached / 4`.
- `kind: "stalled"` → message naming `stalledOn` and a reload button (`location.reload()`).
- `kind: "failed"` → failure `message` and the CLI_Command (`pnpm run morpheus -- scan .`) in place of the Progress_Bar.
- `kind: "done"` → not rendered; `App.tsx` stops mounting `LoadingScreen` once `scene-ready` is reached, removed via React's normal commit (well under the 500 ms budget since no async work gates it).

`prefersReducedMotion()` (already present in Infra_App's `LoadingScreen.tsx`) continues to gate the pulse animation; Necro_App's `LoadingScreen.tsx` gains the same check to satisfy Requirement 1.7 for both Apps.

The static markup in `index.html` (Requirement 1.1) is a plain `<div id="boot-loading">` block with inline styles matching each App's palette, visible until React hydrates and takes over rendering the live `LoadingScreen`; `main.tsx` removes the static node right before the first `createRoot(...).render(...)` call.

### 3. Faster asset loading — `vite.config.ts` (modified, both Apps)

```typescript
// apps/infrashield-chaos/vite.config.ts
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          three: ["three"],
          "react-vendor": ["react", "react-dom"],
          "engine-glue": ["../../packages/morpheus-ast-core/src/index.ts"],
        },
      },
    },
  },
  test: { environment: "node", globals: true },
});
```

Vite's build already emits `modulepreload` links for an entry's static import graph (Requirement 2.2 is verified, not implemented — see Testing Strategy). `.kiro/specs/first-impression-resilience/bundle-sizes.md` is produced by running `pnpm --filter <app> run build`, gzip-sizing each emitted chunk, and recording before/after tables per App (Requirement 2.3–2.5). No new runtime dependency is added (Requirement 8.7); `rollupOptions` is build-only configuration.

### 4. WebGL probe — `src/engine/webglProbe.ts` (new, both Apps)

```typescript
export type ProbeResult = { readonly ok: true } | { readonly ok: false };

export function probeWebGL(canvas: HTMLCanvasElement = document.createElement("canvas")): ProbeResult {
  try {
    const ctx = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    return ctx === null ? { ok: false } : { ok: true };
  } catch {
    return { ok: false };
  }
}
```

`src/engine/useSceneMode.ts` (new, both Apps) runs `probeWebGL()` once on mount (before the 3D scene mounts, Requirement 3.1) and combines it with the context-lost/restored state machine below into a single `SceneMode`:

```typescript
export type SceneMode = "probing" | "scene-3d" | "fallback" | "fallback-unrestorable";

export function nextSceneMode(current: SceneMode, event: SceneModeEvent): SceneMode;
export type SceneModeEvent =
  | { readonly type: "probe"; readonly result: ProbeResult }
  | { readonly type: "context-lost" }
  | { readonly type: "context-restored" }
  | { readonly type: "restore-timeout" }
  | { readonly type: "boundary-error" };
```

`nextSceneMode` is the pure reducer (no React, testable in node) backing Requirements 3.2, 3.10, 3.11, 3.12 and 5.3 (an error caught by the scene `ErrorBoundary` dispatches `{ type: "boundary-error" }`, which transitions to `"fallback"` exactly like a failed probe). `useSceneMode.ts` wires `canvas.addEventListener("webglcontextlost"/"webglcontextrestored", ...)`, calls `event.preventDefault()` on context-lost (Requirement 3.10), and starts/clears a 5 s `setTimeout` dispatching `restore-timeout` (Requirement 3.12). When `result.ok === false`, the 3D scene module is never imported, so its `three`/rendering chunk is not fetched (Requirement 3.2's "skip loading the 3D rendering chunk" — satisfied by `import("./components/city/CyberCityScene.tsx")` being dynamic and conditioned on `mode === "scene-3d"`).

### 5. Fallback_View — `src/components/city/FallbackView.tsx` / `src/components/dungeon/FallbackView.tsx` (new)

```typescript
interface Props {
  readonly findings: readonly SecurityScanResult[];   // from contracts.ts, via the adapter
  readonly unrestorable: boolean;                      // Requirement 3.12
  readonly onReload: () => void;
}
export function FallbackView({ findings, unrestorable, onReload }: Props);
```

Renders, in order: the `unrestorable` banner with a reload button when set; the Finding_List (`findings.map(renderFindingRow)`, each row showing `severity`, `title` as the rule label, `range.filePath`, `range.startLine` — all from `SecurityScanResult` in `packages/morpheus-ast-core/src/contracts/security.ts`) or the literal text `"No findings"` when `findings.length === 0`; `World_Links` (Infra_App already has none rendered outside `TourChrome`/`SwitchWorldLink` + `HubLink`, reused here unchanged); the CLI_Command with a `navigator.clipboard.writeText(...)` copy button; and the existing `LoadDialog` trigger so the user can still load other source (Requirement 3.9). It receives `findings` from the same adapter call the 3D scene's panels already use (`adapter.getInspectorTelemetry()` / `adapter.getSREDashboard()` both derive from `this.currentFindings` in `AdapterSession`), so Requirement 3.3 holds by construction — no parallel analysis path is added. The findings-to-rows mapping is a pure function, `renderFindingRow(finding: SecurityScanResult): FindingRow`, extracted to `src/components/city/findingRows.ts` so it is unit- and property-testable without mounting React.

`FallbackView` calls the milestone hook's `reach("scene-ready", ...)` in a `useEffect` right after its first paint (Requirement 3.13), the same place the real 3D scene's render-callback already calls it.

### 6. Bottom_Sheet — `src/components/panels/bottomSheetState.ts` + `BottomSheet.tsx` (new, both Apps)

```typescript
export type SheetState =
  | { readonly kind: "peek" }
  | { readonly kind: "expanded"; readonly activeTab: string };

export function nextSheetState(current: SheetState, tappedTab: string): SheetState {
  if (current.kind === "peek") return { kind: "expanded", activeTab: tappedTab };
  if (current.activeTab === tappedTab) return { kind: "peek" };
  return { kind: "expanded", activeTab: tappedTab };
}

export function isSmallScreen(widthPx: number): boolean {
  return widthPx < 768;
}
```

`useIsSmallScreen.ts` wraps a `window.matchMedia("(max-width: 767px)")` listener around `isSmallScreen`, updating on viewport resize across the threshold without a reload (Requirement 4.8). `BottomSheet.tsx` is a controlled component over `SheetState`: it renders the Peek_Bar (one ≥44px tab button per panel) when `kind === "peek"`, or the Expanded_Sheet (the active panel's content, at `50vh`) when `kind === "expanded"`, setting `aria-expanded={state.kind === "expanded"}` on each tab button and `role="tabpanel"` on the content region (Requirement 4.9). `PanelLayout.tsx` (new, both Apps) picks between the existing desktop panel markup and `<BottomSheet>` based on `useIsSmallScreen()`, replacing the direct `<InspectorDock>`/`<SREDashboardPanel>` (Infra_App) and `<InspectorDock>`/`<Grimoire>`/`<SpellBar>` (Necro_App) placement in `App.tsx` with a layout that renders the same panel components as children either way.

### 7. Error boundaries — `src/hud/ErrorBoundary.tsx` (new, both Apps)

```typescript
interface Props {
  readonly region: string;           // shown in the fallback message
  readonly onSceneError?: () => void; // only passed by the scene boundary (Requirement 5.3)
  readonly children: React.ReactNode;
}
interface State { readonly error: Error | null }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };
  static getDerivedStateFromError(error: Error): State { return { error }; }
  componentDidCatch(error: Error, info: { componentStack: string }): void {
    console.error(error.message, info.componentStack);
    this.props.onSceneError?.();
  }
  private retry = (): void => this.setState({ error: null });
  render() {
    if (this.state.error) {
      return (
        <div role="alert">
          <p>{this.props.region} failed to render.</p>
          <button onClick={this.retry}>Retry</button>
        </div>
      );
    }
    return this.props.children;
  }
}
```

(React class components use `componentDidCatch`, the standard lifecycle name for this hook; the one shown here matches React's real `componentDidCatch(error, info)` signature.) `App.tsx` wraps the scene, the panel area, and the `LoadDialog` each in their own `<ErrorBoundary region="...">` (Requirement 5.1), keeping each as a sibling so one boundary's fallback does not unmount the others (Requirement 5.6). The scene boundary passes `onSceneError={() => dispatchSceneModeEvent({ type: "boundary-error" })}` to drive `nextSceneMode` into `"fallback"` (Requirement 5.3).

### 8. Landing_Site and noscript — `site/index.html`, `apps/*/index.html` (modified)

`site/index.html` already has `<title>`, a `meta description`, a viewport meta, `lang="en"` and a favicon (confirmed by reading the file); it needs a `<noscript>` block with the project description and plain `<a>` links to both App URLs (`https://infrashield-3d.vercel.app`, the Necro equivalent already referenced in `apps/necro-compiler-game/src/tour/SwitchWorldLink.tsx`) and the repository, and confirmation that exactly one `<h1>` exists (`site/src/components/Hero.tsx` already renders the only one — `HowItWorks.tsx`, `TryYourCode.tsx`, `BuiltWithKiro.tsx` use `<h2>`, so Requirement 6.2 is already satisfied and just needs a regression test). Both App `index.html` files gain a `<noscript>` stating JavaScript is required and showing the CLI_Command.

## Data Models

No new data crosses the Adapter boundary. `FallbackView` and the Bottom_Sheet's finding panel both consume `SecurityScanResult` and `InspectorTelemetry`/`SREDashboardData`/`DungeonTelemetry` exactly as already defined in `packages/morpheus-ast-core/src/contracts/security.ts` and each App's `src/adapter/types.ts`. The only new types are the pure state shapes above (`TrackerState`, `SceneMode`, `SheetState`, `ProbeResult`), all local to each App and none importing from `packages/morpheus-ast-core/` beyond the existing `contracts.js` re-exports.

## Error Handling

- Engine construction/sample-load failure: unchanged `useAdapterLoader` → `ErrorPanel` path; the Milestone tracker's `fail()` is called from the same `catch` block, so Loading_Screen and ErrorPanel never disagree about failure state.
- Render-time errors inside the scene, panel area, or load dialog: caught by the respective `ErrorBoundary`, logged via `console.error`, and recoverable via the region's own retry button without affecting sibling regions.
- WebGL loss mid-session: handled by `nextSceneMode`, not by an `ErrorBoundary` (it is an event, not a thrown error); a boundary-caught scene error is treated as an equivalent trigger into the same fallback mode.
- Unrestorable context: surfaced as a message + reload button inside `FallbackView`, not a full-page error, so the rest of the App (panels, load dialog) stays usable.

## Testing Strategy

Unit tests (example-based, in each App's existing `vitest` setup — `node` environment for pure modules, `// @vitest-environment jsdom` for the handful of render tests, matching `hud/__tests__/hud.test.tsx`):
- Static markup checks: Loading_Screen present in source `index.html`; Modulepreload_Hint present in **built** `index.html` for every statically-imported chunk (run against `pnpm --filter <app> run build` output, Requirement 2.2); Lighthouse_Basics items and exactly one `h1` in `site/index.html`; `noscript` content in all three `index.html` files.
- Scene_Ready removes Loading_Screen within 500 ms (fake-timer-free, since the real transition is synchronous on state change).
- Engine-failure Loading_Screen shows the CLI_Command.
- `prefers-reduced-motion` branch renders without the pulse style in both Apps.
- `FallbackView` renders World_Links, the CLI_Command with a copy button, and keeps the load dialog reachable.
- Error boundary wiring: scene boundary error triggers Fallback_View; sibling regions stay mounted when one boundary fails.

Property tests (`fast-check`, ≥100 iterations, tagged **Feature: first-impression-resilience, Property N: ...**), placed beside each pure module (`src/hud/__tests__/milestoneTracker.pbt.test.ts`, `src/engine/__tests__/webglProbe.pbt.test.ts`, `src/engine/__tests__/sceneMode.pbt.test.ts`, `src/components/panels/__tests__/bottomSheetState.pbt.test.ts`, `src/components/city/__tests__/findingRows.pbt.test.ts` or the dungeon equivalent, `src/hud/__tests__/ErrorBoundary.pbt.test.ts`) in both Apps per Requirement 7.9.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Milestone progress is monotone and in order

For any sequence of `reach(milestone, t)` calls fed to a fresh tracker, the tracker's `reached` count never decreases, the `next` Stage_Label is always the first milestone in `MILESTONE_ORDER` not yet reached, the Progress_Bar value always equals `reached / 4`, and reaching a milestone out of order or more than once leaves the state unchanged from before that call.

**Validates: Requirements 1.2**

### Property 2: A stalled milestone is reported after 15 seconds of no progress

For any tracker that has reached some milestone at time `t`, checking the stall condition at any time `t' >= t + 15000` with no intervening `reach` call yields a `"stalled"` state naming the next pending milestone, and checking it at any `t' < t + 15000` does not.

**Validates: Requirements 1.5**

### Property 3: Scene mode is a deterministic function of probe and lost/restored events

For any starting `SceneMode` and any `SceneModeEvent`, `nextSceneMode` returns `"scene-3d"` only from a successful probe, `"fallback"` from a failed probe, a context-lost event, or a boundary error, and `"fallback-unrestorable"` only from a restore-timeout event that occurred while in `"fallback"`; applying `nextSceneMode` is a pure function of its two arguments with no dependency on call order beyond the current state.

**Validates: Requirements 3.2, 3.10, 3.11, 3.12, 5.3**

### Property 4: Finding_List reflects the engine findings exactly

For any list of `SecurityScanResult` values of any length, mapping it through `renderFindingRow` produces exactly one row per input finding, each row's severity, rule label, file and line equal to that finding's `severity`, `title`, `range.filePath` and `range.startLine`, no row is produced that does not correspond to an input finding, and an empty input list produces the literal text "No findings".

**Validates: Requirements 3.4, 3.5, 3.6**

### Property 5: Bottom_Sheet tab taps follow the collapse/expand transition table

For any starting `SheetState` and any tapped tab identifier, `nextSheetState` returns `{ kind: "expanded", activeTab: tappedTab }` whenever the sheet was collapsed or expanded on a different tab, and returns `{ kind: "peek" }` whenever the sheet was expanded on exactly the tapped tab.

**Validates: Requirements 4.5, 4.6, 4.7**

### Property 6: Small-screen classification matches the 768px threshold

For any non-negative viewport width in pixels, `isSmallScreen(width)` returns `true` if and only if `width < 768`, and the layout chosen by `PanelLayout` (Bottom_Sheet vs. desktop panels) matches that classification for every width.

**Validates: Requirements 4.1, 4.2, 4.8**

### Property 7: An Error_Boundary always shows a named, recoverable fallback

For any error thrown by a child of an `ErrorBoundary` during render, the boundary renders a fallback containing its `region` name and a retry control, calls `console.error` with that error's message and the component stack, and pressing retry clears the error state so the children are attempted again on the next render.

**Validates: Requirements 5.2, 5.4, 5.5**

### Property 8: A failing region never unmounts its siblings

For any one of the three top-level Error_Boundary regions (scene, panel area, load dialog) throwing during render, the other two regions remain mounted and continue to accept interaction.

**Validates: Requirements 5.6**
