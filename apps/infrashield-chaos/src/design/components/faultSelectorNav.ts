export type NavKey = "ArrowLeft" | "ArrowUp" | "ArrowRight" | "ArrowDown" | "Home" | "End";

const NAV_KEYS: readonly string[] = ["ArrowLeft", "ArrowUp", "ArrowRight", "ArrowDown", "Home", "End"];

export function isNavKey(key: string): key is NavKey {
  return NAV_KEYS.includes(key);
}

/** Pure: next index for a bounded, non-wrapping segmented control. */
export function nextSelectorIndex(current: number, key: NavKey, length: number): number {
  switch (key) {
    case "ArrowLeft":
    case "ArrowUp":
      return Math.max(0, current - 1);
    case "ArrowRight":
    case "ArrowDown":
      return Math.min(length - 1, current + 1);
    case "Home":
      return 0;
    case "End":
      return length - 1;
  }
}
