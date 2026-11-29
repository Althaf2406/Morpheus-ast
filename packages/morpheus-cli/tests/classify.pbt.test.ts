import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { createEngine } from "morpheus-ast-core";
import { classifyTarget } from "../src/target/classify.js";

// Feature: morpheus-cli, Property 6: Target classification matches exactly one kind, local before remote
// **Validates: Requirements 5.1, 5.2**

const { parseRepositoryRef } = createEngine();

const segmentArb = fc.stringMatching(/^[A-Za-z0-9_.-]{1,12}$/);
const plainRefArb = fc.tuple(segmentArb, segmentArb).map(([o, n]) => `${o}/${n}`);
const urlRefArb = fc
  .tuple(segmentArb, segmentArb)
  .map(([o, n]) => `https://github.com/${o}/${n}`);
const remoteShapeArb = fc.oneof(plainRefArb, urlRefArb);
// A leading "@" is outside both reference grammars, so these never parse.
const otherArb = fc.string({ maxLength: 30 }).map((s) => `@${s}`);

const exists = (): boolean => true;
const missing = (): boolean => false;

describe("Property 6: target classification", () => {
  it("returns local for any value whose path exists, even a remote-shaped one", () => {
    fc.assert(
      fc.property(fc.oneof(remoteShapeArb, otherArb), (value) => {
        expect(classifyTarget(value, exists, parseRepositoryRef)).toEqual({
          kind: "local",
          path: value,
        });
      }),
      { numRuns: 100 }
    );
  });

  it("returns remote for a missing path shaped like owner/repo or a github.com URL", () => {
    fc.assert(
      fc.property(remoteShapeArb, (value) => {
        expect(classifyTarget(value, missing, parseRepositoryRef)).toEqual({
          kind: "remote",
          ref: value,
        });
      }),
      { numRuns: 100 }
    );
  });

  it("returns local for a missing path that is not a repository reference", () => {
    fc.assert(
      fc.property(otherArb, (value) => {
        expect(classifyTarget(value, missing, parseRepositoryRef)).toEqual({
          kind: "local",
          path: value,
        });
      }),
      { numRuns: 100 }
    );
  });

  it("checks pathExists with the exact input value", () => {
    fc.assert(
      fc.property(remoteShapeArb, (value) => {
        const seen: string[] = [];
        classifyTarget(value, (p) => (seen.push(p), false), parseRepositoryRef);
        expect(seen).toEqual([value]);
      }),
      { numRuns: 50 }
    );
  });
});
