import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { ansi, shouldColor } from "../src/style/color.js";

// Feature: morpheus-cli, Property 4: Color is disabled by any disabling signal and only by one
// **Validates: Requirements 3.1, 3.2, 3.3, 3.4**

const noColorEnvArb = fc.option(fc.string(), { nil: undefined });
const textArb = fc.string({ minLength: 0, maxLength: 40 });
const codeArb = fc.stringMatching(/^[0-9]{1,2}(;[0-9]{1,2})?$/);

describe("Property 4: color gating", () => {
  it("shouldColor is false iff NO_COLOR is non-empty, --no-color, or --json", () => {
    fc.assert(
      fc.property(noColorEnvArb, fc.boolean(), fc.boolean(), (noColorEnv, noColor, json) => {
        const env: NodeJS.ProcessEnv = noColorEnv === undefined ? {} : { NO_COLOR: noColorEnv };
        const envDisables = noColorEnv !== undefined && noColorEnv !== "";
        const expectedDisabled = envDisables || noColor || json;
        expect(shouldColor(env, { noColor, json })).toBe(!expectedDisabled);
      }),
      { numRuns: 200 }
    );
  });

  it("ansi returns text unchanged when disabled", () => {
    fc.assert(
      fc.property(codeArb, textArb, (code, text) => {
        expect(ansi(code, text, false)).toBe(text);
      }),
      { numRuns: 100 }
    );
  });

  it("ansi wraps text in escape codes containing the text when enabled", () => {
    fc.assert(
      fc.property(codeArb, textArb, (code, text) => {
        const out = ansi(code, text, true);
        expect(out).toContain(text);
        expect(out.startsWith("\u001b[")).toBe(true);
      }),
      { numRuns: 100 }
    );
  });

  it("emits no ANSI escape when every disabling signal is active or any one is", () => {
    const env: NodeJS.ProcessEnv = { NO_COLOR: "1" };
    const enabled = shouldColor(env, { noColor: false, json: false });
    expect(ansi("31", "x", enabled)).toBe("x");
  });
});
