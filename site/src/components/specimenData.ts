/**
 * specimenData.ts: every string shown by the hero Specimen_Diagram and the CLI band.
 *
 * Code lines and the diff are copied from the core's sample repository (`sample/api-gateway.ts`)
 * and from the mutator's real output for the uncaught-exception fix on `routeRequest`.
 * `specimenData.engine.test.ts` checks the derived values against `createEngine()`.
 */
import { INFRA_URL, NECRO_URL } from "../urls";

export interface CodeLine {
  readonly lineNumber: number; // line in sample/api-gateway.ts
  readonly text: string;
  readonly risky: boolean; // call that can throw outside any try/catch
}

export interface BugSpecimen {
  readonly codeLine: string; // first risky line, trimmed
  readonly codeLines: readonly CodeLine[];
  readonly fileLabel: string;
  readonly functionName: string;
  readonly findingLabel: string;
}

export interface BodyChipData {
  readonly kind: "necro" | "infra" | "cli";
  readonly label: string;
  readonly href: string;
  readonly ariaLabel: string;
}

export interface DiffLine {
  readonly kind: "add" | "note";
  readonly text: string; // shown after a two-character gutter ("+ " for added lines)
}
export interface OutcomeData {
  /** Lines the mutator adds around the function body, one indent level below `function`. */
  readonly opener: string;
  readonly closers: readonly string[];
  /** Body lines the mutator re-indents between opener and closers. */
  readonly reindentedLines: number;
  readonly diffLines: readonly DiffLine[];
  readonly rollbackBadge: string;
}

export interface CliResultLine {
  readonly text: string;
}

const RISKY_LINES = new Set([15, 18]);
const SOURCE_LINES: readonly (readonly [number, string])[] = [
  [12, "): Promise<{ statusCode: number; body: string }> {"],
  [13, "  const unusedTimeout = 30000;"],
  [14, '  if (method === "GET") {'],
  [15, '    if (path === "/users") { return handleGetUsers(headers); }'],
  [16, '    else if (path === "/health") { return { statusCode: 200, body: JSON.stringify({ status: "ok" }) }; }'],
  [17, '    else if (path === "/metrics") { return handleGetMetrics(headers); }'],
  [18, '    else if (path === "/config") { return handleGetConfig(headers); }'],
  [19, '    else { return { statusCode: 404, body: JSON.stringify({ error: "Not Found" }) }; }'],
];

const CODE_LINES: readonly CodeLine[] = SOURCE_LINES.map(([lineNumber, text]) => ({
  lineNumber,
  text,
  risky: RISKY_LINES.has(lineNumber),
}));

export const SPECIMEN_BUG: BugSpecimen = {
  codeLine: 'if (path === "/users") { return handleGetUsers(headers); }',
  codeLines: CODE_LINES,
  fileLabel: "sample/api-gateway.ts:7",
  functionName: "routeRequest",
  findingLabel: "HIGH · uncaught exception",
};

export const ENGINE_STAGES: readonly string[] = ["Parse", "Analyze", "Mutate", "Verify"];

/** One array feeds the CLI chip label and the CLI band's result lines. */
const CLI_LINE_TEXTS: readonly string[] = [
  "HIGH routeRequest uncaught · fix available",
  "HIGH handleGetUsers uncaught · fix available",
  "HIGH handleGetConfig uncaught · fix available",
];

export const CLI_RESULT_LINES: readonly CliResultLine[] = CLI_LINE_TEXTS.map((text) => ({ text }));

export const CLI_COMMAND = "pnpm morpheus scan owner/repo";

export const BODY_CHIPS: readonly BodyChipData[] = [
  {
    kind: "necro",
    label: "Poltergeist Demon · Rite of Rethrown Errors",
    href: NECRO_URL,
    ariaLabel: "View result in Necro Compiler",
  },
  {
    kind: "infra",
    label: "routeRequest · blast radius 71% · 15 nodes",
    href: INFRA_URL,
    ariaLabel: "View result in InfraShield 3D",
  },
  {
    kind: "cli",
    label: CLI_LINE_TEXTS[0] ?? "",
    href: "#cli-band",
    ariaLabel: "View result in morpheus CLI",
  },
];

const OPENER = "try {";
const CLOSERS: readonly string[] = [
  "} catch (error) {",
  "  throw new Error(`routeRequest failed: ${String(error)}`);",
  "}",
];
const REINDENTED_LINES = 23; // body lines of routeRequest; checked against the mutator output
export const OUTCOME: OutcomeData = {
  opener: OPENER,
  closers: CLOSERS,
  reindentedLines: REINDENTED_LINES,
  diffLines: [
    { kind: "add", text: OPENER },
    { kind: "note", text: `…${REINDENTED_LINES} lines re-indented` },
    ...CLOSERS.map((text): DiffLine => ({ kind: "add", text })),
  ],
  rollbackBadge: "rollback verified · SHA-256 identical",
};
export const SPECIMEN_TEXT_ALTERNATIVE =
  "The engine parses sample/api-gateway.ts, finds routeRequest with a HIGH uncaught exception, " +
  "wraps its body in try/catch, and verifies that rollback restores the original with an identical SHA-256.";
