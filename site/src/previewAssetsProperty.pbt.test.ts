import { existsSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { HALVES } from "./components/Hero";

// Resolved from the site package root (vitest runs with cwd = site/).
const PUBLIC_DIR = resolve(process.cwd(), "public");
const PREVIEWS_DIR = resolve(PUBLIC_DIR, "previews");

const previewSrcs: readonly string[] = HALVES.map((half) => half.previewSrc);

describe("preview asset references", () => {
  // Feature: landing-two-worlds, Property 14: Every referenced preview image exists on disk
  // **Validates: Requirements 14.1, 14.3**
  it("Property 14: every previewSrc resolves to an existing file under site/public/previews/", () => {
    expect(previewSrcs.length).toBeGreaterThan(0);

    fc.assert(
      fc.property(fc.constantFrom(...previewSrcs), (src) => {
        const absolute = resolve(PUBLIC_DIR, src.replace(/^\/+/, ""));
        expect(absolute.startsWith(PREVIEWS_DIR + "/")).toBe(true);
        expect(existsSync(absolute), `${src} is missing under site/public/previews/`).toBe(true);
        expect(statSync(absolute).isFile()).toBe(true);
      }),
      { numRuns: 100 },
    );
  });
});
