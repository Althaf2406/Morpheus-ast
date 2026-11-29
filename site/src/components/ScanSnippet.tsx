import "./scanSnippet.css";

/*
 * Captured by running `pnpm morpheus scan .` at the repository root with
 * NO_COLOR=1 (no ANSI escapes). The "Skipped files:" list holds one line per skipped file (16648 skipped)
 * and is cut to one ellipsis line. Every other line is verbatim.
 */
export const SCAN_COMMAND = "pnpm morpheus scan .";

export const SCAN_OUTPUT: readonly string[] = [
  "morpheus-ast-core 0.1.0 (5070 ms)",
  "Files analyzed: 60, skipped: 16649, functions: 297, call edges: 335, circular dependencies: 1. Findings: 0 CRITICAL, 21 HIGH, 10 MEDIUM, 0 LOW, 0 INFO.",
  "",
  "Findings:",
  "16df68d42d  HIGH  injectFault  uncaught  apps/infrashield-chaos/src/adapter.ts:31  awaits wit… [fix]",
  "06b4153e6e  HIGH  generateBugfixS…  uncaught  apps/infrashield-chaos/src/adapter.ts:59  throws [fix]",
  "14cf09cda8  HIGH  generateBug…  uncaught  apps/infrashield-chaos/src/adapter.ts:68  calls gen… [fix]",
  "1c476210f5  HIGH  generateBug…  uncaught  apps/infrashield-chaos/src/adapter.ts:73  calls gen… [fix]",
  "1db7f2525d  HIGH  applyMutati…  uncaught  apps/infrashield-chaos/src/adapter.ts:86  throws, a… [fix]",
  "180a3ff9a4  HIGH  rollbackLas…  uncaught  apps/infrashield-chaos/src/adapter.ts:102  throws, … [fix]",
  "076a06993c  HIGH  rollbackRec…  uncaught  apps/infrashield-chaos/src/adapter.ts:116  awaits w… [fix]",
  "085976d425  HIGH  restoreFaul…  uncaught  apps/infrashield-chaos/src/adapter.ts:121  awaits w… [fix]",
  "0e6748761b  HIGH  recordInspe…  uncaught  apps/infrashield-chaos/src/adapter/inspection.ts:15   [fi…",
  "1d8e8f6405  HIGH  parseForLoad  uncaught  apps/infrashield-chaos/src/adapter/loadFlow.ts:17  … [fix]",
  "0d4db0e8a3  HIGH  loadReposit…  uncaught  apps/infrashield-chaos/src/adapter/session.ts:35  a… [fix]",
  "1333d27ee8  HIGH  loadSampleR…  uncaught  apps/infrashield-chaos/src/adapter/session.ts:41  a… [fix]",
  "0a40094ace  HIGH  reset  uncaught  apps/infrashield-chaos/src/adapter/session.ts:49  awaits w… [fix]",
  "0ad9c5ff6e  HIGH  loadFromCan…  uncaught  apps/infrashield-chaos/src/adapter/session.ts:57  c… [fix]",
  "101afce0e8  HIGH  loadFromGit…  uncaught  apps/infrashield-chaos/src/adapter/session.ts:62  a… [fix]",
  "0d1178882e  HIGH  backToSample  uncaught  apps/infrashield-chaos/src/adapter/session.ts:73  a… [fix]",
  "0633af9d5c  HIGH  getLayout  uncaught  apps/infrashield-chaos/src/adapter/session.ts:90  call… [fix]",
  "0647fe5c03  HIGH  analyze  uncaught  apps/infrashield-chaos/src/adapter/session.ts:99  awaits… [fix]",
  "15c08fd6c3  HIGH  reanalyzeVi…  uncaught  apps/infrashield-chaos/src/adapter/session.ts:111  … [fix]",
  "194ecd167b  HIGH  applyLoad  uncaught  apps/infrashield-chaos/src/adapter/session.ts:117  awa… [fix]",
  "0672d8dbd3  HIGH  requireGraph  uncaught  apps/infrashield-chaos/src/adapter/session.ts:147  … [fix]",
  "052807abb0  MEDIUM  City  vuln  apps/infrashield-chaos/src/City.tsx:31  High complexity function: C…",
  "027be5d968  MEDIUM  requestAIPa…  EMPTY_CATCH  apps/infrashield-chaos/src/adapter/patching.ts:76   …",
  "022f8dbafd  MEDIUM  createAudio…  vuln  apps/infrashield-chaos/src/audio/engine.ts:38  High complex…",
  "0757c108ef  MEDIUM  play  EMPTY_CATCH  apps/infrashield-chaos/src/audio/engine.ts:55  Empty c… [fix]",
  "10bb31de64  MEDIUM  stopAmbience  EMPTY_CATCH  apps/infrashield-chaos/src/audio/engine.ts:75   [fix]",
  "1f85c92f79  MEDIUM  writeMuteSt…  EMPTY_CATCH  apps/infrashield-chaos/src/audio/muteStore.ts:30   […",
  "11e0029222  MEDIUM  close  EMPTY_CATCH  apps/infrashield-chaos/src/audio/session.ts:81  Empty… [fix]",
  "15efe081f4  MEDIUM  onended  EMPTY_CATCH  apps/infrashield-chaos/src/audio/voices.ts:75  Empt… [fix]",
  "1486e431d0  MEDIUM  step  smell  apps/infrashield-chaos/src/components/city/faultTick.ts:33  Circul…",
  "12b1a57198  MEDIUM  tick  smell  apps/infrashield-chaos/src/components/city/faultTick.ts:48  Circul…",
  "",
  "Top 5 riskiest functions:",
  "  1. rollbackLastMutation  apps/infrashield-chaos/src/adapter.ts:102          2.0%",
  "  2. loadFromCandidates    apps/infrashield-chaos/src/adapter/session.ts:57   1.7%",
  "  3. loadFromGitHub        apps/infrashield-chaos/src/adapter/session.ts:62   1.7%",
  "  4. applyMutation         apps/infrashield-chaos/src/adapter.ts:86           1.3%",
  "  5. applyLoad             apps/infrashield-chaos/src/adapter/session.ts:117  1.3%",
  "",
  "Skipped files:",
  "…",
  "31 findings (21 high, 10 medium) · 27 auto-fixable · run `morpheus fix` to preview",
];

export function ScanSnippet() {
  return (
    <section className="section scan-snippet" aria-labelledby="scan-snippet-title">
      <p className="eyebrow">Output</p>
      <h2 id="scan-snippet-title" className="section-title">
        What a scan prints
      </h2>
      <div
        className="scan-snippet-scroll"
        role="region"
        aria-label="Scan output, scrollable"
        tabIndex={0}
      >
        <pre className="scan-snippet-pre">
          <code>{[`$ ${SCAN_COMMAND}`, ...SCAN_OUTPUT].join("\n")}</code>
        </pre>
      </div>
      <p className="scan-snippet-note">
        Captured output of this repository. The skipped-files list is cut at the ellipsis line.
      </p>
    </section>
  );
}
