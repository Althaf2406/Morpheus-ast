import { useCallback, useEffect, useReducer, useRef } from "react";
import { nextSceneMode, RESTORE_TIMEOUT_MS } from "./sceneMode.ts";
import type { SceneMode, SceneModeEvent } from "./sceneMode.ts";
import { probeWebGL } from "./webglProbe.ts";

export interface SceneModeApi {
  readonly mode: SceneMode;
  readonly dispatch: (event: SceneModeEvent) => void;
}

/**
 * Probes WebGL once on mount (before the scene mounts) and tracks context loss.
 * Context events do not bubble, so they are caught in the capture phase on document.
 */
export function useSceneMode(): SceneModeApi {
  const [mode, dispatch] = useReducer(nextSceneMode, "probing" as SceneMode);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = useCallback((): void => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
  }, []);

  useEffect(() => {
    dispatch({ type: "probe", result: probeWebGL() });
    const onLost = (e: Event): void => {
      e.preventDefault();
      dispatch({ type: "context-lost" });
      clearTimer();
      timer.current = setTimeout(() => dispatch({ type: "restore-timeout" }), RESTORE_TIMEOUT_MS);
    };
    const onRestored = (): void => {
      clearTimer();
      dispatch({ type: "context-restored" });
    };
    document.addEventListener("webglcontextlost", onLost, true);
    document.addEventListener("webglcontextrestored", onRestored, true);
    return () => {
      document.removeEventListener("webglcontextlost", onLost, true);
      document.removeEventListener("webglcontextrestored", onRestored, true);
      clearTimer();
    };
  }, [clearTimer]);

  return { mode, dispatch };
}
