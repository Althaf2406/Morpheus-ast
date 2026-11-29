import { lazy } from "react";

/** Loaded via dynamic import so the 3D chunk is only fetched in scene-3d mode. */
export const LazyScene = lazy(async () => {
  const mod = await import("../components/city/CyberCityScene.tsx");
  return { default: mod.CyberCityScene };
});
