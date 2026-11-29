import type { FindingCategory } from "morpheus-ast-core";

/** CLI abbreviation to finding category, for the rules selectable with --rule. */
export const RULE_ABBREVIATIONS: Readonly<Record<string, FindingCategory>> = {
  "loose-eq": "LOOSE_EQUALITY",
  "empty-catch": "EMPTY_CATCH",
  var: "VAR_DECLARATION",
};

/** Every valid abbreviation, in declaration order. */
export function validRuleAbbreviations(): readonly string[] {
  return Object.keys(RULE_ABBREVIATIONS);
}

/** Resolves an abbreviation to its category, or null when it is unknown. */
export function resolveRule(abbreviation: string): FindingCategory | null {
  return Object.prototype.hasOwnProperty.call(RULE_ABBREVIATIONS, abbreviation)
    ? (RULE_ABBREVIATIONS[abbreviation] ?? null)
    : null;
}
