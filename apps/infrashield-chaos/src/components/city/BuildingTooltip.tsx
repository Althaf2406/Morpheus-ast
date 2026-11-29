import type { CSSProperties } from "react";
import type { CityNode } from "../../adapter.ts";
import { buildingTagNameStyle, buildingTagStyle, buildingTagText } from "./buildingTag.ts";
// --- Constants ---
const OFFSET_PX = 14;
interface Props {
  readonly node: CityNode;
  /** Anchor position in pixels relative to the scene container. */
  readonly x: number;
  readonly y: number;
}
function stateColor(node: CityNode): string {
  if (node.isFaulted) return "var(--is-danger)";
  return node.isAffected ? "var(--is-caution)" : "var(--is-sodium)";
}
/** Signage-style Building_Tag: function name, file location and complexity, bordered in the state color. */
export function BuildingTooltip({ node, x, y }: Props) {
  const { nameText, locationText, complexityText } = buildingTagText(node);
  const style: CSSProperties = {
    ...buildingTagStyle,
    position: "absolute",
    left: x + OFFSET_PX,
    top: y + OFFSET_PX,
    maxWidth: 320,
    wordBreak: "break-all",
    borderColor: stateColor(node),
  };
  return (
    <div role="tooltip" style={style}>
      <div style={buildingTagNameStyle}>{nameText}</div>
      <div>{locationText}</div>
      <div>complexity: {complexityText}</div>
    </div>
  );
}
