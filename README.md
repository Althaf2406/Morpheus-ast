# MORPHEUS-AST

**One headless code-analysis engine (the skeleton) with three bodies: a 3D gothic dungeon where you refactor real code, a cloud-resilience "Cyber City" auditor, and a terminal CLI.**

Kiroween 2026 entry, **Skeleton Crew** category.

## Try it

Start at the hub: **https://morpheus-ast.vercel.app**

| App | What it is | URL |
|---|---|---|
| **NECRO-COMPILER** | 3D gothic dungeon crawler. Monsters are code smells, spells are real code edits. | https://necro-compiler.vercel.app |
| **InfraShield 3D** | "Cyber City" resilience auditor. Inject a fault, see the blast radius, apply a patch. | https://infrashield-3d.vercel.app |

Both demos are public and need no login. They start on a pre-loaded three-file sample repository and run the engine in the browser.

**Try it on your own code.** Paste or upload files in the app's Load dialog, or add `?repo=owner/name` to either app URL:

- https://necro-compiler.vercel.app/?repo=sindresorhus/p-limit
- https://infrashield-3d.vercel.app/?repo=expressjs/cors

The hub page has a box that does the same thing and opens the repository in either world.

## What's inside

- **Bring your own code.** Paste, upload, load a public GitHub repository, or use `?repo=`.
- **5 deterministic remediations.** Unused variable, uncaught exception, loose equality, empty catch, `var`. No AI service involved.
- **Byte-exact rollback with SHA-256.** Every mutation stores a rollback record. The Inspector shows the diff and fingerprints.
- **Blast radius for 4 fault types.** `LATENCY`, `NETWORK_FAILURE`, `EXTREME_PAYLOAD`, `UNCAUGHT_EXCEPTION`.
- **Kiro-style bugfix specs.** Current, Expected and Unchanged Behavior, generated for any finding.
- **Synthesized sound.** Generated with the Web Audio API. The repository contains no audio files, and each app has a mute toggle.
- **First-run tours** in both apps, with a replay button, and "Switch world" links between them.
- **Mobile layout.** Panels become a bottom sheet on small screens in both apps.
- **WebGL fallback.** Without WebGL, each app shows a 2D list of the real findings instead of the 3D scene.
- **The `morpheus` CLI** with `--json` and `--fail-on` for CI (see below).

## One skeleton, three bodies

`packages/morpheus-ast-core` is the headless engine. Three consumers sit on top of it through the typed API in `packages/morpheus-ast-core/src/contracts.ts`:

| Body | Folder | Role |
|---|---|---|
| NECRO-COMPILER | `apps/necro-compiler-game` | Skeleton Crew app 1: 3D dungeon game |
| InfraShield 3D | `apps/infrashield-chaos` | Skeleton Crew app 2: resilience auditor |
| `morpheus` CLI | `packages/morpheus-cli` | Headless terminal client. A consumer of the core, not a third Skeleton Crew app |

`site/` is a static hub page. It imports neither the core nor the apps.

`pnpm run lint:boundaries` enforces these rules and fails with exit code 1 on a violation:

- **R1** core never imports from `apps/`.
- **R2** core `package.json` has no UI framework dependency.
- **R3** apps import core only through `src/contracts`. The one exception is `apps/<app>/src/adapter.ts`, the composition root, which may also import `src/index` to call `createEngine()`.
- **R4** no TypeScript `any` in core.
- **R5** no application vocabulary in core source or tests.
- **R6** the CLI imports core only through the bare entry, `src/index` or `src/contracts`.
- **R7** core never imports from `packages/morpheus-cli`.
- **R8** no TypeScript `any` in the CLI.

`pnpm run lint:length` enforces a second rule: every non-test `.ts` and `.tsx` source file under `packages/`, `apps/` and `site/` is at most 150 lines. The script has no allowlist and no ignore comment. Test files are not scanned.

## Test numbers

Measured by running each package's test command:

