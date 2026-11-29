import type { CityEdge, CityNode } from "../../adapter.ts";

/** True when either endpoint of the road is a building marked affected. */
export function touchesAffectedNode(edge: CityEdge, byId: ReadonlyMap<string, CityNode>): boolean {
  return byId.get(edge.sourceId)?.isAffected === true || byId.get(edge.targetId)?.isAffected === true;
}
