import { CAST_VFX_DURATION_MS, type VfxDirection } from "./castVfx.ts";
import type { CastVfxLayer, VfxPending } from "./castVfxLayer.ts";
/** One requested effect. Ids grow with every request, so a job is seen exactly once. */
export interface VfxJob {
  readonly id: number;
  readonly kind: VfxDirection;
  readonly entityId: string;
}
/** How long a job waits for its monster to exist (an undone monster returns with the next layout). */
export const VFX_LOCATE_WAIT_MS = 2000;
const MS_PER_SECOND = 1000;
type PlayedLayer = Pick<CastVfxLayer, "setPending" | "tick">;
export interface CastVfxPlayer {
  /** Enqueues the jobs not seen before. */
  sync(jobs: readonly VfxJob[]): void;
  /** Starts the next job on the first tick that can show it, and runs the layer on the shared clock. */
  tick(time: number, layer: PlayedLayer, canLocate: (entityId: string) => boolean): void;
  /** Continues the running job on a freshly built layer. */
  rebind(layer: PlayedLayer): void;
  /** The job on screen, if any. */
  current(): VfxJob | null;
  /**
   * Direction of the running or queued job for an entity: while it is set the effect owns the
   * monster and the entity driver holds its pre-effect pose (CAST: alive, UNDO: gone).
   */
  ownerOf(entityId: string): VfxDirection | null;
}
const pendingOf = (job: VfxJob): VfxPending => ({ kind: job.kind, entityId: job.entityId });
/**
 * Event-driven scheduler for the Cast_VFX layer. A job plays for the full duration of real
 * time, whatever the frame rate and however soon the spell itself finished; frames are
 * skipped, never the effect. Jobs play one after another.
 */
export function createCastVfxPlayer(durationMs = CAST_VFX_DURATION_MS): CastVfxPlayer {
  let seen = -1;
  let queue: readonly VfxJob[] = [];
  let active: { readonly job: VfxJob; readonly start: number } | null = null;
  let waitingSince: number | null = null;
  return {
    sync(jobs) {
      const fresh = jobs.filter((job) => job.id > seen);
      for (const job of fresh) seen = Math.max(seen, job.id);
      queue = [...queue, ...fresh];
    },
    tick(time, layer, canLocate) {
      if (active === null && queue.length > 0) {
        const [next, ...rest] = queue;
        if (canLocate(next.entityId)) {
          queue = rest;
          waitingSince = null;
          active = { job: next, start: time };
          layer.setPending(pendingOf(next), time);
        } else {
          waitingSince ??= time;
          if ((time - waitingSince) * MS_PER_SECOND >= VFX_LOCATE_WAIT_MS) {
            queue = rest;
            waitingSince = null;
          }
        }
      }
      layer.tick(time);
      if (active !== null && (time - active.start) * MS_PER_SECOND >= durationMs) {
        active = null;
        layer.setPending(null);
      }
    },
    current: () => active?.job ?? null,
    ownerOf(entityId) {
      if (active?.job.entityId === entityId) return active.job.kind;
      return queue.find((job) => job.entityId === entityId)?.kind ?? null;
    },
    rebind(layer) {
      if (active !== null) layer.setPending(pendingOf(active.job), active.start);
    },
  };
}