| Package | Test files | Tests |
|---|---:|---:|
| `packages/morpheus-ast-core` (Jest) | 49 | 332 |
| `packages/morpheus-cli` (Vitest) | 24 | 151 |
| `apps/necro-compiler-game` (Vitest) | 83 | 279 |
| `apps/infrashield-chaos` (Vitest) | 57 | 225 |
| `site` (Vitest) | 6 | 53 |
| **Total** | **219** | **1040** |

135 of the 219 test files are property-based: they import `fast-check`. Per package: core 40, CLI 15, NECRO 48, InfraShield 30, site 2.

The root `pnpm test` runs core, CLI and site only (536 tests). The two apps have their own test commands, listed under "Tests and checks".

## How the engine works

```mermaid
flowchart LR
    subgraph core["packages/morpheus-ast-core (no UI, no domain words)"]
        P["Parser<br/>TypeScript Compiler API"]
        T["Topology + blast radius<br/>fault injector"]
        S["Security ingestion<br/>deterministic finding IDs"]
        R["Deterministic remediation"]
        M["Mutator<br/>line-range splice<br/>SHA-256 rollback check"]
        D["Diff + bugfix spec generator"]
        P --> T --> R --> M --> D
        P --> S
    end
    C["contracts.ts<br/>typed public API"]
    core --> C
    C --> A1["infrashield-chaos<br/>src/adapter.ts"]
    C --> A2["necro-compiler-game<br/>src/adapter.ts"]
    A1 --> U1["InfraShield 3D UI<br/>(React + Three.js)"]
    A2 --> U2["NECRO-COMPILER UI<br/>(React + Three.js)"]
```

The core exposes one factory, `createEngine()`, typed by `packages/morpheus-ast-core/src/contracts.ts`. What it does:

- **Parser.** Parses disk or in-memory files with the TypeScript Compiler API (default, no `.wasm` asset needed in the browser). An optional Tree-sitter WASM parser exists and releases every tree with `tree.delete()`.
- **Topology and blast radius.** Builds a cross-file call graph with complexity, cycle detection, unused variables and uncaught-exception paths. The fault injector computes cascade, taint paths and centrality for four fault types: `LATENCY`, `NETWORK_FAILURE`, `EXTREME_PAYLOAD`, `UNCAUGHT_EXCEPTION`.
- **Security ingestion.** Normalises SonarQube, Snyk, AWS and Aikido reports into one finding shape with deterministic finding IDs (same input gives the same IDs; exact duplicates get distinct but stable IDs).
- **Deterministic remediation.** `planRemediation` turns an unused-variable, uncaught-exception, loose-equality, empty-catch or var-declaration finding into surgical splices without any AI service.
- **Rule details.** Unused variable and uncaught exception are the original two. The other three each have a detector, a remediation, a CLI abbreviation for `--rule`, a NECRO monster and an InfraShield label:

  | Rule | Severity | Detects | Remediation | CLI | NECRO monster | InfraShield label |
  |---|---|---|---|---|---|---|
  | `LOOSE_EQUALITY` | LOW | `==` / `!=` comparisons in a function (one finding with the count). Comparisons against `null` are excluded. | `==` to `===`, `!=` to `!==`, operator token only. `== null` is left untouched. | `loose-eq` | Mimic | Loose equality |
  | `EMPTY_CATCH` | MEDIUM | A `catch` block with no statements, comments only included. Not reported directly inside a loop body. | Inserts `throw new Error("<function> failed", { cause: <binding> })`, adding an `error` binding if missing. | `empty-catch` | Silent Wraith | Empty catch |
  | `VAR_DECLARATION` | LOW | A `var` statement that is safe to convert. | Replaces the `var` keyword with `const`, or `let` if a declared name is reassigned or updated. | `var` | Hoisted Revenant | var declaration |

  `VAR_DECLARATION` skips a statement silently in three cases: the name is used before its declaration, the name is referenced outside the block that declares it, or the name is declared with `var` more than once in the function. Other safe `var` statements in that function are still reported.
