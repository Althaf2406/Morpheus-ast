import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import css from "../cliBand.css?raw";
import { CliBand } from "../CliBand";
import { CLI_COMMAND, CLI_RESULT_LINES } from "../specimenData";
import { fireEntry, installMotionMocks, observers } from "./ioMock";
/** Validates: Requirements 10.3, 10.4, 10.5, 10.6 */
const INTERVAL = 40;
const visible = (root: HTMLElement): string =>
  root.querySelector(".cli-band-command > span[aria-hidden='true']")?.textContent ?? "";
const results = (root: HTMLElement): HTMLElement =>
  root.querySelector(".cli-band-results") as HTMLElement;
/** Declaration blocks of every rule whose selector list contains `selector`, joined. */
function ruleBody(selector: string): string {
  return Array.from(css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g))
    .filter((m) => (m[1] ?? "").split(",").some((part) => part.trim() === selector))
    .map((m) => m[2] ?? "")
    .join("\n");
}
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
describe("CliBand while typing", () => {
  beforeEach(() => {
    installMotionMocks(false);
    vi.useFakeTimers();
  });
  it("renders the root id and the Body 3 label", () => {
    const { container } = render(<CliBand charIntervalMs={INTERVAL} />);
    expect(container.querySelector("section")?.id).toBe("cli-band");
    expect(screen.getByText("Body 3 · morpheus CLI", { selector: "p" })).toBeTruthy();
  });
  it("keeps the result lines hidden until the command is fully typed, then reveals all three", () => {
    const { container } = render(<CliBand charIntervalMs={INTERVAL} />);
    fireEntry(0, true);
    act(() => {
      vi.advanceTimersByTime(INTERVAL * (CLI_COMMAND.length - 1));
    });
    expect(results(container).dataset.done).toBe("false");
    act(() => {
      vi.advanceTimersByTime(INTERVAL);
    });
    expect(visible(container)).toBe(`$ ${CLI_COMMAND}`);
    expect(results(container).dataset.done).toBe("true");
    const lines = Array.from(container.querySelectorAll("li")).map((li) => li.textContent);
    expect(lines).toEqual(CLI_RESULT_LINES.map((l) => l.text));
    expect(lines).toHaveLength(3);
  });
  it("hides the full command text from sight and keeps it for assistive technology", () => {
    const { container } = render(<CliBand charIntervalMs={INTERVAL} />);
    const sr = container.querySelector(".cli-band-sr") as HTMLElement;
    expect(sr.textContent).toBe(CLI_COMMAND);
    expect(sr.getAttribute("aria-hidden")).toBeNull();
    expect(container.querySelector(".cli-band-command > span")?.getAttribute("aria-hidden")).toBe("true");
    const body = ruleBody(".cli-band-sr");
    expect(body).toMatch(/position:\s*absolute/);
    expect(body).toMatch(/width:\s*1px/);
    expect(body).toMatch(/height:\s*1px/);
    expect(body).toMatch(/clip-path:\s*inset\(50%\)/);
  });
});
describe("CliBand under reduced motion", () => {
  beforeEach(() => {
    installMotionMocks(true);
    vi.useFakeTimers();
  });
  it("renders the full command and all three lines at once, with no observer or timer", () => {
    const { container } = render(<CliBand charIntervalMs={INTERVAL} />);
    expect(visible(container)).toBe(`$ ${CLI_COMMAND}`);
    expect(results(container).dataset.done).toBe("true");
    expect(container.querySelectorAll("li")).toHaveLength(3);
    expect(observers).toHaveLength(0);
    expect(vi.getTimerCount()).toBe(0);
  });
});
describe("CliBand reserved height", () => {
  it("reserves min-height for the band, the command and each result line from first paint", () => {
    expect(ruleBody(".cli-band")).toMatch(/min-height:\s*calc\(var\(--s3\)\s*\*\s*7\)/);
    expect(ruleBody(".cli-band-command")).toMatch(/min-height:\s*var\(--s3\)/);
    expect(ruleBody(".cli-band-line")).toMatch(/min-height:\s*var\(--s3\)/);
  });
  it("hides pending result lines with visibility, which keeps their space", () => {
    const body = ruleBody('.cli-band-results[data-done="false"]');
    expect(body).toMatch(/visibility:\s*hidden/);
    expect(body).not.toMatch(/display:\s*none/);
  });
});
