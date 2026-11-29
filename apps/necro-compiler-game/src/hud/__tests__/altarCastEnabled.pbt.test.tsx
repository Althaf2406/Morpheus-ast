// @vitest-environment jsdom
import fc from "fast-check";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import type { DungeonEntity, DungeonRoom } from "../../adapter.ts";
import type { EntityTarget } from "../../spells/entityIndex.ts";
import { canCast, initialSpellState } from "../../spells/spellState.ts";
import { Altar } from "../Altar.tsx";

/**
 * **Feature: necro-visual-world, Property 7: Cast button is enabled iff a spell-capable monster is selected**
 * **Validates: Requirements 7.4**
 */
const room: DungeonRoom = {
  id: "room-1",
  functionName: "handler",
  filePath: "src/handler.ts",
  size: "SMALL",
  cyclomaticComplexity: 1,
  isCircularDep: false,
  entities: [],
  corridorIds: [],
};

const SPELL: NonNullable<DungeonEntity["suggestedSpell"]> = {
  splices: [{ filePath: "src/handler.ts", startIndex: 0, endIndex: 1, replacement: "", description: "remove" }],
};

const targetWith = (hasSpell: boolean): EntityTarget => ({
  room,
  entity: {
    entityId: "e1",
    findingId: "f1",
    type: "ZOMBIE_VARIABLE",
    severity: "LOW",
    title: "Unused variable",
    description: "x is never read",
    suggestedSpell: hasSpell ? SPELL : null,
  },
});

/** Mirrors the castEnabled derivation in useSpellGame, using the real canCast. */
const castEnabledFor = (selected: EntityTarget | null): boolean =>
  selected !== null && canCast(initialSpellState, selected.entity.entityId, selected.entity.suggestedSpell !== null);

afterEach(cleanup);

describe("Property 7: Cast enablement", () => {
  it("enables Cast exactly when a monster with a spell is selected", () => {
    fc.assert(
      fc.property(fc.boolean(), fc.boolean(), (isSelected, hasSpell) => {
        cleanup();
        const selected = isSelected ? targetWith(hasSpell) : null;
        render(
          <Altar
            selected={selected}
            visual="ALIVE"
            pending={null}
            castEnabled={castEnabledFor(selected)}
            undoEnabled={false}
            onCast={() => undefined}
            onUndo={() => undefined}
          />,
        );
        const cast = screen.getByRole("button", { name: /Cast Refactoring Spell/ }) as HTMLButtonElement;
        expect(cast.disabled).toBe(!(isSelected && hasSpell));
      }),
      { numRuns: 20 },
    );
  });
});
