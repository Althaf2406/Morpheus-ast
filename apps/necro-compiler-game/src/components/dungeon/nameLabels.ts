/**
 * Label_Visibility_Rule: a Name_Label is shown only for a monster that is
 * hovered, selected, or the Boss. Pure; no renderer or DOM dependency.
 */
export function isLabelVisible(
  isHovered: boolean,
  isSelected: boolean,
  isBoss: boolean,
): boolean {
  return isHovered || isSelected || isBoss;
}
