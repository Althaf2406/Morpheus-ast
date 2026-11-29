import * as THREE from "three";
import type { CastVfxSink } from "./castVfxLayer.ts";
import type { MonsterBatch } from "./entityMeshes.ts";
type MonsterSink = Pick<CastVfxSink, "setDissolve" | "setScale">;
/**
 * The monster side of the Cast_VFX sink. It writes after the entity driver each frame, and the
 * swell always starts from the alive transform the batch was built with (layout data), never
 * from whatever the instance matrix holds. `null` hands the monsters back to the driver.
 */
export function createMonsterVfxSink(batches: readonly MonsterBatch[]): MonsterSink {
  const swollen = new Map<string, MonsterBatch>();
  const scratch = new THREE.Matrix4();
  const scale = new THREE.Matrix4();
  const find = (entityId: string): { batch: MonsterBatch; index: number } | null => {
    for (const batch of batches) {
      const index = batch.ids.indexOf(entityId);
      if (index >= 0) return { batch, index };
    }
    return null;
  };
  return {
    setDissolve(entityId, value) {
      if (entityId === null) return; // the entity driver writes the state's end pose next frame
      const found = find(entityId);
      if (found === null) return;
      const { batch, index } = found;
      // Dissolve comes from the timeline alone: no purify gleam, no purified hiding.
      const values = batch.stateAttr.array as Float32Array;
      values[index * 2] = Math.fround(value);
      values[index * 2 + 1] = 0;
      batch.stateAttr.needsUpdate = true;
    },
    setScale(entityId, factor) {
      if (entityId === null) {
        for (const [id, batch] of swollen) {
          const found = find(id);
          if (found === null) continue;
          batch.mesh.setMatrixAt(found.index, batch.baseMatrices[found.index]);
          batch.mesh.instanceMatrix.needsUpdate = true;
        }
        swollen.clear();
        return;
      }
      const found = find(entityId);
      if (found === null) return;
      const { batch, index } = found;
      swollen.set(entityId, batch);
      batch.mesh.setMatrixAt(index, scratch.copy(batch.baseMatrices[index]).multiply(scale.makeScale(factor, factor, factor)));
      batch.mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
