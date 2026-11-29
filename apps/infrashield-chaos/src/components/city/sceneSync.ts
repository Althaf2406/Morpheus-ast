import type { AnimationPhase, PhaseState } from "./phaseReducer.ts";
// --- Types ---
/** What the scene is showing right now; the Annunciator reads the same snapshot. */
export interface SceneSync {
  readonly phase: AnimationPhase;
  readonly targetId: string | null;
  readonly order: readonly string[];
  readonly state: PhaseState;
}
// --- Store (one scene per page) ---
let current: SceneSync | null = null;
const listeners = new Set<() => void>();
function sameSync(a: SceneSync | null, b: SceneSync | null): boolean {
  if (a === null || b === null) return a === b;
  return a.phase === b.phase && a.targetId === b.targetId && a.order === b.order
    && a.state.targetLit === b.state.targetLit
    && a.state.litAffectedIds.length === b.state.litAffectedIds.length;
}
/** Publishes a snapshot; listeners only hear about changes of the lit set, not about every frame. */
export function publishSceneSync(next: SceneSync | null): void {
  if (sameSync(current, next)) return;
  current = next;
  listeners.forEach((notify) => notify());
}
export function getSceneSync(): SceneSync | null {
  return current;
}
export function subscribeSceneSync(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
// --- Lamps ---
/** Ids whose Annunciator lamp is lit: the target once its lights are cut, plus the affected ids still out. */
export function litLampIds(sync: SceneSync): ReadonlySet<string> {
  const ids = new Set<string>(sync.state.litAffectedIds);
  if (!sync.state.targetLit && sync.targetId !== null) ids.add(sync.targetId);
  return ids;
}
