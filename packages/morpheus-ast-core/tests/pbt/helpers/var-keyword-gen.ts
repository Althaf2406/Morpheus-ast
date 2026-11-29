/**
 * Shared generators for the var-declaration keyword property tests.
 */
import * as fc from "fast-check";

export const UPDATE_KINDS = [
  "none",
  "assign",
  "compound",
  "logicalAssign",
  "postInc",
  "preDec",
  "arrayDestructure",
  "objectDestructure",
  "forIn",
  "forOf",
] as const;
export type UpdateKind = (typeof UPDATE_KINDS)[number];

export function updateStatement(kind: UpdateKind, n: string): string | null {
  switch (kind) {
    case "none":
      return null;
    case "assign":
      return `  ${n} = 5;`;
    case "compound":
      return `  ${n} += 2;`;
    case "logicalAssign":
      return `  ${n} ||= 3;`;
    case "postInc":
      return `  ${n}++;`;
    case "preDec":
      return `  --${n};`;
    case "arrayDestructure":
      return `  [${n}] = [7];`;
    case "objectDestructure":
      return `  ({ k: ${n} } = bag);`;
    case "forIn":
      return `  for (${n} in bag) { sink(${n}); }`;
    case "forOf":
      return `  for (${n} of list) { sink(${n}); }`;
  }
}

export type KeywordScenario = {
  /** One entry per `var` statement; each statement declares one or two distinct names. */
  readonly statements: readonly { readonly names: readonly string[]; readonly kinds: readonly UpdateKind[] }[];
};

export const KEYWORD_NAMES = ["a", "b", "c", "d", "e", "f1", "g1", "h1"] as const;

export const keywordScenario: fc.Arbitrary<KeywordScenario> = fc
  .shuffledSubarray([...KEYWORD_NAMES], { minLength: 1, maxLength: KEYWORD_NAMES.length })
  .chain((names) =>
    fc
      .array(fc.constantFrom(...UPDATE_KINDS), { minLength: names.length, maxLength: names.length })
      .chain((kinds) =>
        fc.array(fc.boolean(), { minLength: names.length, maxLength: names.length }).map((joins) => {
          const statements: { names: string[]; kinds: UpdateKind[] }[] = [];
          names.forEach((name, i) => {
            const kind = kinds[i] as UpdateKind;
            const last = statements[statements.length - 1];
            if (joins[i] === true && last !== undefined && last.names.length < 2) {
              last.names.push(name);
              last.kinds.push(kind);
            } else {
              statements.push({ names: [name], kinds: [kind] });
            }
          });
          return { statements };
        })
      )
  );

export function buildKeywordSource(s: KeywordScenario): string {
  const decls = s.statements.map(
    (st) => `  var ${st.names.map((n, i) => `${n} = ${i + 1}`).join(", ")};`
  );
  const updates: string[] = [];
  for (const st of s.statements) {
    st.names.forEach((n, i) => {
      const update = updateStatement(st.kinds[i] as UpdateKind, n);
      if (update !== null) updates.push(update);
      updates.push(`  sink(${n});`);
    });
  }
  return [
    "declare function sink(n: unknown): void;",
    "declare const bag: { k: number };",
    "declare const list: number[];",
    "function target() {",
    ...decls,
    ...updates,
    "}",
    "",
  ].join("\n");
}

