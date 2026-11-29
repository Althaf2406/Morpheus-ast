import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
const read = (path: string): string => readFileSync(new URL(path, import.meta.url), "utf8");
const css = read("../hud/sheet.css");
const plaqueCss = read("../hud/titlePlaque.css");
const inspectorCss = read("../hud/inspector/inspector.css");
/**
 * Layout contract at 375x812 (jsdom has no layout engine, so rects are computed from the
 * CSS custom properties that the small-screen rules in hud/sheet.css are written with).
 */
interface Rect { readonly left: number; readonly top: number; readonly right: number; readonly bottom: number }
const VW = 375;
const VH = 812;
const TOUCH_MIN = 44;
function px(name: string, source: string = css): number {
  const match = new RegExp(`--${name}:\\s*(\\d+)px`).exec(source);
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
// The title plaque: top is the heading variable (the CSS rule is checked below); height is generous.
const PLAQUE_MAX_HEIGHT = 200;
const plaque = (): Rect => ({
  left: 8, right: VW - 8, top: px("heading-top"), bottom: px("heading-top") + PLAQUE_MAX_HEIGHT,
});
const heading = (): Rect => ({ left: 8, right: VW - 8, top: px("heading-top"), bottom: px("heading-top") + TOUCH_MIN });
describe("small-screen layout at 375x812", () => {
  it("chrome buttons are at least 44px and the sheet tabs are the 44px peek bar", () => {
    expect(px("chrome-size")).toBeGreaterThanOrEqual(TOUCH_MIN);
    expect(px("sheet-peek")).toBeGreaterThanOrEqual(TOUCH_MIN);
  });
  for (const expanded of [false, true]) {
    it(`no control intersects the bottom sheet (${expanded ? "expanded" : "peek"})`, () => {
      for (const rect of [chrome(), loadControls(expanded), heading()]) {
        expect(intersects(rect, sheet(expanded))).toBe(false);
      }
    });
  }
  it("chrome, title heading and load controls do not overlap each other", () => {
    expect(intersects(chrome(), heading())).toBe(false);
    expect(intersects(heading(), loadControls(true))).toBe(false);
  });
  it("the title plaque starts under the chrome row and does not overlap it", () => {
    expect(px("heading-top")).toBeGreaterThanOrEqual(px("chrome-top") + px("chrome-size"));
    expect(intersects(chrome(), plaque())).toBe(false);
    expect(intersects(plaque(), sheet(false))).toBe(false);
  });
  it("the plaque rule targets the live plaque class, not the retired heading class", () => {
    const mobile = css.slice(css.indexOf("The plaque starts under the chrome row") - 80);
    expect(mobile).toMatch(/\.iw-title-plaque \{ top: var\(--heading-top\) !important/);
    expect(css).not.toContain(".hud-heading");
  });
  it("the rules use those variables", () => {
    expect(css).toContain("top: var(--chrome-top) !important");
    expect(css).toContain("top: var(--heading-top) !important");
    expect(css).toContain("bottom: calc(var(--sheet-h) + var(--load-gap)) !important");
  });
});

/**
 * No interactive element is covered by another HUD panel. Every HUD box has a stacking order
 * (z-index, then DOM order); a control is reachable when the topmost box at its center is its own panel.
 */
interface Box { readonly name: string; readonly rect: Rect; readonly z: number }
interface Control { readonly name: string; readonly owner: string; readonly rect: Rect }
const box = (name: string, left: number, top: number, right: number, bottom: number, z: number): Box =>
  ({ name, rect: { left, top, right, bottom }, z });
const control = (name: string, owner: string, left: number, top: number, width: number): Control =>
  ({ name, owner, rect: { left, top, right: left + width, bottom: top + TOUCH_MIN } });
const centerOf = (r: Rect): { x: number; y: number } => ({ x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 });
function topmostAt(boxes: readonly Box[], x: number, y: number): string | undefined {
  const hit = boxes.filter(({ rect: r }) => x >= r.left && x < r.right && y >= r.top && y < r.bottom);
  return hit.reduce<Box | undefined>((top, b) => (top === undefined || b.z >= top.z ? b : top), undefined)?.name;
}
function expectUncovered(boxes: readonly Box[], controls: readonly Control[]): void {
  for (const c of controls) {
    const { x, y } = centerOf(c.rect);
    expect(`${c.name} -> ${topmostAt(boxes, x, y)}`).toBe(`${c.name} -> ${c.owner}`);
  }
}
const plaqueBottom = (): number => px("plaque-bottom", plaqueCss);
/** Dock top, read from the rule: calc(var(--plaque-bottom) + var(--iw-space-N)) with N = px. */
function dockTop(): number {
  const match = /\.hud-inspector-dock \{[^}]*top: calc\(var\(--plaque-bottom\) \+ var\(--iw-space-(\d+)\)\)/.exec(inspectorCss);
  if (match === null) throw new Error("the dock must sit below --plaque-bottom");
  return plaqueBottom() + Number(match[1]);
}
describe("no HUD panel covers an interactive element", () => {
  it("the plaque is capped at --plaque-bottom", () => {
    expect(plaqueCss).toMatch(/max-height: calc\(var\(--plaque-bottom\) - var\(--iw-space-16\)\)/);
  });
  it("at 1440x900", () => {
    const W = 1440;
    const H = 900;
    const tourRight = 16 + 4 * TOUCH_MIN + 3 * 8;
    const toggleW = 220;
    const boxes: readonly Box[] = [
      box("plaque", 16, 16, 16 + 320, plaqueBottom(), 10),
      box("repo", 352, 16, 352 + 420, 16 + 8 + TOUCH_MIN + 8, 10),
      box("grimoire", W - 16 - 260, 16, W - 16, 600, 0),
      box("altar", (W - 880) / 2, H - 16 - 200, (W + 880) / 2, H - 16, 0),
      box("dock-toggle", 16, dockTop(), 16 + toggleW, dockTop() + TOUCH_MIN, 0),
      box("dock-panel", 16, dockTop() + TOUCH_MIN + 8, 16 + 440, H - 200, 0),
      box("tour-corner", 16, H - 16 - TOUCH_MIN, tourRight, H - 16, 20),
    ];
    expectUncovered(boxes, [
      control("inspector toggle", "dock-toggle", 16, dockTop(), toggleW),
      control("load button", "repo", 360, 24, 180),
      control("back-to-sample button", "repo", 552, 24, 210),
      control("cast", "altar", W / 2 + 440 - 16 - 230, H - 16 - 120, 230),
      control("tour replay", "tour-corner", 16, H - 16 - TOUCH_MIN, TOUCH_MIN),
    ]);
    expect(dockTop()).toBeGreaterThanOrEqual(plaqueBottom());
  });
  it("at 375x812", () => {
    const sheetTop = VH - px("sheet-peek");
    const loadTop = loadControls(false).top;
    const boxes: readonly Box[] = [
      { name: "chrome", rect: chrome(), z: 20 },
      { name: "plaque", rect: plaque(), z: 10 },
      box("repo", 8, loadTop - 8, VW - 8, loadTop + TOUCH_MIN + 8, 10),
      box("sheet", 0, sheetTop, VW, VH, 20),
    ];
    const c = chrome();
    expectUncovered(boxes, [
      control("tour replay", "chrome", c.left, c.top, TOUCH_MIN),
      control("hub link", "chrome", c.right - TOUCH_MIN, c.top, TOUCH_MIN),
      control("load button", "repo", 8, loadTop, 160),
      control("sheet tab", "sheet", 0, sheetTop, 120),
    ]);
  });
  it("detects a covered control", () => {
    const covering: readonly Box[] = [box("a", 0, 0, 100, 100, 0), box("b", 0, 0, 100, 100, 10)];
    expect(topmostAt(covering, 50, 50)).toBe("b");
  });
});
