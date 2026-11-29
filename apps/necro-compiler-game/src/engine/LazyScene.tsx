import { lazy } from "react";

/** Loaded via dynamic import so the 3D chunk is only fetched in scene-3d mode. */
export const LazyScene = lazy(async () => {
  const mod = await import("../components/dungeon/DungeonScene.tsx");
  return { default: mod.DungeonScene };
});
