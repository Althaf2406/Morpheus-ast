import type { FindingCategory } from "morpheus-ast-core";
const ID_PREFIX = "finding-";
export const SHORT_ID_LENGTH = 10;
const CATEGORY_LABELS: Readonly<Partial<Record<FindingCategory, string>>> = {
  UNCAUGHT_EXCEPTION: "uncaught",
  UNUSED_VARIABLE: "unused-var",
  CODE_SMELL: "smell",
  VULNERABILITY: "vuln",
};
/** Table form of a finding id: the first 10 characters after the constant "finding-" prefix. */
export function shortId(findingId: string): string {
  const bare = findingId.startsWith(ID_PREFIX) ? findingId.slice(ID_PREFIX.length) : findingId;
  return bare.slice(0, SHORT_ID_LENGTH);
}
/** True when `query` is a prefix of the full id or of its short form. */
export function idMatches(findingId: string, query: string): boolean {
  if (query === "") return false;
  const bare = findingId.startsWith(ID_PREFIX) ? findingId.slice(ID_PREFIX.length) : findingId;
  return findingId.startsWith(query) || bare.startsWith(query);
}
/** Short table label for a category; categories without an abbreviation are shown as is. */
export function categoryLabel(category: FindingCategory): string {
  return CATEGORY_LABELS[category] ?? category;
}
