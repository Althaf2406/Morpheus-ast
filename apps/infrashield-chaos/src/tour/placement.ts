export interface TargetRect {
  readonly top: number;
  readonly left: number;
  readonly width: number;
  readonly height: number;
}
export interface Viewport {
  readonly width: number;
  readonly height: number;
}
export interface CardSize {
  readonly width: number;
  readonly height: number;
}
export interface CardPlacement {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  /** True when the card is centered in the viewport because no anchored position fits. */
  readonly centered: boolean;
}
export const CARD_MARGIN = 16;
export const CARD_GAP = 12;
/** A target wider or taller than this share of the viewport gets a side placement. */
export const LARGE_TARGET_RATIO = 0.6;
function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(value, max));
}
/**
 * Computes a card position that keeps the whole card inside the viewport with a 16px margin.
 * Order: below, above, right of, left of the target, then centered. Large targets skip
 * below/above and go beside the target.
 */
export function placeCard(target: TargetRect | null, viewport: Viewport, card: CardSize): CardPlacement {
  const width = Math.max(0, Math.min(card.width, viewport.width - CARD_MARGIN * 2));
  const height = Math.max(0, Math.min(card.height, viewport.height - CARD_MARGIN * 2));
  const maxLeft = Math.max(CARD_MARGIN, viewport.width - width - CARD_MARGIN);
  const maxTop = Math.max(CARD_MARGIN, viewport.height - height - CARD_MARGIN);
  const at = (left: number, top: number, centered: boolean): CardPlacement => ({
    left: clamp(left, CARD_MARGIN, maxLeft),
    top: clamp(top, CARD_MARGIN, maxTop),
    width,
    height,
    centered,
  });
  const centeredPlacement = at((viewport.width - width) / 2, (viewport.height - height) / 2, true);
  if (target === null) return centeredPlacement;
  const isLarge =
    target.width > viewport.width * LARGE_TARGET_RATIO || target.height > viewport.height * LARGE_TARGET_RATIO;
  const belowTop = target.top + target.height + CARD_GAP;
  const aboveTop = target.top - CARD_GAP - height;
  const rightLeft = target.left + target.width + CARD_GAP;
  const leftLeft = target.left - CARD_GAP - width;
  const fitsBelow = belowTop <= maxTop;
  const fitsAbove = aboveTop >= CARD_MARGIN;
  if (!isLarge && fitsBelow) return at(target.left, belowTop, false);
  if (!isLarge && fitsAbove) return at(target.left, aboveTop, false);
  if (rightLeft <= maxLeft) return at(rightLeft, target.top, false);
  if (leftLeft >= CARD_MARGIN) return at(leftLeft, target.top, false);
  return centeredPlacement;
}
