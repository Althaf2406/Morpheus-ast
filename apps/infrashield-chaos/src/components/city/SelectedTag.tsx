import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { CityNode } from "../../adapter.ts";
import type { CityView, Tick } from "../../hooks/useCityRenderer.ts";
import { buildingHeight } from "../../layout/buildingScale.ts";
import { BuildingTooltip } from "./BuildingTooltip.tsx";
// --- Constants ---
const TICK_ID = "selected-tag";
const scratch = new THREE.Vector3();
interface Props {
  readonly node: CityNode | undefined;
  readonly position: THREE.Vector3 | undefined;
  readonly view: CityView;
  readonly canvas: HTMLCanvasElement | null;
  readonly registerTick: (id: string, tick: Tick | null) => void;
}
/** Building_Tag for the selected building; follows its roof through the shared Render_Loop (no extra loop). */
export function SelectedTag({ node, position, view, canvas, registerTick }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const height = node === undefined ? 0 : buildingHeight(node.complexity);
  useEffect(() => {
    if (canvas == null || position === undefined) return;
    registerTick(TICK_ID, () => {
      const el = ref.current;
      if (el == null) return;
      scratch.set(position.x, height, position.z).project(view.camera);
      const visible = scratch.z < 1;
      el.style.display = visible ? "block" : "none";
      el.style.transform = `translate(${((scratch.x + 1) / 2) * canvas.clientWidth}px, ${((1 - scratch.y) / 2) * canvas.clientHeight}px)`;
    });
    return () => registerTick(TICK_ID, null);
  }, [canvas, position, height, view, registerTick]);
  if (node === undefined || position === undefined) return null;
  return (
    <div ref={ref} data-testid="selected-tag" style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none", display: "none" }}>
      <BuildingTooltip node={node} x={0} y={-60} />
    </div>
  );
}
