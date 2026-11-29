/**
 * Property-based tests for SRE Dashboard panel helpers.
 *
 * **Validates: Requirements REQ-IS-009**
 *
 * Two properties under test:
 *   P1 — Blast radius score clamped display
 *   P2 — Security findings tag border
 */

import * as fc from "fast-check";
import { describe, it, expect } from "vitest";
import { scoreToPercent }  from "../BlastRadiusCard.tsx";
import { severityTagBorderColor } from "../../../design/components/alarmLogFormat.ts";

// ─── P1 — Blast radius score clamped display ──────────────────────────────────

describe("P1 — Blast radius score clamped display", () => {
  /**
   * **Validates: Requirements REQ-IS-009**
   *
   * For any blastRadiusScore in [0, 1], scoreToPercent returns
   * Math.round(score * 100) clamped to [0, 100].
   */
  it("scoreToPercent returns a value in [0, 100] for any score in [0, 1]", () => {
    fc.assert(
      fc.property(
        fc.float({ min: 0, max: 1, noNaN: true }),
        (score) => {
          const pct = scoreToPercent(score);
          expect(pct).toBeGreaterThanOrEqual(0);
          expect(pct).toBeLessThanOrEqual(100);
        },
      ),
      { numRuns: 200 },
    );
  });

  it("scoreToPercent equals Math.round(score * 100) for in-range inputs", () => {
    fc.assert(
      fc.property(
        fc.float({ min: 0, max: 1, noNaN: true }),
        (score) => {
          const expected = Math.min(100, Math.max(0, Math.round(score * 100)));
          expect(scoreToPercent(score)).toBe(expected);
        },
      ),
      { numRuns: 200 },
    );
  });
});

// ─── P2 — Security findings tag border ───────────────────────────────────────
type Severity = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
const severityArb = fc.constantFrom<Severity>("CRITICAL", "HIGH", "MEDIUM", "LOW");
describe("P2 — Security findings tag border", () => {
  /** **Validates: Requirements REQ-IS-009** */
  it("HIGH and CRITICAL use danger, every other severity uses caution", () => {
    fc.assert(
      fc.property(severityArb, (severity) => {
        const expected = severity === "HIGH" || severity === "CRITICAL" ? "danger" : "caution";
        expect(severityTagBorderColor(severity)).toBe(expected);
      }),
      { numRuns: 100 },
    );
  });
});
