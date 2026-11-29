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
  /** Enqueues the jobs not seen before; with no layer attached they are skipped (nothing could show them). */
  sync(jobs: readonly VfxJob[]): void;
  /** Starts the next job on the first tick that can show it, and runs the layer on the shared clock. */
  tick(time: number, layer: PlayedLayer, canLocate: (entityId: string) => boolean): void;
  /** A layer that ticks the player; continues the running job on it (a rebuild of the layer). */
  attach(layer: PlayedLayer): void;
  /** The layer is gone. Unless another attaches in the same task, every job is dropped. */
  detach(): void;
  /** The job on screen, if any. */
  current(): VfxJob | null;
  /**
   * Direction of the running or queued job for an entity: while it is set the effect owns the
   * monster and the entity driver holds its pre-effect pose (CAST: alive, UNDO: gone).
   */
  ownerOf(entityId: string): VfxDirection | null;
  /**
   * True when the layout may be rebuilt: no effect plays, and the next one (if any) is an undo,
   * whose monster only exists again after the rebuild. A cast effect needs its monster in place.
   */
  readyForLayout(): boolean;
  /** Called whenever `readyForLayout` may have changed. */
  subscribe(listener: () => void): () => void;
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
  let attached = false;
  const listeners = new Set<() => void>();
  const notify = (): void => listeners.forEach((listener) => listener());
  return {
    sync(jobs) {
      const fresh = jobs.filter((job) => job.id > seen);
      if (fresh.length === 0) return;
      for (const job of fresh) seen = Math.max(seen, job.id);
      if (attached) queue = [...queue, ...fresh];
      notify();
    },
    tick(time, layer, canLocate) {
      const before = queue.length + (active === null ? 0 : 1);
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
      if (queue.length + (active === null ? 0 : 1) !== before) notify();
    },
    attach(layer) {
      attached = true;
      if (active !== null) layer.setPending(pendingOf(active.job), active.start);
    },
    detach() {
      attached = false;
      // A rebuild detaches and re-attaches in one React commit; only a real unmount drops the jobs.
      queueMicrotask(() => {
        if (attached || (active === null && queue.length === 0)) return;
        active = null;
        queue = [];
        notify();
      });
    },
    current: () => active?.job ?? null,
    ownerOf(entityId) {
      if (active?.job.entityId === entityId) return active.job.kind;
      return queue.find((job) => job.entityId === entityId)?.kind ?? null;
    },
    readyForLayout: () => active === null && (queue.length === 0 || queue[0].kind === "UNDO"),
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
