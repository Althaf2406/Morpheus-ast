import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
const css = readFileSync(new URL("../touch.css", import.meta.url), "utf8");
/**
 * Layout contract at 375x812 (jsdom has no layout engine, so rects are computed from the
 * CSS custom properties that the small-screen rules in touch.css are written with).
 */
interface Rect { readonly left: number; readonly top: number; readonly right: number; readonly bottom: number }
const VW = 375;
const VH = 812;
const TOUCH_MIN = 44;
function px(name: string): number {
  const match = new RegExp(`--${name}:\\s*(\\d+)px`).exec(css);
  if (match === null) throw new Error(`--${name} is not declared in px`);
  return Number(match[1]);
}
const intersects = (a: Rect, b: Rect): boolean =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
/** The Bottom_Sheet: peek bar only, or the peek bar plus the 50vh panel. */
const sheet = (expanded: boolean): Rect => ({
  left: 0, right: VW, bottom: VH, top: VH - px("sheet-peek") - (expanded ? VH / 2 : 0),
});
function chrome(): Rect {
  const width = 4 * px("chrome-size") + 3 * px("chrome-gap");
  const right = VW - px("chrome-right");
  return { left: right - width, right, top: px("chrome-top"), bottom: px("chrome-top") + px("chrome-size") };
}
function loadControls(expanded: boolean): Rect {
  const sheetHeight = px("sheet-peek") + (expanded ? VH / 2 : 0);
  const bottom = VH - sheetHeight - px("load-gap");
  return { left: 8, right: VW - 8, bottom, top: bottom - TOUCH_MIN };
}
const toolbar = (): Rect => ({ left: 8, right: VW - 8, top: px("toolbar-top"), bottom: px("toolbar-top") + TOUCH_MIN });
describe("small-screen layout at 375x812", () => {
  it("chrome buttons are at least 44px and the sheet tabs are the 44px peek bar", () => {
    expect(px("chrome-size")).toBeGreaterThanOrEqual(TOUCH_MIN);
    expect(px("sheet-peek")).toBeGreaterThanOrEqual(TOUCH_MIN);
  });
  for (const expanded of [false, true]) {
    it(`no control intersects the bottom sheet (${expanded ? "expanded" : "peek"})`, () => {
      for (const rect of [chrome(), loadControls(expanded), toolbar()]) {
        expect(intersects(rect, sheet(expanded))).toBe(false);
      }
    });
  }
  it("chrome, fault toolbar and load controls do not overlap each other", () => {
    expect(intersects(chrome(), toolbar())).toBe(false);
    expect(intersects(toolbar(), loadControls(true))).toBe(false);
  });
  it("the rules use those variables", () => {
    expect(css).toContain("top: var(--chrome-top)");
    expect(css).toContain("top: var(--toolbar-top)");
    expect(css).toContain("bottom: calc(var(--sheet-h) + var(--load-gap))");
  });
});
