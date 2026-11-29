import type { ProbeResult } from "./webglProbe.ts";

export type SceneMode = "probing" | "scene-3d" | "fallback" | "fallback-unrestorable";

export type SceneModeEvent =
  | { readonly type: "probe"; readonly result: ProbeResult }
  | { readonly type: "context-lost" }
  | { readonly type: "context-restored" }
  | { readonly type: "restore-timeout" }
  | { readonly type: "boundary-error" };

export const RESTORE_TIMEOUT_MS = 5_000;

/** Pure reducer: events that do not apply to the current mode leave it unchanged. */
export function nextSceneMode(current: SceneMode, event: SceneModeEvent): SceneMode {
  switch (event.type) {
    case "probe":
      if (current !== "probing") return current;
      return event.result.ok ? "scene-3d" : "fallback";
    case "context-lost":
    case "boundary-error":
      return current === "probing" || current === "scene-3d" ? "fallback" : current;
    case "context-restored":
      return current === "fallback" || current === "fallback-unrestorable"
        ? "scene-3d"
        : current;
    case "restore-timeout":
      return current === "fallback" ? "fallback-unrestorable" : current;
  }
}
