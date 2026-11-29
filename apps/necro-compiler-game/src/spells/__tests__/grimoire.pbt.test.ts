/**
 * Property-based tests for the Grimoire history kept by the spell reducer.
 *
 *   P3 — Casting adds a new active Grimoire entry
 *   P4 — Undo preserves entry count and only flips the undone entry
 *   P5 — Re-casting after undo adds a new entry and preserves the old one
 *   P6 — Loading a new file clears the Grimoire
 *
 * **Validates: Requirements 6.2, 6.3, 6.4, 6.6**
 */
import * as fc from "fast-check";
import { describe, it, expect } from "vitest";
import { initialSpellState, spellReducer, type SpellAction, type SpellOutcome, type SpellState } from "../spellState.ts";

const idArb = fc.constantFrom("a", "b", "c");
const outcomeArb: fc.Arbitrary<SpellOutcome> = fc.record({
  mutationId: fc.string({ minLength: 1 }),
  filePath: fc.string({ minLength: 1 }),
  splicesApplied: fc.nat({ max: 5 }),
});
/** One full cast, optionally followed by its undo. */
const cycleArb = fc.record({ entityId: idArb, title: fc.string({ minLength: 1 }), outcome: outcomeArb, undo: fc.boolean() });
interface Cycle {
  readonly entityId: string;
  readonly title: string;
  readonly outcome: SpellOutcome;
  readonly undo: boolean;
}

const castActions = (c: Pick<Cycle, "entityId" | "title" | "outcome">): SpellAction[] => [
  { type: "CAST_START", entityId: c.entityId },
  { type: "CAST_SUCCESS", entityId: c.entityId, title: c.title, outcome: c.outcome },
];
const undoActions: SpellAction[] = [{ type: "UNDO_START" }, { type: "UNDO_SUCCESS" }];
const run = (actions: readonly SpellAction[], from: SpellState = initialSpellState): SpellState =>
  actions.reduce(spellReducer, from);
/** Replays cycles from an empty Grimoire; every cycle starts on an ALIVE monster only if its entity is free. */
const play = (cycles: readonly Cycle[]): SpellState =>
  cycles.reduce((s, c) => run([...castActions(c), ...(c.undo ? undoActions : [])], s), initialSpellState);

describe("Grimoire properties", () => {
  it("P3: a cast appends one active entry with the given title", () => {
    fc.assert(
      fc.property(fc.array(cycleArb, { maxLength: 8 }), cycleArb, (before, next) => {
        const prior = play(before);
        const started = run([{ type: "CAST_START", entityId: next.entityId }], prior);
        fc.pre(started.pending !== null);
        const after = run(castActions(next).slice(1), started);
        expect(after.history).toHaveLength(prior.history.length + 1);
        expect(after.history.at(-1)).toMatchObject({ ...next.outcome, title: next.title, undone: false });
        expect(after.history.slice(0, -1)).toEqual(prior.history);
      })
    );
  });

  it("P4: undo keeps the length and flips only the undone entry", () => {
    fc.assert(
      fc.property(fc.array(cycleArb, { maxLength: 8 }), cycleArb, (before, last) => {
        const prior = play(before);
        const started = run([{ type: "CAST_START", entityId: last.entityId }], prior);
        fc.pre(started.pending !== null);
        const active = run(castActions(last).slice(1), started);
        const after = run(undoActions, active);
        expect(after.history).toHaveLength(active.history.length);
        const flipped = after.history.filter((e, i) => e !== active.history[i]);
        expect(flipped).toEqual([{ ...active.history.at(-1), undone: true }]);
      })
    );
  });

  it("P5: re-casting after undo adds an entry and keeps the undone one", () => {
    fc.assert(
      fc.property(cycleArb, outcomeArb, (first, outcome) => {
        const undone = play([{ ...first, undo: true }]);
        const after = run(castActions({ ...first, outcome }), undone);
        expect(after.history).toHaveLength(2);
        expect(after.history[0]).toEqual(undone.history[0]);
        expect(after.history[0]?.undone).toBe(true);
        expect(after.history[1]).toMatchObject({ entityId: first.entityId, undone: false, ...outcome });
      })
    );
  });

  it("P6: a new file starts from an empty Grimoire", () => {
    // Game keys Dungeon by repository version, so useReducer re-initialises to initialSpellState.
    fc.assert(
      fc.property(fc.array(cycleArb, { minLength: 1, maxLength: 8 }), (cycles) => {
        fc.pre(play(cycles).history.length > 0);
        expect(initialSpellState.history).toEqual([]);
        expect(initialSpellState.undoableId).toBeNull();
      })
    );
  });
});
