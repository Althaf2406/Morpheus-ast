import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { REPO_FORMAT_HINT } from "../../repoLink";
import { TryYourCode } from "../TryYourCode";

const assign = vi.fn();

beforeEach(() => {
  assign.mockClear();
  vi.stubGlobal("location", { assign });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function input(): HTMLInputElement {
  return screen.getByLabelText("GitHub repository") as HTMLInputElement;
}

describe("TryYourCode", () => {
  it("fills the input when an example chip is clicked", () => {
    render(<TryYourCode />);
    fireEvent.click(screen.getByRole("button", { name: "expressjs/cors" }));
    expect(input().value).toBe("expressjs/cors");
  });

  it("shows the format hint as an alert and does not navigate on invalid input", () => {
    render(<TryYourCode />);
    fireEvent.change(input(), { target: { value: "not a repo" } });
    fireEvent.click(screen.getByRole("button", { name: "Open as dungeon" }));
    expect(screen.getByRole("alert").textContent).toBe(REPO_FORMAT_HINT);
    expect(assign).not.toHaveBeenCalled();
  });

  it("treats empty input as invalid on form submit", () => {
    render(<TryYourCode />);
    fireEvent.submit(input().closest("form") as HTMLFormElement);
    expect(screen.getByRole("alert").textContent).toBe(REPO_FORMAT_HINT);
    expect(assign).not.toHaveBeenCalled();
  });

  it("opens the dungeon app with the repo param", () => {
    render(<TryYourCode />);
    fireEvent.change(input(), { target: { value: "expressjs/cors" } });
    fireEvent.click(screen.getByRole("button", { name: "Open as dungeon" }));
    expect(assign).toHaveBeenCalledTimes(1);
    expect(assign).toHaveBeenCalledWith("https://necro-compiler.vercel.app?repo=expressjs/cors");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("opens the city app with the repo param from a github URL", () => {
    render(<TryYourCode />);
    fireEvent.change(input(), { target: { value: "https://github.com/sindresorhus/ky.git" } });
    fireEvent.click(screen.getByRole("button", { name: "Open as city" }));
    expect(assign).toHaveBeenCalledWith("https://infrashield-3d.vercel.app?repo=sindresorhus/ky");
  });
});

describe("TryYourCode actions, live region and value retention", () => {
  const DUNGEON = "https://necro-compiler.vercel.app";
  const CITY = "https://infrashield-3d.vercel.app";

  it("sends each action to its own app base URL", () => {
    render(<TryYourCode />);
    fireEvent.change(input(), { target: { value: "expressjs/cors" } });
    fireEvent.click(screen.getByRole("button", { name: "Open as dungeon" }));
    fireEvent.click(screen.getByRole("button", { name: "Open as city" }));
    fireEvent.submit(input().closest("form") as HTMLFormElement);
    expect(assign.mock.calls).toEqual([
      [`${DUNGEON}?repo=expressjs/cors`],
      [`${CITY}?repo=expressjs/cors`],
      [`${DUNGEON}?repo=expressjs/cors`],
    ]);
  });

  it("keeps the error region aria-live polite before and after an error", () => {
    render(<TryYourCode />);
    const region = document.getElementById("try-code-message") as HTMLElement;
    expect(region.getAttribute("aria-live")).toBe("polite");
    expect(input().getAttribute("aria-describedby")).toBe("try-code-message");
    fireEvent.click(screen.getByRole("button", { name: "Open as city" }));
    expect(screen.getByRole("alert")).toBe(region);
    expect(region.getAttribute("aria-live")).toBe("polite");
  });

  it("keeps the entered value after an invalid submit from every action", () => {
    render(<TryYourCode />);
    fireEvent.change(input(), { target: { value: "not a repo" } });
    fireEvent.click(screen.getByRole("button", { name: "Open as dungeon" }));
    expect(input().value).toBe("not a repo");
    fireEvent.click(screen.getByRole("button", { name: "Open as city" }));
    expect(input().value).toBe("not a repo");
    fireEvent.submit(input().closest("form") as HTMLFormElement);
    expect(input().value).toBe("not a repo");
    expect(input().getAttribute("aria-invalid")).toBe("true");
    expect(assign).not.toHaveBeenCalled();
  });
});
