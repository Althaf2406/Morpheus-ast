import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as fc from "fast-check";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { formatRepoSlug, parseRepoReference } from "../../repoLink";
import type { RepoSlug } from "../../repoLink";
import { TryYourCode } from "../TryYourCode";

// Arbitraries equivalent to those in ../../repoLink.pbt.test.ts
const SEGMENT_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789._-".split("");

const segmentArb = fc
  .array(fc.constantFrom(...SEGMENT_CHARS), { minLength: 1, maxLength: 40 })
  .map((chars) => chars.join(""))
  .filter((s) => s !== "." && s !== "..");

// A trailing ".git" is stripped by the URL form, so URL-form names avoid it.
const urlNameArb = segmentArb.filter((s) => !s.toLowerCase().endsWith(".git"));

const slugArb = fc.record({ owner: segmentArb, name: segmentArb });
const urlSlugArb = fc.record({ owner: segmentArb, name: urlNameArb });

const plainArb: fc.Arbitrary<{ slug: RepoSlug; text: string }> = slugArb.map((slug) => ({
  slug,
  text: formatRepoSlug(slug),
}));

const urlArb: fc.Arbitrary<{ slug: RepoSlug; text: string }> = fc
  .tuple(
    urlSlugArb,
    fc.constantFrom("https://github.com/", "http://github.com/", "https://www.github.com/", "github.com/"),
    fc.constantFrom("", "/", ".git"),
  )
  .map(([slug, prefix, suffix]) => ({ slug, text: `${prefix}${formatRepoSlug(slug)}${suffix}` }));

const validInputArb = fc.oneof(plainArb, urlArb);
const buttonArb = fc.constantFrom("Open as dungeon", "Open as city");

const assign = vi.fn();

beforeEach(() => {
  assign.mockClear();
  vi.stubGlobal("location", { assign });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("TryYourCode valid submission", () => {
  // Feature: landing-two-worlds, Property 2: Valid repository submission always yields a correctly embedded URL
  // **Validates: Requirements 3.2**
  it("Property 2: the produced app URL's repo param parses back to the same RepoSlug", () => {
    fc.assert(
      fc.property(validInputArb, buttonArb, ({ slug, text }, label) => {
        cleanup();
        assign.mockClear();
        render(<TryYourCode />);
        const input = screen.getByLabelText("GitHub repository");
        fireEvent.change(input, { target: { value: text } });
        fireEvent.click(screen.getByRole("button", { name: label }));

        expect(assign).toHaveBeenCalledTimes(1);
        const url = String(assign.mock.calls[0][0]);
        const query = url.slice(url.indexOf("?") + 1);
        const repoParam = new URLSearchParams(query).get("repo");
        expect(repoParam).not.toBeNull();
        expect(parseRepoReference(repoParam as string)).toEqual(slug);
        expect(screen.queryByRole("alert")).toBeNull();
      }),
      { numRuns: 100 },
    );
  });
});
