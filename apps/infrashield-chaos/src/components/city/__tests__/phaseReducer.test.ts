import { describe, expect, it } from "vitest";
import { PHASE_DURATION_MS, phaseState } from "../phaseReducer";

// --- Fixtures ---

const ORDER = ["a", "b"] as const; // three 600 ms windows: target, a, b
const D = PHASE_DURATION_MS.fault;

describe("phaseState: idle", () => {
  it("is the calm state whatever the inputs", () => {
    const state = phaseState("idle", 900, ORDER, false);
    expect(state).toEqual({
      targetLit: true,
      beaconOn: false,
      groundRingProgress: 0,
      litAffectedIds: [],
      strobeProgress: 0,
    });
    expect(phaseState("idle", 0, ORDER, true)).toEqual(state);
  });
});

describe("phaseState: fault", () => {
  it("starts with the target lit and nothing else happening", () => {
    expect(phaseState("fault", 0, ORDER, false)).toEqual({
      targetLit: true,
      beaconOn: false,
      groundRingProgress: 0,
      litAffectedIds: [],
      strobeProgress: 0,
    });
  });

  it("cuts the target lights, starts the beacon and the pulse at the midpoint", () => {
    expect(phaseState("fault", D / 2, ORDER, false)).toEqual({
      targetLit: false,
      beaconOn: true,
      groundRingProgress: 0.5,
      litAffectedIds: [],
      strobeProgress: 0.5,
    });
  });

  it("reveals affected ids one window at a time, in order", () => {
    expect(phaseState("fault", 1200, ORDER, false).litAffectedIds).toEqual(["a"]);
    expect(phaseState("fault", 1199, ORDER, false).litAffectedIds).toEqual([]);
  });

  it("ends with every affected id revealed and progress at 1", () => {
    expect(phaseState("fault", D, ORDER, false)).toEqual({
      targetLit: false,
      beaconOn: true,
      groundRingProgress: 1,
      litAffectedIds: ["a", "b"],
      strobeProgress: 1,
    });
  });

  it("clamps elapsed time below 0 and above the duration", () => {
    expect(phaseState("fault", -500, ORDER, false)).toEqual(phaseState("fault", 0, ORDER, false));
    expect(phaseState("fault", D * 5, ORDER, false)).toEqual(phaseState("fault", D, ORDER, false));
    expect(phaseState("fault", Infinity, ORDER, false)).toEqual(phaseState("fault", D, ORDER, false));
    expect(phaseState("fault", -Infinity, ORDER, false)).toEqual(phaseState("fault", 0, ORDER, false));
  });

  it("handles an empty affected list: the target step spans the whole phase", () => {
    expect(phaseState("fault", D / 2, [], false).litAffectedIds).toEqual([]);
    expect(phaseState("fault", D, [], false)).toMatchObject({ targetLit: false, litAffectedIds: [] });
  });
});

describe("phaseState: patch", () => {
  it("starts with the target dark, the beacon on, and all affected ids still out", () => {
    expect(phaseState("patch", 0, ORDER, false)).toEqual({
      targetLit: false,
      beaconOn: true,
      groundRingProgress: 0,
      litAffectedIds: ["a", "b"],
      strobeProgress: 0,
    });
  });

  it("re-lights the target first, then affected ids in order", () => {
    expect(phaseState("patch", 600, ORDER, false)).toMatchObject({ targetLit: true, litAffectedIds: ["b"] });
    expect(phaseState("patch", 1200, ORDER, false)).toMatchObject({ targetLit: true, litAffectedIds: [] });
  });

  it("ends calm with the beacon off", () => {
    expect(phaseState("patch", PHASE_DURATION_MS.patch, ORDER, false)).toEqual({
      targetLit: true,
      beaconOn: false,
      groundRingProgress: 0,
      litAffectedIds: [],
      strobeProgress: 0,
    });
  });

  it("handles an empty affected list", () => {
    expect(phaseState("patch", 0, [], false)).toMatchObject({ targetLit: false, litAffectedIds: [] });
    expect(phaseState("patch", PHASE_DURATION_MS.patch, [], false)).toMatchObject({ targetLit: true, beaconOn: false });
  });
});

describe("phaseState: rollback", () => {
  it("starts where patch ends and ends where patch starts", () => {
    expect(phaseState("rollback", 0, ORDER, false)).toEqual(phaseState("patch", PHASE_DURATION_MS.patch, ORDER, false));
    expect(phaseState("rollback", PHASE_DURATION_MS.rollback, ORDER, false)).toEqual(phaseState("patch", 0, ORDER, false));
  });

  it("is the time-reverse of patch at the midpoint", () => {
    const mid = PHASE_DURATION_MS.rollback / 2;
    expect(phaseState("rollback", mid, ORDER, false)).toEqual(phaseState("patch", mid, ORDER, false));
  });

  it("handles an empty affected list", () => {
    expect(phaseState("rollback", PHASE_DURATION_MS.rollback, [], false)).toMatchObject({ targetLit: false, beaconOn: true });
  });
});

describe("phaseState: reduced motion", () => {
  it("shows the end state of each phase whatever the elapsed time", () => {
    for (const phase of ["fault", "patch", "rollback"] as const) {
      const end = phaseState(phase, PHASE_DURATION_MS[phase], ORDER, false);
      expect(phaseState(phase, 0, ORDER, true)).toEqual(end);
      expect(phaseState(phase, 700, ORDER, true)).toEqual(end);
      expect(phaseState(phase, Number.NaN, ORDER, true)).toEqual(end);
    }
  });
});

describe("phaseState: non-finite elapsed time", () => {
  it("treats NaN as 0 when motion is not reduced", () => {
    for (const phase of ["fault", "patch", "rollback"] as const) {
      expect(phaseState(phase, Number.NaN, ORDER, false)).toEqual(phaseState(phase, 0, ORDER, false));
    }
  });

  it("never produces a NaN progress value", () => {
    const state = phaseState("fault", Number.NaN, ORDER, false);
    expect(Number.isNaN(state.groundRingProgress)).toBe(false);
    expect(Number.isNaN(state.strobeProgress)).toBe(false);
  });
});
