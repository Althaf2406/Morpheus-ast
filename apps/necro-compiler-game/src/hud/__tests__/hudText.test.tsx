// @vitest-environment jsdom
/** Title plaque text: title, monsters-remaining headline, purified count and per-type chips. */
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { TitlePlaque } from "../TitlePlaque.tsx";
afterEach(cleanup);
const tally = (purified: number) => ({
  categories: [
    { category: "var", count: 2 },
    { category: "uncaught", count: 3 },
  ],
  purified,
});
describe("TitlePlaque", () => {
  it("renders the title, the headline 'Monsters 24 / 25' and the purified count", () => {
    render(<TitlePlaque tally={tally(1)} remaining={24} total={25} />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("NECRO-COMPILER");
    expect(screen.getByTestId("tally-remaining").textContent).toBe("Monsters 24 / 25");
    expect(screen.getByTestId("tally-purified").textContent).toBe("1");
    expect(screen.getByRole("status").textContent).not.toContain("Vulnerable");
  });
  it("lists one chip per type in tie order, each tinted by its room tint", () => {
    const { container } = render(<TitlePlaque tally={tally(0)} remaining={5} total={5} />);
    const chips = [...container.querySelectorAll<HTMLElement>(".iw-tally-chip")];
    expect(chips.map((c) => c.dataset["category"])).toEqual(["uncaught", "var"]);
    expect(chips.map((c) => c.textContent)).toEqual(["Uncaught 3", "Var 2"]);
    expect(chips[0]?.style.getPropertyValue("--iw-chip-tint")).toContain("--iw-tint-uncaught");
  });
});
