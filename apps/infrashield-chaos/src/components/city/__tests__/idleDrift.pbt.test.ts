import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  IDLE_DRIFT_DELAY_MS,
  driftOffset,
  idleState,
  isIdleDriftActive,
  recordInteraction,
} from '../idleDrift';

// Feature: infrashield-visual-world, Property 21: Idle drift is active iff 10 seconds have elapsed since the last interaction and motion is not reduced
// **Validates: Requirements 13.5, 13.6, 13.7**

const timeArb = fc.integer({ min: 0, max: 1_000_000_000 });
const gapArb = fc.integer({ min: 0, max: 100_000 });

describe('Property 21: idle drift activation', () => {
  it('is active iff motion is not reduced and at least 10000 ms have elapsed', () => {
    fc.assert(
      fc.property(timeArb, gapArb, fc.boolean(), (last, gap, reduced) => {
        const active = isIdleDriftActive(last, last + gap, reduced);
        expect(active).toBe(!reduced && gap >= IDLE_DRIFT_DELAY_MS);
      }),
      { numRuns: 100 },
    );
  });

  it('flips exactly at the 10000 ms boundary', () => {
    fc.assert(
      fc.property(timeArb, (last) => {
        expect(isIdleDriftActive(last, last + IDLE_DRIFT_DELAY_MS - 1, false)).toBe(false);
        expect(isIdleDriftActive(last, last + IDLE_DRIFT_DELAY_MS, false)).toBe(true);
      }),
      { numRuns: 100 },
    );
  });

  it('an interaction resets the timer so drift is inactive until 10 s pass again', () => {
    fc.assert(
      fc.property(timeArb, gapArb, gapArb, (start, idleGap, afterGap) => {
        const before = idleState(start);
        const interactAt = start + idleGap;
        const after = recordInteraction(before, interactAt);
        const now = interactAt + afterGap;
        expect(after.lastInteractionMs).toBe(interactAt);
        expect(isIdleDriftActive(after.lastInteractionMs, now, false)).toBe(
          afterGap >= IDLE_DRIFT_DELAY_MS,
        );
        if (afterGap < IDLE_DRIFT_DELAY_MS) {
          expect(driftOffset(after, now, false).azimuth).toBe(0);
        }
      }),
      { numRuns: 100 },
    );
  });

  it('drift offset is 0 whenever drift is inactive', () => {
    fc.assert(
      fc.property(timeArb, gapArb, fc.boolean(), (last, gap, reduced) => {
        const now = last + gap;
        const offset = driftOffset(idleState(last), now, reduced);
        if (!isIdleDriftActive(last, now, reduced)) {
          expect(offset.azimuth).toBe(0);
        } else {
          expect(offset.azimuth).toBeGreaterThanOrEqual(0);
        }
      }),
      { numRuns: 100 },
    );
  });
});
