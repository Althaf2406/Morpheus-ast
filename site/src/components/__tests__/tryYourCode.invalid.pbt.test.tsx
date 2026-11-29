import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as fc from "fast-check";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { REPO_FORMAT_HINT, parseRepoReference } from "../../repoLink";
import { TryYourCode } from "../TryYourCode";
// Arbitraries equivalent to those in ../../repoLink.invalid.pbt.test.ts
const VALID_CHAR = fc.constantFrom(
  ..."abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789._-".split(""),
);
const BAD_CHAR = fc.constantFrom(..."!@#$%^&*()+=,;:'\"<>?|\\~`[]{}".split(""));
const validSegment = fc.stringOf(VALID_CHAR, { minLength: 1, maxLength: 12 });
const shortValid = fc.stringOf(VALID_CHAR, { maxLength: 6 });
const invalidSegment = fc
  .tuple(shortValid, BAD_CHAR, shortValid)
  .map(([a, bad, b]) => `${a}${bad}${b}`);
const notGithubHost = (s: string): boolean => !/github\.com/i.test(s);
const emptyString = fc.constant("");
const whitespaceOnly = fc.stringOf(
  fc.constantFrom(" ", "\t", "\n", "\r", "\v", "\f", "\u00a0", "\u2003", "\u3000", "\ufeff"),
  { minLength: 1, maxLength: 20 },
);
const noSlashGarbage = fc.string({ maxLength: 40 }).filter((s) => !s.includes("/"));
const badCharacterPair = fc
  .tuple(fc.boolean(), validSegment, invalidSegment)
  .map(([ownerBad, good, bad]) => (ownerBad ? `${bad}/${good}` : `${good}/${bad}`))
  .filter((s) => s.trim() !== "" && notGithubHost(s));
const malformedShape = fc
  .tuple(validSegment, validSegment, validSegment)
  .chain(([a, b, c]) =>
    fc.constantFrom(
      `${a}/`,
      `/${a}`,
      `/${a}/${b}`,
      `${a}//${b}`,
      `${a}/${b}//`,
      `${a}/${b}/${c}`,
      `${a}/${b}/${c}/`,
      `./${a}`,
      `${a}/.`,
      `../${a}`,
      `${a}/..`,
      "../..",
      "./.",
      "/",
      "//",
    ),
  )
  .filter(notGithubHost);
const malformedUrl = fc
  .tuple(validSegment, invalidSegment)
  .chain(([good, bad]) =>
    fc.constantFrom(
      "https://github.com",
      "https://github.com/",
      `https://github.com/${good}`,
      `https://github.com/${good}/`,
      `https://github.com/${bad}/${good}`,
      `https://github.com/${good}/${bad}`,
      `https://github.com/${good}/${good}/extra`,
      `ftp://github.com/${good}/${good}`,
      `https://example.com/${good}/${good}`,
    ),
  );
// jsdom strips line breaks from single-line inputs, which could turn an
// invalid string into a valid one, so generated values exclude them.
const invalidReference = fc
  .oneof(emptyString, whitespaceOnly, noSlashGarbage, badCharacterPair, malformedShape, malformedUrl)
  .filter((s) => !/[\r\n]/.test(s) && parseRepoReference(s) === null);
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
describe("TryYourCode invalid submission", () => {
  // Feature: landing-two-worlds, Property 3: Invalid repository submission always shows the hint and keeps the value
  // **Validates: Requirements 3.3, 3.4**
  it("Property 3: shows the hint in the polite live region, keeps the value, and does not navigate", () => {
    fc.assert(
      fc.property(invalidReference, buttonArb, (text, label) => {
        cleanup();
        assign.mockClear();
        render(<TryYourCode />);
        const input = screen.getByLabelText<HTMLInputElement>("GitHub repository");
        fireEvent.change(input, { target: { value: text } });
        const before = input.value;
        fireEvent.click(screen.getByRole("button", { name: label }));
        const region = document.querySelector('[aria-live="polite"]');
        expect(region).not.toBeNull();
        expect(region?.textContent).toBe(REPO_FORMAT_HINT);
        expect(input.value).toBe(before);
        expect(input.value).toBe(text);
        expect(assign).not.toHaveBeenCalled();
      }),
      { numRuns: 100 },
    );
  });
});
