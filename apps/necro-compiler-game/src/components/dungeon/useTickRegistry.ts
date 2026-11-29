import { useCallback, useRef, type MutableRefObject } from "react";

const VFX_KEY = "dungeon-vfx";
type Tick = (t: number) => void;
type TickSetter = (tick: Tick | null) => void;

export interface TickRegistry {
  readonly ticksRef:         MutableRefObject<Map<string, Tick>>;
  readonly handleRoomTick:   TickSetter;
  readonly handleEntityTick: TickSetter;
  readonly handleOverlayTick: TickSetter;
  readonly handleAtmosphereTick: TickSetter;
  readonly handleVfxTick: TickSetter;
  /** Runs every tick; the VFX tick goes last so its writes survive the entity driver's. */
  readonly runTicks: Tick;
}

/** Per-frame tick registry: layers register a callback, the render loop runs them all. */
export function useTickRegistry(): TickRegistry {
  const ticksRef = useRef<Map<string, Tick>>(new Map());

  const registerTick = useCallback((id: string, fn: Tick | null) => {
    if (fn == null) ticksRef.current.delete(id);
    else            ticksRef.current.set(id, fn);
  }, []);

  const handleRoomTick = useCallback(
    (tick: Tick | null) => registerTick("dungeon-rooms", tick),
    [registerTick]
  );
  const handleEntityTick = useCallback(
    (tick: Tick | null) => registerTick("dungeon-entities", tick),
    [registerTick]
  );
  const handleOverlayTick = useCallback(
    (tick: Tick | null) => registerTick("dungeon-overlay", tick),
    [registerTick]
  );
  const handleAtmosphereTick = useCallback(
    (tick: Tick | null) => registerTick("dungeon-atmosphere", tick),
    [registerTick]
  );
  const handleVfxTick = useCallback(
    (tick: Tick | null) => registerTick(VFX_KEY, tick),
    [registerTick]
  );
  const runTicks = useCallback((t: number) => {
    ticksRef.current.forEach((tick, id) => { if (id !== VFX_KEY) tick(t); });
    ticksRef.current.get(VFX_KEY)?.(t);
  }, []);
  return { ticksRef, handleRoomTick, handleEntityTick, handleOverlayTick, handleAtmosphereTick, handleVfxTick, runTicks };
}
