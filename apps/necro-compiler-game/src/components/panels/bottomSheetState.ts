// --- Bottom_Sheet state (pure, no React) ---
export type SheetState =
  | { readonly kind: "peek" }
  | { readonly kind: "expanded"; readonly activeTab: string };

export const SMALL_SCREEN_MAX_PX = 768;

export const PEEK_STATE: SheetState = { kind: "peek" };

export function nextSheetState(current: SheetState, tappedTab: string): SheetState {
  if (current.kind === "peek") return { kind: "expanded", activeTab: tappedTab };
  if (current.activeTab === tappedTab) return { kind: "peek" };
  return { kind: "expanded", activeTab: tappedTab };
}

export function isSmallScreen(widthPx: number): boolean {
  return widthPx < SMALL_SCREEN_MAX_PX;
}
