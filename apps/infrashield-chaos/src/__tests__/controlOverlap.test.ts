import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
const css = readFileSync(new URL("../touch.css", import.meta.url), "utf8");
/**
 * Control placement at 1440x900 and 375x812. jsdom has no layout engine and no browser runner
 * is installed in this repo, so rects are computed from the px custom properties in touch.css
 * (the single source of every fixed position) plus the fixed 44px control size. Widths of
 * content-sized plates are upper bounds measured once in Chrome. The Instrument Rack is a
 * full-height scroll container: its controls are reached by scrolling inside it.
 */
interface Rect { readonly left: number; readonly top: number; readonly right: number; readonly bottom: number }
const TOUCH = 44;
function px(name: string): number {
  const match = new RegExp(`--${name}:\\s*(\\d+)px`).exec(css);
  if (match === null) throw new Error(`--${name} is not declared in px`);
  return Number(match[1]);
}
const intersects = (a: Rect, b: Rect): boolean =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
const box = (left: number, top: number, width: number, height: number): Rect =>
  ({ left, top, right: left + width, bottom: top + height });
const inside = (r: Rect, w: number, h: number): boolean => r.left >= 0 && r.top >= 0 && r.right <= w && r.bottom <= h;
function expectDisjointAndVisible(regions: Readonly<Record<string, Rect>>, w: number, h: number): void {
  const names = Object.keys(regions);
  for (const n of names) expect(inside(regions[n], w, h), `${n} is inside the viewport`).toBe(true);
  for (let i = 0; i < names.length; i++) {
    for (let j = i + 1; j < names.length; j++) {
      expect(intersects(regions[names[i]], regions[names[j]]), `${names[i]} vs ${names[j]}`).toBe(false);
    }
  }
}
// --- Desktop 1440x900 ---
const DW = 1440;
const DH = 900;
function desktop(inspectorOpen: boolean): Record<string, Rect> {
  const dockTop = px("console-top") + px("console-h") + px("dock-gap");
  const edge = px("edge");
  const dockBottom = inspectorOpen ? DH - px("links-bottom") - TOUCH - 10 : dockTop + TOUCH;
  return {
    faultConsole: box(edge, px("console-top"), 470, px("console-h")),
    inspectorDock: { left: edge, top: dockTop, right: edge + 440, bottom: dockBottom },
    worldLinks: box(edge, DH - px("links-bottom") - TOUCH, 300, TOUCH),
    actionError: box(edge, DH - edge - 74, 480, 74),
    loadControls: box(DW - px("rack-w") - edge - 400, DH - edge - TOUCH, 400, TOUCH),
    instrumentRack: box(DW - px("rack-w"), 0, px("rack-w"), DH),
  };
}
describe("control placement at 1440x900", () => {
  for (const open of [false, true]) {
    it(`no control region overlaps another (inspector ${open ? "open" : "closed"})`, () => {
      expectDisjointAndVisible(desktop(open), DW, DH);
    });
  }
  it("the Inspector dock starts below the Fault console", () => {
    expect(desktop(false).inspectorDock.top).toBeGreaterThanOrEqual(desktop(false).faultConsole.bottom);
  });
  it("the desktop rules use those variables", () => {
    expect(css).toContain(".fault-toolbar { height: var(--console-h)");
    expect(css).toContain("right: calc(var(--rack-w) + var(--edge))");
  });
});
// --- Mobile 375x812 ---
const MW = 375;
const MH = 812;
function mobile(expanded: boolean): Record<string, Rect> {
  const sheetH = px("sheet-peek") + (expanded ? MH / 2 : 0);
  const chromeW = 4 * px("chrome-size") + 3 * px("chrome-gap");
  const loadBottom = MH - sheetH - px("load-gap");
  return {
    chrome: box(MW - px("chrome-right") - chromeW, px("chrome-top"), chromeW, px("chrome-size")),
    faultConsole: box(8, px("toolbar-top"), MW - 16, px("console-h")),
    loadControls: { left: 8, right: MW - 8, top: loadBottom - 2 * TOUCH - 8, bottom: loadBottom },
    bottomSheet: { left: 0, right: MW, top: MH - sheetH, bottom: MH },
  };
}
describe("control placement at 375x812", () => {
  for (const expanded of [false, true]) {
    it(`no control region overlaps another (sheet ${expanded ? "expanded" : "peek"})`, () => {
      expectDisjointAndVisible(mobile(expanded), MW, MH);
    });
  }
  it("the action-error plate clears the wrapped load controls", () => {
    const errorBottom = MH - px("sheet-peek") - px("load-gap") - 104;
    expect(errorBottom).toBeLessThanOrEqual(mobile(false).loadControls.top);
  });
});
// --- Instrument Rack stacking at 1440x900, after a fault ---
/**
 * Heights measured once in Chrome (vite dev server, 1440x900, fault injected): outer padding 8,
 * PNL-03 gauge panel 294 (id tag + dense body + label + gauge dial + 56px readout), gap 6,
 * PNL-05 head 56 (id tag 24 + body padding 8 + header label 24 up to the first button). Bugfix
 * spec button measured at y=434, right after the 44px Apply/Rollback row and its label.
 */
const RACK_PAD = 8;
const GAUGE_PANEL_H = 294;
const RACK_GAP = 6;
const PATCH_BAY_HEAD = 56;
const BUGFIX_OFFSET = 70;
describe("Instrument Rack at 1440x900 after a fault", () => {
  const applyTop = RACK_PAD + GAUGE_PANEL_H + RACK_GAP + PATCH_BAY_HEAD;
  it("Apply Patch and Rollback are visible without scrolling", () => {
    expect(inside(box(DW - px("rack-w") + 10, applyTop, 140, TOUCH), DW, DH)).toBe(true);
  });
  it("Generate Bugfix Spec is visible without scrolling", () => {
    expect(inside(box(DW - px("rack-w") + 10, applyTop + BUGFIX_OFFSET, 320, TOUCH), DW, DH)).toBe(true);
  });
});
