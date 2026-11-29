import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { DungeonRoom } from "../../adapter.ts";
import type { EntityVisualState } from "../../entities/entityTransition.ts";
import { PALETTE } from "../../design/tokens.ts";
import { createCameraGlide, type CameraGlide } from "./cameraGlide.ts";
import type { DungeonRig } from "./dungeonRig.ts";
import { dimOthers } from "./entityDriver.ts";
import type { MonsterBatch } from "./entityMeshes.ts";
import { createMonsterGlow, type MonsterGlow } from "./monsterGlow.ts";
import { createMonsterPicker, locateInstance, type PickHit } from "./monsterPicker.ts";
import { roomFocusTarget, roomReach } from "./roomFocus.ts";
import { createSummoningCircle, type SummoningCircle } from "./summoningCircle.ts";

// --- Props ---
interface Props {
  readonly rig:              DungeonRig;
  readonly batches:          readonly MonsterBatch[];
  readonly rooms:            readonly DungeonRoom[];
  readonly positions:        ReadonlyMap<string, THREE.Vector3>;
  readonly entityStates:     ReadonlyMap<string, EntityVisualState>;
  readonly selectedEntityId: string | null;
  readonly reducedMotion:    boolean;
  readonly onHover:          (hit: PickHit | null) => void;
  readonly onSelect:         (entityId: string | null) => void;
  readonly onTickUpdate:     (tick: ((t: number) => void) | null) => void;
}

const HOVER_OPACITY = 0.3;
const SELECT_OPACITY = 0.5;

/** Hover glow, click selection and camera glide for monsters. Renders nothing. */
export function DungeonInteraction({
  rig, batches, rooms, positions, entityStates, selectedEntityId,
  reducedMotion, onHover, onSelect, onTickUpdate,
}: Props) {
  const statesRef = useRef(entityStates);
  statesRef.current = entityStates;
  const callbacksRef = useRef({ onHover, onSelect });
  callbacksRef.current = { onHover, onSelect };
  const selectGlowRef = useRef<MonsterGlow | null>(null);
  const circleRef = useRef<SummoningCircle | null>(null);
  const hoverRef = useRef<{ glow: MonsterGlow; id: string | null } | null>(null);

  // --- Hover glow + picking ---
  useEffect(() => {
    const hoverGlow = createMonsterGlow(rig.scene, PALETTE.spectral, HOVER_OPACITY);
    const hover = { glow: hoverGlow, id: null as string | null };
    hoverRef.current = hover;
    const picker = createMonsterPicker({
      dom: rig.dom,
      camera: rig.camera,
      batches,
      isPickable: (id) => statesRef.current.get(id) !== "PURIFIED",
      onHover: (hit) => {
        hover.id = hit === null ? null : hit.entityId;
        const alive = hit !== null && (statesRef.current.get(hit.entityId) ?? "ALIVE") === "ALIVE";
        const spot = hit === null || !alive ? null : locateInstance(batches, hit.entityId);
        if (spot === null) hoverGlow.hide();
        else hoverGlow.show(spot);
        callbacksRef.current.onHover(hit);
      },
      onSelect: (id) => callbacksRef.current.onSelect(id),
    });
    return () => {
      hoverRef.current = null;
      picker.dispose();
      hoverGlow.dispose();
    };
  }, [rig, batches]);

  // --- Camera glide + selection pulse (one tick on the shared render loop) ---
  const glideRef = useRef<CameraGlide | null>(null);
  useEffect(() => {
    const selectGlow = createMonsterGlow(rig.scene, PALETTE.emberGlow, SELECT_OPACITY);
    const glide = createCameraGlide(rig.camera, rig.controls, reducedMotion, positions, roomReach(rooms));
    const circle = createSummoningCircle(rig.scene, reducedMotion);
    selectGlowRef.current = selectGlow;
    circleRef.current = circle;
    glideRef.current = glide;
    onTickUpdate((t) => {
      glide.tick(t);
      selectGlow.pulse(t);
      circle.tick(t);
    });
    return () => {
      onTickUpdate(null);
      selectGlowRef.current = null;
      circleRef.current = null;
      glideRef.current = null;
      glide.dispose();
      selectGlow.dispose();
      circle.dispose();
    };
  }, [rig, reducedMotion, positions, rooms, onTickUpdate]);

  // --- Selected monster: halo, and glide to its room. Halos leave as soon as the Cast_VFX takes the monster. ---
  useEffect(() => {
    const hover = hoverRef.current;
    if (hover !== null && hover.id !== null && (entityStates.get(hover.id) ?? "ALIVE") !== "ALIVE") hover.glow.hide();
    const spot = selectedEntityId === null ? null : locateInstance(batches, selectedEntityId);
    const state = entityStates.get(selectedEntityId ?? "") ?? "ALIVE";
    const selectable = spot !== null && state !== "PURIFIED";
    if (spot !== null && state === "ALIVE") selectGlowRef.current?.show(spot);
    else selectGlowRef.current?.hide();
    if (selectable) circleRef.current?.show(spot);
    else circleRef.current?.hide();
    dimOthers(batches, selectable ? selectedEntityId : null);
  }, [batches, selectedEntityId, entityStates]);

  useEffect(() => {
    if (selectedEntityId === null) return;
    const target = roomFocusTarget(rooms, positions, selectedEntityId);
    if (target !== null) glideRef.current?.focus(target);
  }, [selectedEntityId, rooms, positions]);

  // --- Selection cleared (Escape or empty-space click): glide back to the whole dungeon ---
  const hadSelectionRef = useRef(false);
  useEffect(() => {
    if (selectedEntityId === null && hadSelectionRef.current) glideRef.current?.reset();
    hadSelectionRef.current = selectedEntityId !== null;
  }, [selectedEntityId]);

  return null;
}
