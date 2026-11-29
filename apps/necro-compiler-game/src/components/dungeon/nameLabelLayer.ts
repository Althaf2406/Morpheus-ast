import type * as THREE from "three";
import { CSS2DObject, CSS2DRenderer } from "three/examples/jsm/renderers/CSS2DRenderer.js";
import type { PlacedEntity } from "../../entities/entityPlacement.ts";
import { LORE_NAME } from "../../hud/loreNames.ts";
import { isLabelVisible } from "./nameLabels.ts";
import "./nameLabel.css";

export interface NameLabelLayer {
  /** Shows or hides each label from the hovered and selected ids, then draws. No-op when the ids are unchanged. */
  update(hoveredId: string | null, selectedId: string | null): void;
  /** Redraws label positions for the current camera. */
  draw(): void;
  dispose(): void;
}

export interface NameLabelOptions {
  readonly scene: THREE.Scene;
  readonly camera: THREE.Camera;
  readonly container: HTMLElement;
  readonly placed: readonly PlacedEntity[];
}

/** Height of the label above the monster centre, in monster radii. */
const LABEL_LIFT = 1.3;

/** One CSS2DObject per entity, drawn through a CSS2DRenderer overlay on the container. */
export function createNameLabelLayer({ scene, camera, container, placed }: NameLabelOptions): NameLabelLayer {
  const renderer = new CSS2DRenderer();
  const dom = renderer.domElement;
  dom.className = "necro-name-labels";
  container.appendChild(dom);

  const entries = placed.map((entity) => {
    const element = document.createElement("div");
    element.className = "necro-name-label iw-title iw-size-12";
    element.textContent = LORE_NAME[entity.type];
    const label = new CSS2DObject(element);
    label.position.set(entity.x, entity.y + entity.radius * LABEL_LIFT, entity.z);
    label.visible = false;
    scene.add(label);
    return { id: entity.entityId, isBoss: entity.type === "POLTERGEIST_DEMON_BOSS", label };
  });

  let applied: readonly [string | null, string | null] | null = null;

  const draw = () => {
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (width === 0 || height === 0) return;
    renderer.setSize(width, height);
    renderer.render(scene, camera);
  };

  return {
    update(hoveredId, selectedId) {
      if (applied !== null && applied[0] === hoveredId && applied[1] === selectedId) return;
      applied = [hoveredId, selectedId];
      for (const { id, isBoss, label } of entries) {
        label.visible = isLabelVisible(id === hoveredId, id === selectedId, isBoss);
      }
      draw();
    },
    draw,
    dispose() {
      for (const { label } of entries) {
        scene.remove(label);
        label.element.remove();
      }
      dom.remove();
    },
  };
}
