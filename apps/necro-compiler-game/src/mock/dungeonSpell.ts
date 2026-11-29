import type { DungeonEntity } from "../adapter.ts";

// --- Spells: every monster but the last has a spell; the last one shows the disabled state ---
export const spell = (filePath: string): NonNullable<DungeonEntity["suggestedSpell"]> => ({
  splices: [{ filePath, startIndex: 0, endIndex: 0, replacement: "", description: "Refactor the flagged code" }],
});