- **Mutator.** Applies splices by byte range, in descending order, throws `SpliceConflictError` on overlap, and stores a `RollbackRecord`. A SHA-256 fingerprint (`fingerprintText`) proves that rollback restored the original text exactly.
- **Diff and bugfix spec generator.** Produces a line diff of a mutation and a `bugfix.md` document (Current Behavior, Expected Behavior, Unchanged Behavior).

Each app has one composition root, `src/adapter.ts`. It is the only app file that may import `createEngine()` from the core. All UI code imports from `./adapter` only.

## NECRO-COMPILER

You play a necromancer-refactorer in a 3D dungeon built from real source code. Rooms are files, corridors are call edges, monsters are defects, and boss rooms hold high-complexity functions.

1. Load the page. The dungeon is built from the sample repository.
2. **Click a monster** to select it. The camera glides to its room.
3. Press **Cast Refactoring Spell** (or **Enter**). The adapter applies a real surgical mutation to the in-memory source and the monster is purified.
4. Press **Undo** (or **Cmd/Ctrl+Z**). The source is restored byte for byte.
5. Press **I** to open the **Inspector**: the real diff of what the spell changed, with SHA-256 fingerprints.
6. **Esc** clears the selection.

Monsters with no safe automated fix show lore text instead of a cast button. The HUD shows a monster counter and a purified counter.

## InfraShield 3D

You are an SRE looking at a "Cyber City". Functions are buildings (height is complexity), call edges are roads.

1. Click a building to pick a target. The default target is the highest-centrality function.
2. **Choose a fault type** from the dropdown.
3. Click **Inject Fault**. The target pulses red, the cascade spreads in amber.
4. **Read the blast radius** in the SRE dashboard: score, cascade list, topology metrics and security findings.
5. Review the patch card (deterministic rule-based patch), then **Apply Patch**. **Rollback** restores the original source.
6. **Generate Bugfix Spec**, then **Download bugfix.md**.
7. Press **I** for the **Inspector** with the diff and SHA-256 rollback verification.

## The morpheus CLI

`packages/morpheus-cli` is a terminal client over the same `createEngine()` API: no UI, no runtime dependencies, and no analysis logic of its own. It is not published to npm, so build it from this repository:

```bash
git clone https://github.com/Althaf2406/Morpheus-ast && cd Morpheus-ast && pnpm install && pnpm run build:cli && pnpm morpheus scan owner/repo
```

`pnpm morpheus --help` lists every option. The output below was captured from the built CLI (`NO_COLOR=1`, `COLUMNS=150`) against the core's sample repository, written to a temporary directory. Long listings are trimmed with `...`.

**`scan`** loads files with the core's loader and prints findings, worst first. Add `--json` for one stable JSON document, or `--fail-on high` to exit with code 1 when a finding is at or above that severity (for CI, see [docs/ci-example.yml](docs/ci-example.yml)). Targets are a local path, `owner/repo` or a `github.com` URL.

```console
$ pnpm morpheus scan .
morpheus-ast-core 0.1.0 (74 ms)
Files analyzed: 3, skipped: 0, functions: 21, call edges: 30, circular dependencies: 1. Findings: 0 CRITICAL, 15 HIGH, 5 MEDIUM, 5 LOW, 0 INFO.
Findings:
0885d2e282  HIGH  routeRequest  uncaught  sample/api-gateway.ts:7  calls handleGetUsers which… [fix]
1fe29195e4  HIGH  handleGetUsers  uncaught  sample/api-gateway.ts:38  awaits without try/catch [fix]
...
09a15bfff5  MEDIUM  warmUpConne…  EMPTY_CATCH  sample/api-gateway.ts:55  Empty catch clause i… [fix]
...
00bd7db555  LOW  query  VAR_DECLARATION  sample/database-client.ts:9  var declaration in: que… [fix]
1681f46942  LOW  login  LOOSE_EQUALITY  sample/user-service.ts:12  Loose equality in: login (… [fix]
Top 5 riskiest functions:
  1. routeRequest      sample/api-gateway.ts:7    71.4%
  2. handleCreateUser  sample/api-gateway.ts:65   23.8%
  ...
25 findings (15 high, 5 medium, 5 low) · 21 auto-fixable · run `morpheus fix` to preview

$ pnpm morpheus scan . --fail-on high > /dev/null; echo $?
1
```

