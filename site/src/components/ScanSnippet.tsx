import "./scanSnippet.css";
/*
 * Captured by running `pnpm morpheus scan sindresorhus/p-limit` at the repository root
 * with NO_COLOR=1 (no ANSI escapes). Rows are verbatim from that run; other rows were dropped.
 */
export const SCAN_COMMAND = "pnpm morpheus scan sindresorhus/p-limit";
export const SCAN_OUTPUT: readonly string[] = [
  "morpheus-ast-core 0.1.0 (1514 ms)",
  "Files analyzed: 2, skipped: 0, functions: 34, call edges: 29, circular dependencies: 1. Findings: 0 CRITICAL, 7 HIGH, 5 MEDIUM, 0 LOW, 0 INFO.",
  "07d0fd8038  HIGH  pLimit  uncaught  index.js:3  throws, calls validateConcurrency which can t… [fix]",
  "0927282624  HIGH  set  uncaught  index.js:94  calls validateConcurrency which can throw [fix]",
  "170ad85cc9  HIGH  limitFunction  uncaught  index.js:133  calls pLimit which can throw [fix]",
  "1cb713f966  HIGH  validateConcurrency  uncaught  index.js:144  throws [fix available]",
  "0b62e5f422  HIGH  run  uncaught  scripts/benchmarker.js:54  awaits without try/catch [fix available]",
  "1b28c26ea2  HIGH  run  uncaught  scripts/benchmarker.js:135  awaits without try/catch [fix]",
  "Top 5 riskiest functions:",
  "  1. limitFunction  index.js:133               8.8%",
  "  2. pLimit         index.js:3                 5.9%",
  "  3. set            index.js:94                5.9%",
  "12 findings (7 high, 5 medium) · 9 auto-fixable · run `morpheus fix` to preview",
];
const LINES: readonly string[] = [`$ ${SCAN_COMMAND}`, ...SCAN_OUTPUT];
export function ScanSnippet() {
  return (
    <section className="section scan-snippet" aria-labelledby="scan-snippet-title">
      <p className="eyebrow">Output</p>
      <h2 id="scan-snippet-title" className="section-title">
        What a scan prints
      </h2>
      <figure className="scan-term">
        <div className="scan-term-bar" aria-hidden="true">
          <span className="scan-term-dot" />
          <span className="scan-term-dot" />
          <span className="scan-term-dot" />
        </div>
        <div
          className="scan-snippet-scroll"
          role="region"
          aria-label="Scan output"
          tabIndex={0}
        >
          <pre className="scan-snippet-pre">
            <code>
              {LINES.map((line, i) => (
                <span key={line} className="scan-line">
                  {i < LINES.length - 1 ? `${line}\n` : line}
                </span>
              ))}
            </code>
          </pre>
        </div>
        <figcaption className="scan-snippet-note">Real output, trimmed.</figcaption>
      </figure>
    </section>
  );
}
