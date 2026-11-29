// @vitest-environment jsdom
/** Grimoire rendering: entry creation, strikethrough with retention, re-cast, clear on load, empty state (REQ 6.1-6.7). */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import type { EntityTarget } from "../../spells/entityIndex.ts";
import { Grimoire } from "../Grimoire.tsx";
import { initialSpellState, spellReducer, type SpellAction, type SpellState } from "../../spells/spellState.ts";

afterEach(cleanup);

const outcome = (n: number) => ({ mutationId: `m${n}`, filePath: `src/f${n}.ts`, splicesApplied: n });
const cast = (id: string, title: string, n: number): SpellAction[] => [
  { type: "CAST_START", entityId: id },
  { type: "CAST_SUCCESS", entityId: id, title, outcome: outcome(n) },
];
const undo: SpellAction[] = [{ type: "UNDO_START" }, { type: "UNDO_SUCCESS" }];
const run = (actions: readonly SpellAction[]): SpellState => actions.reduce(spellReducer, initialSpellState);
const items = () => screen.queryAllByRole("listitem");

describe("Grimoire", () => {
  it("shows the empty-state message when nothing was cast", () => {
    render(<Grimoire history={initialSpellState.history} />);
    expect(screen.getByText("No spells cast yet.")).toBeTruthy();
    expect(items()).toHaveLength(0);
  });

  it("lists a cast as an active entry", () => {
    render(<Grimoire history={run(cast("a", "Purge", 2)).history} />);
    const [item] = items();
    expect(item?.getAttribute("data-undone")).toBe("false");
    expect(item?.textContent).toContain("Purge");
    expect(item?.textContent).toContain("src/f2.ts");
    expect(item?.textContent).toContain("2 splices");
  });

  it("keeps an undone entry, marked undone and struck through", () => {
    render(<Grimoire history={run([...cast("a", "Purge", 1), ...undo]).history} />);
    const [item] = items();
    expect(items()).toHaveLength(1);
    expect(item?.getAttribute("data-undone")).toBe("true");
    expect(item?.className).toContain("iw-grimoire__entry--undone");
    expect(item?.textContent).toContain("Undone");
    expect(item?.textContent).toContain("1 splice");
    expect(item?.textContent).not.toContain("1 splices");
  });

  it("adds a new entry on re-cast, newest first, and keeps the undone one", () => {
    render(<Grimoire history={run([...cast("a", "First", 1), ...undo, ...cast("a", "Again", 3)]).history} />);
    const list = items();
    expect(list).toHaveLength(2);
    expect(list[0]?.textContent).toContain("Again");
    expect(list[0]?.getAttribute("data-undone")).toBe("false");
    expect(list[1]?.textContent).toContain("First");
    expect(list[1]?.getAttribute("data-undone")).toBe("true");
  });

  it("is cleared on load: the initial state is empty and Game keys Dungeon by repository version", () => {
    expect(initialSpellState.history).toEqual([]);
    const game = readFileSync(resolve(__dirname, "../../Game.tsx"), "utf8");
    expect(game).toMatch(/key=\{[^}]*version/);
  });
  it("renders the recorded cast time of an entry (REQ 6.2)", () => {
    const stamp = Date.UTC(2026, 0, 2, 3, 4, 5);
    const { container } = render(
      <Grimoire history={run(cast("a", "Purge", 2)).history} timestamps={new Map([[0, stamp]])} />,
    );
    expect(container.querySelector("time")?.getAttribute("datetime")).toBe(new Date(stamp).toISOString());
  });
  it("headlines the spell name with the target function and file, and right-aligns the time", () => {
    const history = run(cast("a", "Unused variable", 2)).history;
    const target = {
      entity: { entityId: "a", type: "POLTERGEIST_DEMON" },
      room: { functionName: "handler", filePath: "src/f2.ts" },
    } as unknown as EntityTarget;
    const { container } = render(
      <Grimoire history={history} timestamps={new Map([[0, 0]])} targets={new Map([[0, target]])} />,
    );
    const head = container.querySelector(".iw-grimoire__head");
    expect(head?.querySelector(".iw-grimoire__name")?.textContent).toBe("Rite of Rethrown Errors");
    expect(head?.querySelector("time")).not.toBeNull();
    expect(container.querySelector(".iw-grimoire__path")?.textContent).toBe("handler · src/f2.ts");
  });
});