**`fix`** prints a dry-run diff built from the core's deterministic remediation plans. It plans one fix at a time and re-scans between rounds, so later fixes see the text left by earlier ones. Nothing is written until you pass `--write`; if any file fails, every file already written is restored byte for byte. `fix` needs a local path.

```console
$ pnpm morpheus fix sample/database-client.ts
--- a/database-client.ts
+++ b/database-client.ts
@@ -7,7 +7,11 @@
   async query(sql: string, params?: unknown[]): Promise<unknown> {
-    var attempts = 0;
+    try {
+      const attempts = 0;
  ↳ re-indented 2 lines
+    } catch (error) {
+      throw new Error(`query failed: ${String(error)}`);
+    }
   }
1 fix(es) would be applied with --write.
```

**`bugfix`** writes a bugfix spec (Current, Expected and Unchanged Behavior) for one finding id from the scan. The default file is `bugfix.md`; `-o` picks another.

```console
$ pnpm morpheus bugfix 0e37d5eecc . -o bugfix.md
Wrote bugfix.md
$ head -1 bugfix.md
# Bugfix Spec: [UNCAUGHT_EXCEPTION] query — cascades to 1 nodes (blast: 4.8%)
```

Exit codes: 0 success, 1 findings at or above `--fail-on`, 2 usage or load error. `GITHUB_TOKEN` is used for remote scans and is redacted from all output.

## Why this is a Skeleton Crew entry

- **One skeleton, two app bodies.** `packages/morpheus-ast-core` is shared by `apps/infrashield-chaos` and `apps/necro-compiler-game`. Neither app contains analysis or mutation logic. The CLI is a third consumer of the same API.
- **Zero domain vocabulary in core.** The core never says monster, dungeon, spell, lambda, chaos, serverless or SRE. R5 enforces this.
- **Two opposite domains.** One app is a serious SRE tool, the other is a horror game, over the same engine and the same sample repository.

## Tech stack

- TypeScript 5.4 (strict), pnpm workspaces
- Core: TypeScript Compiler API, `web-tree-sitter` (optional parser), `@aws-sdk/client-bedrock-runtime` (optional advisor), Jest, fast-check
- CLI: Node >= 20, no runtime dependencies, Vitest
- Apps and site: React 18, Vite 5, Vitest 2, fast-check. Apps also use Three.js 0.168; NECRO also uses custom GLSL shaders and `@fontsource/cinzel`

## Local setup

Requires Node >= 20 and pnpm >= 9.

```bash
pnpm install

pnpm --filter necro-compiler-game dev   # NECRO-COMPILER
pnpm --filter infrashield-chaos dev     # InfraShield 3D
pnpm --filter ./site dev                # hub page

pnpm run build:cli                      # build the CLI, then: pnpm morpheus --help
pnpm run build                          # build every package, app and the site
```

The apps import the core from source, so no core build step is needed to run them.

## Tests and checks

```bash
pnpm run lint                             # lint:boundaries (R1-R8) + lint:length (<=150 lines)
pnpm run typecheck                        # all packages
pnpm test                                 # core (Jest), CLI and site (Vitest)
pnpm run test:pbt                         # core: fast-check property tests (tests/pbt)
FC_RUNS=2000 pnpm run test:pbt            # heavier property run

pnpm --filter necro-compiler-game test    # app tests (Vitest, includes property and perf tests)
pnpm --filter infrashield-chaos test

pnpm run verify:adapters                  # both adapters against the real engine
pnpm run verify:dist                      # real core build, exports map, deep-import block
pnpm run verify:fresh-clone               # copy the repo to a temp dir, then install --frozen-lockfile, lint, typecheck, test
node scripts/scan-secrets.mjs             # secret scan
```

