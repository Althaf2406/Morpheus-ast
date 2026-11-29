import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { SCAN_COMMAND, ScanSnippet } from "../ScanSnippet";

afterEach(cleanup);

describe("ScanSnippet", () => {
  it("first line of the code block equals the command", () => {
    const { container } = render(<ScanSnippet />);
    const code = container.querySelector("code");
    expect(code).not.toBeNull();
    const firstLine = (code?.textContent ?? "").split("\n")[0];
    expect(firstLine).toBe(`$ ${SCAN_COMMAND}`);
  });

  it("shows at most 14 lines including the command, and a caption", () => {
    const { container } = render(<ScanSnippet />);
    const lines = (container.querySelector("code")?.textContent ?? "").split("\n");
    expect(lines.length).toBeLessThanOrEqual(14);
    expect(lines.some((l) => l.trim() === "")).toBe(false);
    expect(screen.getByText("Real output, trimmed.")).toBeTruthy();
  });
  it("container is a focusable, labeled region", () => {
    render(<ScanSnippet />);
    const region = screen.getByRole("region", { name: /scan output/i });
    expect(region.getAttribute("tabindex")).toBe("0");
    expect((region as HTMLElement).tabIndex).toBe(0);
    expect(region.getAttribute("aria-label")?.length).toBeGreaterThan(0);
  });

  it("shows no illustrative label because the output is real captured output", () => {
    const { container } = render(<ScanSnippet />);
    expect(container.textContent?.toLowerCase()).not.toContain("illustrative");
    expect(screen.queryByText(/illustrative/i)).toBeNull();
  });
});
