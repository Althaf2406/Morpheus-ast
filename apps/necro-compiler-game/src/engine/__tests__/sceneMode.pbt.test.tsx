// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import fc from "fast-check";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nextSceneMode, RESTORE_TIMEOUT_MS } from "../sceneMode.ts";
import type { SceneMode, SceneModeEvent } from "../sceneMode.ts";
import { useSceneMode, type SceneModeApi } from "../useSceneMode.ts";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const modes = fc.constantFrom<SceneMode>("probing", "scene-3d", "fallback", "fallback-unrestorable");
const events = fc.constantFrom<SceneModeEvent>(
  { type: "probe", result: { ok: true } },
  { type: "probe", result: { ok: false } },
  { type: "context-lost" },
  { type: "context-restored" },
  { type: "restore-timeout" },
  { type: "boundary-error" },
);

describe("nextSceneMode", () => {
  /**
   * Property 3: Scene mode is a deterministic function of probe and lost/restored events.
   * **Validates: Requirements 3.2, 3.10, 3.11, 3.12, 5.3**
   */
  it("is pure and respects the 3d / fallback / unrestorable rules", () => {
    fc.assert(
      fc.property(modes, events, (mode, event) => {
        const next = nextSceneMode(mode, event);
        expect(nextSceneMode(mode, event)).toBe(next);
        if (next === "scene-3d" && next !== mode) {
          expect(["probe", "context-restored"]).toContain(event.type);
        }
        if (next === "fallback-unrestorable" && next !== mode) {
          expect(event.type).toBe("restore-timeout");
          expect(mode).toBe("fallback");
        }
        if (event.type === "probe" && mode === "probing") {
          expect(next).toBe(event.result.ok ? "scene-3d" : "fallback");
        }
        if (event.type === "context-lost" || event.type === "boundary-error") {
          if (mode === "scene-3d") expect(next).toBe("fallback");
        }
      }),
      { numRuns: 200 },
    );
  });

  it("goes lost then restored back to scene-3d", () => {
    const lost = nextSceneMode("scene-3d", { type: "context-lost" });
    expect(lost).toBe("fallback");
    expect(nextSceneMode(lost, { type: "context-restored" })).toBe("scene-3d");
  });

  it("goes unrestorable only from fallback on timeout", () => {
    expect(nextSceneMode("fallback", { type: "restore-timeout" })).toBe("fallback-unrestorable");
    expect(nextSceneMode("scene-3d", { type: "restore-timeout" })).toBe("scene-3d");
  });
});

describe("useSceneMode restore timeout", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  function mount(): { api: () => SceneModeApi; unmount: () => void } {
    let current: SceneModeApi | null = null;
    const Probe = (): null => {
      current = useSceneMode();
      return null;
    };
    const root = createRoot(document.createElement("div"));
    act(() => root.render(<Probe />));
    return { api: () => current as SceneModeApi, unmount: () => act(() => root.unmount()) };
  }

  it("becomes unrestorable after 5s without a restore, but restore cancels it", () => {
    const view = mount();
    // jsdom has no WebGL, so the probe puts us in fallback.
    expect(view.api().mode).toBe("fallback");
    act(() => vi.advanceTimersByTime(RESTORE_TIMEOUT_MS - 1));
    expect(view.api().mode).toBe("fallback");
    act(() => document.dispatchEvent(new Event("webglcontextrestored")));
    expect(view.api().mode).toBe("scene-3d");
    act(() => document.dispatchEvent(new Event("webglcontextlost")));
    expect(view.api().mode).toBe("fallback");
    act(() => vi.advanceTimersByTime(RESTORE_TIMEOUT_MS));
    expect(view.api().mode).toBe("fallback-unrestorable");
    view.unmount();
  });
});