The CLI resolves `morpheus-ast-core` from source (`tsconfig` paths and a vitest alias) for typecheck and tests, so a fresh clone needs no manual build step. `verify:fresh-clone` proves it. The CLI's published build (`pnpm run build:cli`) still uses the core's `dist`. Run the script after committing or staging new files, since it copies tracked and not-ignored files.
Property tests live in `packages/morpheus-ast-core/tests/pbt/` and in the test folders of the CLI, both apps and the site. See [docs/KIRO_USAGE.md](docs/KIRO_USAGE.md) for what each one checks.

## Project structure

```
.
├── .kiro/
│   ├── hooks/                 3 hook files (4 hooks)
│   ├── settings/mcp.json      MCP server configuration
│   ├── specs/                 14 feature specs + bugfixes/ (7 bugfix specs)
│   └── steering/              4 steering files
├── apps/
│   ├── infrashield-chaos/     InfraShield 3D
│   │   └── src/
│   │       ├── adapter.ts     composition root (class + factory)
│   │       ├── adapter/       adapter helpers: session, patching, mutation, queries, load flow, ...
│   │       ├── components/    city scene, panels (dashboard, inspector, bugfix), load dialog
│   │       ├── layout/        deterministic force layout, camera framing
│   │       ├── engine/        lazy adapter loader, WebGL probe, scene mode
│   │       ├── audio/         synthesized sound and mute toggle
│   │       ├── tour/          first-run tour, hub and switch-world links
│   │       └── hud/           loading screen, error panel and boundary
│   └── necro-compiler-game/   NECRO-COMPILER
│       └── src/
│           ├── adapter.ts     composition root (class + factory)
│           ├── adapter/       adapter helpers: session, spell casting and planning, layout, load flow, ...
│           ├── components/    dungeon scene, atmosphere, camera, panels
│           ├── entities/      monster scale, placement, config
│           ├── spells/        cast / undo state and keys
│           ├── shaders/       GLSL
│           ├── hud/           HUD, inspector, loading screen, error panel
│           ├── audio/, tour/, engine/, layout/, mock/, perf/
├── packages/
│   ├── morpheus-ast-core/
│   │   ├── src/
│   │   │   ├── contracts.ts   the only public typed API (barrel over contracts/*.ts)
│   │   │   ├── index.ts       createEngine()
│   │   │   ├── parser/        TypeScript API + Tree-sitter
│   │   │   ├── topology/      call graph, complexity, rule detectors
│   │   │   ├── blast-radius/  fault injector
│   │   │   ├── security/      scanner ingestion
│   │   │   ├── remediation/   deterministic fixes
│   │   │   ├── mutator/       splice, rollback, diff, fingerprint, bugfix spec
│   │   │   ├── loader/        local, pasted and GitHub code loading
│   │   │   ├── bedrock-advisor/
│   │   │   └── sample-repo/
│   │   └── tests/pbt/         property and unit tests
│   └── morpheus-cli/          headless terminal client (scan, fix, bugfix); not a Skeleton Crew app
│       ├── src/               cli, commands, scan, fix, bugfix, loading, target, style
│       └── tests/
├── site/                      static hub page (not a Skeleton Crew app)
├── scripts/                   check-boundaries, check-file-length, scan-secrets, verify-adapters, verify-dist
├── docs/                      KIRO_USAGE.md, ci-example.yml
└── LICENSE
```

## Honest note on AI

An Amazon Bedrock advisor exists in the core (`src/bedrock-advisor/`). It validates model output strictly and is tested with an injected stub client. It has **not** been exercised against a real Bedrock call (open item in `.kiro/specs/core-engine/tasks.md`).

The public demos and the CLI use the **deterministic, rule-based remediation** (`planRemediation`), so **no AWS credentials are needed** to run or try anything. Patches in the demo are labelled as deterministic.

## Team

- **Althaf**: core engine (`packages/morpheus-ast-core`)
- **Bryan Carlie**: frontend and 3D (both apps' UI)

## License

[MIT](LICENSE)
