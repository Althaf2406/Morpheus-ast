/**
 * Property-based test: the Annunciator renders exactly the target-and-affected lamp set,
 * colored by kind, in Reveal_Order.
 *
 * **Feature: infrashield-visual-world, Property 7: Annunciator renders exactly the target-and-affected lamp set, colored by kind, in Reveal_Order**
 * **Validates: Requirements 6.6, 6.7, 6.8, 14.8**
 */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { Annunciator } from "../Annunciator.tsx";
import { litIdsFromCount, orderLamps } from "../annunciatorOrder.ts";

const idArb = fc.stringMatching(/^[a-z][a-z0-9]{0,7}$/);

interface RenderedLamp {
  readonly kind: string;
  readonly lit: string;
  readonly tone: string;
  readonly label: string;
}

function parseLamps(html: string): RenderedLamp[] {
  const out: RenderedLamp[] = [];
  const re = /<li\b[^>]*data-kind="([^"]*)"[^>]*data-lit="([^"]*)"[^>]*>(.*?)<\/li>/g;
  for (const m of html.matchAll(re)) {
    const inner = m[3] ?? "";
    const tone = /is-led--(danger|caution|safe)/.exec(inner)?.[1] ?? "";
    const label = /<span class="is-label is-lamp__text">(.*?)<\/span>/.exec(inner)?.[1] ?? "";
    out.push({ kind: m[1] ?? "", lit: m[2] ?? "", tone, label });
  }
  return out;
}

describe("Property 7: Annunciator lamp set, color, and Reveal_Order", () => {
  it("renders one lamp per id in [target, ...affected], target first, colored by kind", () => {
    fc.assert(
      fc.property(idArb, fc.array(idArb, { maxLength: 12 }), fc.nat(20), (target, affected, count) => {
        const lamps = orderLamps(target, affected, (id) => id);
        const expectedIds = [target, ...affected.filter((id, i) => id !== target && affected.indexOf(id) === i)];
        expect(lamps.map((l) => l.id)).toEqual(expectedIds);
        expect(lamps[0]?.kind).toBe("target");
        expect(lamps.slice(1).every((l) => l.kind === "affected")).toBe(true);

        const lit = litIdsFromCount(lamps, count);
        expect(lit.size).toBe(Math.min(count, lamps.length));
        expect([...lit]).toEqual(expectedIds.slice(0, lit.size));

        const html = renderToStaticMarkup(createElement(Annunciator, { lamps, litIds: lit }));
        const rendered = parseLamps(html);
        expect(rendered.map((r) => r.label)).toEqual(expectedIds);
        rendered.forEach((r, i) => {
          expect(r.kind).toBe(i === 0 ? "target" : "affected");
          expect(r.tone).toBe(i === 0 ? "danger" : "caution");
          expect(r.lit).toBe(i < lit.size ? "true" : "false");
        });
      }),
      { numRuns: 100 },
    );
  });

  it("renders no lamps when there is no target and no affected ids", () => {
    const lamps = orderLamps(null, [], (id) => id);
    const html = renderToStaticMarkup(createElement(Annunciator, { lamps, litIds: new Set<string>() }));
    expect(parseLamps(html)).toHaveLength(0);
  });
});
