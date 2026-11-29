/**
 * Property 4: Guarded_Switch state machine is total and matches the transition table.
 *
 * **Validates: Requirements 5.5, 5.6, 5.7, 5.8, 5.9, 14.5**
 */
import * as fc from "fast-check";
import { describe, it, expect } from "vitest";
import {
  GUARDED_SWITCH_ACTIONS,
  GUARDED_SWITCH_STATES,
  guardedSwitchReducer,
} from "../guardedSwitchMachine.ts";

const stateArb = fc.constantFrom(...GUARDED_SWITCH_STATES);
const actionArb = fc.constantFrom(...GUARDED_SWITCH_ACTIONS);

describe("Property 4: guardedSwitchReducer", () => {
  it("is total: every (state, action) yields a defined GuardState", () => {
    fc.assert(
      fc.property(stateArb, actionArb, (state, action) => {
        expect(GUARDED_SWITCH_STATES).toContain(guardedSwitchReducer(state, action));
      }),
    );
  });

  it("ACTIVATE walks closed -> armed -> fired", () => {
    expect(guardedSwitchReducer("closed", "ACTIVATE")).toBe("armed");
    expect(guardedSwitchReducer("armed", "ACTIVATE")).toBe("fired");
  });

  it("ESCAPE closes only the armed state and leaves every other state unchanged", () => {
    fc.assert(
      fc.property(stateArb, (state) => {
        const next = guardedSwitchReducer(state, "ESCAPE");
        expect(next).toBe(state === "armed" ? "closed" : state);
      }),
    );
  });

  it("COMPLETE returns any state to closed", () => {
    fc.assert(
      fc.property(stateArb, (state) => {
        expect(guardedSwitchReducer(state, "COMPLETE")).toBe("closed");
      }),
    );
  });

  it("any action sequence keeps the state valid and fired is reached only via two ACTIVATEs from armed", () => {
    fc.assert(
      fc.property(fc.array(actionArb, { maxLength: 40 }), (actions) => {
        let state = guardedSwitchReducer("closed", "COMPLETE");
        for (const action of actions) {
          const next = guardedSwitchReducer(state, action);
          expect(GUARDED_SWITCH_STATES).toContain(next);
          if (next === "fired" && state !== "fired") {
            expect(state).toBe("armed");
            expect(action).toBe("ACTIVATE");
          }
          state = next;
        }
      }),
    );
  });
});
