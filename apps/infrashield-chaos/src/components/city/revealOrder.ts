import type { CyberCityLayout } from "../../adapter.ts";
/** The fault the layout reports (the adapter does not re-export the engine type). */
export type ActiveFault = NonNullable<CyberCityLayout["activeFault"]>;
/**
 * The Reveal_Order of a fault: cascade path first, then the remaining affected ids.
 * The target and duplicates are dropped. The scene and the Annunciator both read this
 * one function, so they cannot disagree about the order.
 */
export function revealOrder(
  fault: Pick<ActiveFault, "targetFunctionId" | "cascadePath" | "affectedNodes">,
): readonly string[] {
  const seen = new Set<string>([fault.targetFunctionId]);
  const order: string[] = [];
  for (const id of [...fault.cascadePath.map((step) => step.functionId), ...fault.affectedNodes]) {
    if (seen.has(id)) continue;
    seen.add(id);
    order.push(id);
  }
  return order;
}
