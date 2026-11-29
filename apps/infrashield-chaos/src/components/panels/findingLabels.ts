import type { Finding } from "./SecurityFindingsCard.tsx";

// --- Readable labels for finding categories ---

type Category = Finding["category"];

export const FINDING_LABELS: Partial<Record<Category, string>> = {
  LOOSE_EQUALITY: "Loose equality",
  EMPTY_CATCH:    "Empty catch",
  VAR_DECLARATION: "var declaration",
};

/** Readable label for a category, or null when the category has none. */
export function findingLabel(category: Category): string | null {
  return FINDING_LABELS[category] ?? null;
}
