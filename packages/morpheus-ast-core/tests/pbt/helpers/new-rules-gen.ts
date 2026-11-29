/**
 * Shared generators for the new-rule property tests.
 */
import * as fc from "fast-check";
import type { FindingCategory } from "../../../src/contracts.js";

export const RUNS = Math.max(100, Number(process.env["FC_RUNS"] ?? "100"));
export const NEW_CATEGORIES: readonly FindingCategory[] = ["LOOSE_EQUALITY", "EMPTY_CATCH", "VAR_DECLARATION"];

/** One body statement per entry; each triggers (or not) one of the new rules. */
const statement = fc.constantFrom(
  "if (a == b) { sink(1); }",
  "if (a != 0) { sink(2); }",
  "if (a === b) { sink(3); }",
  "try { sink(4); } catch (e) {}",
  "try { sink(5); } catch (e) { /* ignored */ }",
  "try { sink(6); } catch (e) { sink(7); }",
  "var v1 = 1; sink(v1);",
  "var v2 = a; sink(v2);",
  "var v3 = 0; v3 = 2; sink(v3);",
  "const k = 1; sink(k);"
);
const functionBody = fc.array(statement, { maxLength: 6 });

export const sourceArb = fc.array(functionBody, { minLength: 1, maxLength: 3 }).map((bodies) =>
  [
    "declare function sink(n: unknown): void;",
    ...bodies.map((body, i) => `function f${i}(a: unknown, b: unknown) {\n  ${body.join("\n  ")}\n}`),
    "",
  ].join("\n")
);
