import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { probeWebGL } from "../webglProbe.ts";

type Behavior = "null" | "throw" | "context";

/** Builds a canvas double whose getContext follows the per-kind behaviors. */
function fakeCanvas(webgl2: Behavior, webgl: Behavior): HTMLCanvasElement {
  const getContext = (kind: string): unknown => {
    const b = kind === "webgl2" ? webgl2 : webgl;
    if (b === "throw") throw new Error("context creation failed");
    return b === "null" ? null : {};
  };
  return { getContext } as unknown as HTMLCanvasElement;
}

const behavior = fc.constantFrom<Behavior>("null", "throw", "context");

describe("probeWebGL", () => {
  it("returns ok for a created context", () => {
    expect(probeWebGL(fakeCanvas("context", "null"))).toEqual({ ok: true });
  });

  it("falls back to webgl when webgl2 is null", () => {
    expect(probeWebGL(fakeCanvas("null", "context"))).toEqual({ ok: true });
  });

  it("returns not ok for a null context", () => {
    expect(probeWebGL(fakeCanvas("null", "null"))).toEqual({ ok: false });
  });

  it("returns not ok when getContext throws", () => {
    expect(probeWebGL(fakeCanvas("throw", "context"))).toEqual({ ok: false });
  });

  /**
   * Property 3 (probe part): the result is a total function of the canvas behavior.
   * **Validates: Requirements 3.2, 3.10, 3.11, 3.12, 5.3**
   */
  it("never throws and is ok exactly when the first non-null context is created", () => {
    fc.assert(
      fc.property(behavior, behavior, (a, b) => {
        const result = probeWebGL(fakeCanvas(a, b));
        const expected = a === "throw" ? false : a === "context" ? true : b === "context";
        expect(result.ok).toBe(expected);
      }),
      { numRuns: 100 },
    );
  });
});
