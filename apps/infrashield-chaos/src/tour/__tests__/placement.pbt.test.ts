/**
 * Card placement is always fully inside the viewport (16px margin), for any target and viewport.
 */
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { CARD_MARGIN, placeCard } from "../placement";
import type { CardPlacement, Viewport } from "../placement";
const rectArb = fc.record({
  top: fc.integer({ min: -2000, max: 4000 }),
  left: fc.integer({ min: -2000, max: 4000 }),
  width: fc.integer({ min: 1, max: 4000 }),
  height: fc.integer({ min: 1, max: 4000 }),
});
const viewportArb = fc.record({
  width: fc.integer({ min: 320, max: 3000 }),
  height: fc.integer({ min: 320, max: 2000 }),
});
const cardArb = fc.record({
  width: fc.integer({ min: 100, max: 600 }),
  height: fc.integer({ min: 80, max: 900 }),
});
function expectInside(p: CardPlacement, vp: Viewport): void {
  expect(p.left).toBeGreaterThanOrEqual(CARD_MARGIN);
  expect(p.top).toBeGreaterThanOrEqual(CARD_MARGIN);
  expect(p.left + p.width).toBeLessThanOrEqual(vp.width - CARD_MARGIN);
  expect(p.top + p.height).toBeLessThanOrEqual(vp.height - CARD_MARGIN);
}
describe("placeCard", () => {
  it("keeps the card inside the viewport with a 16px margin", () => {
    fc.assert(
      fc.property(fc.option(rectArb, { nil: null }), viewportArb, cardArb, (target, vp, card) => {
        expectInside(placeCard(target, vp, card), vp);
      }),
      { numRuns: 500 },
    );
  });
  it("places the card fully visible beside the full-height Instrument Rack (1440x900)", () => {
    const vp = { width: 1440, height: 900 };
    const rack = { left: 1080, top: 0, width: 344, height: 900 };
    const p = placeCard(rack, vp, { width: 320, height: 200 });
    expectInside(p, vp);
    expect(p.centered).toBe(false);
    expect(p.left + p.width).toBeLessThanOrEqual(rack.left);
  });
  it("keeps the rack case visible at 1280x720", () => {
    const vp = { width: 1280, height: 720 };
    const p = placeCard({ left: 920, top: 0, width: 344, height: 720 }, vp, { width: 320, height: 200 });
    expectInside(p, vp);
  });
  it("anchors below a small target when there is room", () => {
    const p = placeCard({ top: 100, left: 100, width: 200, height: 50 }, { width: 1440, height: 900 }, { width: 320, height: 200 });
    expect(p.centered).toBe(false);
    expect(p.top).toBe(162);
  });
  it("keeps a bottom-edge target (load controls) visible", () => {
    const vp = { width: 1440, height: 900 };
    const p = placeCard({ top: 840, left: 16, width: 300, height: 44 }, vp, { width: 320, height: 200 });
    expectInside(p, vp);
    expect(p.top + p.height).toBeLessThanOrEqual(840 - 12);
  });
  it("keeps the card visible at 375x812", () => {
    const vp = { width: 375, height: 812 };
    expectInside(placeCard({ top: 0, left: 0, width: 375, height: 812 }, vp, { width: 320, height: 240 }), vp);
  });
});
