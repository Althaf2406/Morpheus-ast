# Design Document

## Overview

The landing page changes its framing from "Two worlds" to "One bug, three bodies." The Hero becomes a left-aligned headline plus a four-second, one-shot animated Specimen_Diagram that carries one bug through Parse → Analyze → Mutate → Verify and shows the same result in three bodies. Below the Hero, a new `Bodies_Section` (`id="demo"`) replaces the old split-hero world cards with two full-bleed looping videos joined by a vertical `Spine_Line`, and a `CLI_Band` that types a scan command and prints three result lines. The kept sections (try-your-code, anatomy, scan output, ledger, footer) are unchanged except for heading alignment and the removal of "Two worlds" copy.

All strings shown by the Specimen_Diagram and the CLI_Band come from one typed module, `site/src/components/specimenData.ts`, which a test checks against a real `createEngine()` run on the core's sample repository. This keeps the hero's claims literally true without touching `packages/morpheus-ast-core/`.

### Verified engine output (recorded for the data module and its test)

Running `createEngine()` against `getSampleRepository()` (confirmed by direct probe during design):

| Value | Result |
|---|---|
| `routeRequest` function id | resolved from `graph.functions`, file `sample/api-gateway.ts`, declaration line 7 |
| Blast-radius score for `routeRequest` under `UNCAUGHT_EXCEPTION` | `0.7142857142857143` → `71.4%` (matches `README.md`'s existing "71.4%" and "15 nodes" is `fault.affectedNodes.length === 15`) |
| Security finding on `routeRequest` | exactly one `SecurityScanResult` with `severity: "HIGH"`, `category: "UNCAUGHT_EXCEPTION"`, `filePath: "sample/api-gateway.ts"`, `range.startLine: 7` |
| Remediation | `engine.planRemediation(finding, sourceText)` returns non-null for that finding (fix available) |
| Total functions in graph | 21 (matches `SAMPLE_REPO_EXPECTED.minFunctions`) |

These confirm the brief's chip strings:
- NECRO chip: **"Poltergeist Demon · Rite of Rethrown Errors"** — `POLTERGEIST_DEMON` is the entity type the Necro adapter assigns to a HIGH/`UNCAUGHT_EXCEPTION` finding (`apps/necro-compiler-game/src/adapter/entities.ts:109`), and `"Rite of Rethrown Errors"` is `SPELL_NAME.POLTERGEIST_DEMON` (`apps/necro-compiler-game/src/hud/spellNames.ts:5`). Both are app-side display strings, not engine output, so the Specimen_Data module hard-codes them as **app-display constants** (Decision D3 below) rather than deriving them from `createEngine()`, but the test still asserts the underlying engine fact (HIGH + `UNCAUGHT_EXCEPTION` on `routeRequest`) that makes the Necro mapping apply.
- InfraShield chip: **"routeRequest · blast radius 71% · 15 nodes"** — `routeRequest` is `fn.name`; `71%` is `Math.round(fault.blastRadiusScore * 100)`; `15 nodes` is `fault.affectedNodes.length`. All three are derived directly from engine output.
- CLI chip / CLI_Band result lines: **"HIGH routeRequest uncaught · fix available"** — `finding.severity`, `fn.name`, the existing CLI label map (`UNCAUGHT_EXCEPTION → "uncaught"`, `packages/morpheus-cli/src/scan/labels.ts:5`) and `"fix available"` when `planRemediation` is non-null (matching the CLI's own `FIX_MARKER`, `packages/morpheus-cli/src/scan/findingRows.ts:10`). Derived from engine output plus the CLI's existing label vocabulary, which the test imports as a value, not by duplicating the string in the core.

## Architecture

```
Hero (header)
 └─ SpecimenDiagram (plays once, reads specimenData)
     ├─ CodePanel
     ├─ EngineNode (Parse/Analyze/Mutate/Verify)
     ├─ BodyChip × 3 (Necro, Infra, CLI)
     └─ OutcomeStrip (diff + RollbackBadge)

main
 ├─ TryYourCode        (unchanged)
 ├─ BodiesSection (id="demo")
 │   ├─ BodyVideo (necro)  ─┐
 │   ├─ SpineLine            ├─ joined visually, IntersectionObserver-driven
 │   └─ BodyVideo (infra)  ─┘
 ├─ CliBand            (types command, shows 3 result lines, reads specimenData)
 ├─ Anatomy            (unchanged content, heading alignment only)
 ├─ ScanSnippet        (unchanged)
 └─ BuiltWithKiro      (unchanged, ledger)

Footer                 (unchanged)
```

`specimenData.ts` is imported by `SpecimenDiagram`, the `BodyChip`s, and `CliBand`, and by its own verification test — one source, four readers.

## Components and Interfaces

### `site/src/components/specimenData.ts` (new, ≤150 lines)

```ts
export interface BugSpecimen {
  readonly codeLine: string;          // e.g. "if (method === \"GET\") { ... }"
  readonly fileLabel: string;         // "sample/api-gateway.ts:7"
  readonly functionName: string;      // "routeRequest"
}

export interface BodyChipData {
  readonly kind: "necro" | "infra" | "cli";
  readonly label: string;             // visible chip text, e.g. body-specific result string
  readonly href: string;              // app URL or "#cli-band"
  readonly ariaLabel: string;         // "View result in <body>"
}

export interface OutcomeData {
  readonly diffBefore: string;        // one line, e.g. "const users = await db.query(...)"
  readonly diffAfter: string;         // one line, wrapped in try/catch
  readonly rollbackBadge: string;     // "rollback verified · SHA-256 identical"
}

export interface CliResultLine {
  readonly text: string;              // "HIGH routeRequest uncaught · fix available"
}

export const SPECIMEN_BUG: BugSpecimen;
export const ENGINE_STAGES: readonly string[]; // ["Parse", "Analyze", "Mutate", "Verify"]
export const BODY_CHIPS: readonly BodyChipData[];   // length 3, order Necro/Infra/CLI
export const OUTCOME: OutcomeData;
export const CLI_COMMAND: string;                    // "pnpm morpheus scan owner/repo"
export const CLI_RESULT_LINES: readonly CliResultLine[]; // length 3, shared by CLI chip and CLI_Band
export const SPECIMEN_TEXT_ALTERNATIVE: string;      // one sentence, the a11y text alt (2.6)
```

`BODY_CHIPS[2]` (`kind: "cli"`) has `href: "#cli-band"`; `CliBand`'s root carries `id="cli-band"` so Requirement 5.4 (CLI chip moves to the CLI_Band) is a plain in-page anchor, no JS scroll handler needed, and it is keyboard- and screen-reader-navigable by default.

`BODY_CHIPS[0].label` and `BODY_CHIPS[1].label` are the exact brief strings; `BODY_CHIPS[2].label` and `CLI_RESULT_LINES` share the same derived string so Requirement 10.7 is satisfied by construction (one array feeds both).

### `site/src/components/SpecimenDiagram.tsx` (new)

Renders the Code_Panel, Engine_Node (`ENGINE_STAGES`), three `BodyChip` anchors, and the Outcome_Strip. Takes no props; reads `specimenData` directly (matches the existing `anatomyData.ts` pattern). Owns the `useReducer(sequenceReducer, initialStep)` call and a `useEffect` that dispatches `"advance"` on a `setTimeout` cadence (four steps over ≤4s, ~1000ms apart, each visual transition ≤400ms per Requirement 3.6) unless `prefers-reduced-motion: reduce` is active, in which case it dispatches `"reduced-motion"` once on mount to jump to the final step (Requirement 3.3). Reserves a fixed `min-height`/`aspect-ratio` in `specimenDiagram.css` so no step causes layout shift (Requirement 3.7).

### `site/src/components/sequenceReducer.ts` (new)

```ts
export type SpecimenStep = 0 | 1 | 2 | 3; // bug-found, measured, fixed, verified
export type SpecimenEvent = { readonly type: "advance" } | { readonly type: "reduced-motion" };
export function sequenceReducer(step: SpecimenStep, event: SpecimenEvent): SpecimenStep;
```

Pure function: `"advance"` increments up to `3` and then stays at `3` (absorbing); `"reduced-motion"` always returns `3`. No closures over time or DOM; this is what Requirement 3.4/3.5 and Property 2 test directly without rendering.

### `site/src/components/BodiesSection.tsx` + `BodyVideo.tsx` + `SpineLine.tsx` + `PauseControl.tsx` (new)

- `BodiesSection`: `<section id="demo">`, left-aligned `<h2>`, flex row of two `BodyVideo`s with `SpineLine` between them. Holds `hoveredId`/`focusedId` state (same pattern as the current `Hero`'s `expanded` state) and applies `flex-grow: 1.35` to the active video, `1` to the other, via a `data-expanded` attribute consumed in CSS (Requirement 8.3). `useWideLayout`-independent; flex-direction is row at all widths since both videos are meant edge-to-edge (full-bleed per Requirement 6.2).
- `BodyVideo`: wraps a `<video autoplay muted loop playsinline poster={...}>`, its `Caption_CTA`, and (unless reduced motion) a `PauseControl`. Uses one `IntersectionObserver` per instance (created in a `useEffect`, disconnected on unmount) to: (a) defer setting `<source>` children until the entry is within a root margin of the viewport (Requirement 6.6), (b) call `video.pause()` when `!isIntersecting` and `video.play()` when `isIntersecting && !userPaused` (Requirements 6.7–6.8). An `onError` handler on `<video>` sets a `loadFailed` flag that keeps the `<img>` poster rendered in place of the video element (Requirement 6.10). Under `prefers-reduced-motion`, it renders only the `<img poster>` and never attaches sources (Requirement 6.9).
- `PauseControl`: `<button>` 44×44 max, `aria-label` built from a template (`Pause/Resume ${name} video`), toggles `userPaused` in the parent; hidden entirely (not just visually) under reduced motion (Requirement 7.6) so it is excluded from the tab order.
- `SpineLine`: `<div aria-hidden="true">` with a vertical line and dot nodes, purely decorative (Requirement 8.2).

### `site/src/components/CliBand.tsx` (new)

Uses one `IntersectionObserver` to start a typing effect exactly once (a `hasStarted` ref gate makes repeated intersection entries a no-op, Requirement 10.2). The effect advances a `typedLength` state from `0` to `CLI_COMMAND.length` on an interval; rendered text is always `CLI_COMMAND.slice(0, typedLength)` (Requirement 10.1, Property: typed text is always a prefix of the full command). A visually-hidden element always contains the full `CLI_COMMAND` text for assistive tech (Requirement 10.5), and the container reserves `min-height` for the command line plus three result lines from first paint (Requirement 10.6). Under reduced motion, `typedLength` initializes to the full length and the three `CLI_RESULT_LINES` render immediately (Requirement 10.4).

### `Hero.tsx` (rewritten)

Drops `HALVES`/`WorldCard`/`Hairline` usage. Renders the eyebrow, `<h1>One bug, three bodies</h1>`, the headline, one sub-headline `<p>`, the two CTAs (`Try it on your own code` → `#try-your-code`-equivalent anchor already used by `TryYourCode`'s section id; `Watch the demo` → `#demo`), and `<SpecimenDiagram />`. No video or Caption_CTA markup lives here (Requirement 1.8).

### `WorldCard.tsx`

Kept only as the module exporting `NECRO_URL`/`INFRA_URL` (still imported by `TryYourCode.tsx`, `Footer.tsx`, and now `BodyVideo`'s captions and `specimenData.ts`'s `BODY_CHIPS` hrefs) — **Decision D1**. The `WorldCard` component itself (the old world-card markup) is deleted since the Hero no longer renders world cards; `Hairline` is deleted since Requirement 8.6/15.4 forbid hairlines. `NECRO_URL`/`INFRA_URL` move to a small new `site/src/urls.ts` module (8 lines) so deleting `WorldCard.tsx`'s component doesn't orphan a constants-only file under a component-sounding name — **Decision D2**. Every existing import of `NECRO_URL`/`INFRA_URL` is updated to the new path; their values and behavior (and `repoLink.ts`'s own tests) are unchanged.

### Steering file reconciliation with 00-skeleton-isolation (Decision D4)

`.kiro/steering/00-skeleton-isolation.md` is a separate, unrelated steering file governing `packages/` and `apps/`; this feature touches neither. Its import boundary rule (R3) already restricts only `apps/*`, not `site/`, so no change to `00-skeleton-isolation.md` or to rule R3 is needed or made. `site-design-system.md` is updated by this feature per Requirement 15; the two steering files remain independent and are not merged or cross-referenced beyond the existing "Nothing under `packages/morpheus-ast-core/`... is changed for site work" sentence already present in both.

## Data Models

```ts
// site/src/components/sequenceReducer.ts
type SpecimenStep = 0 | 1 | 2 | 3;
type SpecimenEvent = { type: "advance" } | { type: "reduced-motion" };

// site/src/components/specimenData.ts — see Components section above for full shape
```

No persisted or server-side data; everything is a compile-time constant module plus two small pieces of client-only UI state (`typedLength`, `hoveredId/focusedId`, `userPaused`, `specimenStep`).

## lint:boundaries decision (Decision D5, Requirement 4.5–4.6)

`scripts/check-boundaries.mjs` was run against the current tree with a probe test file at `site/src/__probe.test.ts` importing `createEngine` from `packages/morpheus-ast-core/src/index` directly. The checker passed with exit code 0 and zero violations, because its R3 rule (the only rule that restricts importers of the core) matches paths under `apps/`, not `site/`. **Conclusion: no code change to `scripts/check-boundaries.mjs` is strictly required for the test in Requirement 4.1 to pass.**

Requirement 4.6 nonetheless asks for an explicit, scoped allowance if one is needed. To make the permission intentional and auditable rather than accidental, this design adds one narrow rule, **R9**, to `check-boundaries.mjs`:

- R9 scans files under `site/` whose path matches `site/**/*.test.ts`. Such a file may import `morpheus-ast-core`'s `src/index` (or the `morpheus-ast-core` bare specifier) or `src/contracts` / `morpheus-ast-core/contracts`. Any other `site/**/*.test.ts` import of a `morpheus-ast-core` path is a violation. Non-test files under `site/` are not newly restricted by R9 (Requirement 4.7 is enforced by a site-side test instead — see Property 7 — since `site/` is outside this script's existing jurisdiction and adding a second enforcement path for the same fact keeps the checker's existing apps-only scope intact).
- This mirrors the existing R6 pattern (CLI import allowance) almost exactly, so it is a ~12-line addition near R6, not a new mechanism.

## Error Handling

- **Video source fails to load** (Requirement 6.10): `<video onError>` sets `loadFailed`; render branches to show only the `<img poster>`, no retry, no console noise beyond the browser's own.
- **Specimen_Data / engine mismatch** (Requirement 4.4): the verification test asserts equality per field and includes the differing field's name and both values in the assertion message (e.g. `expect(BODY_CHIPS[1].label, "InfraShield chip").toBe(derived.infraLabel)`), so a future sample-repo change fails loudly and specifically rather than as one opaque diff.
- **Reduced motion detection**: read once via `window.matchMedia("(prefers-reduced-motion: reduce)").matches` at mount in each animated component (`SpecimenDiagram`, `BodyVideo`, `CliBand`, `BodiesSection`'s transition), matching the existing codebase convention (no new global store needed); tests set this via a `matchMedia` mock as the existing test suite likely already does for other motion-sensitive components.
- **IntersectionObserver absence** (older test environments): components guard with `typeof IntersectionObserver === "undefined"` and fall back to "always visible/intersecting" so the page still functions in environments without it; the test suite stubs a mock `IntersectionObserver` (common pattern for this feature's video/CLI tests).

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Body_Chip and CLI result rendering reflects Specimen_Data

For any value of `BODY_CHIPS` and `CLI_RESULT_LINES` (varying label/text/href content while keeping the three-chip, three-line shape), the rendered chip and result-line text nodes equal the corresponding `label`/`text` fields of the data module, and no Body_Chip or Outcome_Strip or CLI result text comes from a literal outside `specimenData.ts`.

**Validates: Requirements 2.3, 2.5, 10.7**

### Property 2: Sequence_Reducer is deterministic and the final step is absorbing

For all `SpecimenStep` values and `SpecimenEvent` values, calling `sequenceReducer` twice with the same `(step, event)` pair returns the same result; and for any step, dispatching `"advance"` repeatedly never produces a value outside `0..3`, never decreases, and once step `3` is reached, any further `"advance"` or `"reduced-motion"` event leaves it at `3`.

**Validates: Requirements 3.2, 3.4, 3.5**

### Property 3: Body_Video play state is a pure function of intersection and pause state

For any sequence of IntersectionObserver entries (`isIntersecting: boolean`) and Pause_Control toggle events applied to a `BodyVideo`, the video is playing if and only if the most recent intersection entry had `isIntersecting: true` and the Pause_Control has not been toggled to "paused" since the last resume.

**Validates: Requirements 6.7, 6.8**

### Property 4: Body_Video defers and recovers source loading only near the viewport

For any sequence of intersection entries, the `<video>` element's media sources are attached on or after the first entry whose bounding state is "near or within the viewport," and never before such an entry occurs.

**Validates: Requirements 6.6**

### Property 5: Pause_Control toggling is a round trip

For any `BodyVideo` in a playing state, activating its Pause_Control once yields a paused state with a resume-labeled control, and activating it a second time returns both the play state and the accessible name to their original values.

**Validates: Requirements 7.3, 7.4**

### Property 6: Hover or focus on one Body_Video expands only that one

For any of the two Body_Videos and for either trigger kind (pointer hover or keyboard focus), activating the trigger on that video sets its `flex-grow` to `1.35` while the other video's `flex-grow` remains `1`; removing the trigger returns both to `1`.

**Validates: Requirements 8.3**

### Property 7: Non-test Landing_Page source files never import the core

For all files under `site/src/` whose name does not match `*.test.ts`, no import specifier resolves to a path under `packages/morpheus-ast-core/`.

**Validates: Requirements 4.7**

### Property 8: The boundary allowance (R9) is scoped to site test files and to two import paths

For any file path and any import specifier, the R9 allowance permits the import if and only if the file path matches `site/**/*.test.ts` and the specifier resolves to `packages/morpheus-ast-core/src/index` or `packages/morpheus-ast-core/src/contracts` (or their public-entry equivalents); every other combination of path and specifier is rejected.

**Validates: Requirements 4.6**

### Property 9: CLI_Band typed text is always a prefix of the full command

For any typed-length value from `0` to `CLI_COMMAND.length` reached during the typing effect, the rendered visible text equals `CLI_COMMAND.slice(0, typedLength)`, and the visually-hidden text node always equals the full `CLI_COMMAND`.

**Validates: Requirements 10.1, 10.5**

### Property 10: CLI_Band starts typing exactly once regardless of repeated intersection

For any sequence of IntersectionObserver entries containing one or more `isIntersecting: true` entries, the typing effect's start action fires exactly once, on the first such entry.

**Validates: Requirements 10.2**

### Property 11: No color, spacing or motion-duration literal escapes the token file

For all CSS rules in files under `site/src/` other than the `:root` block of `site/src/site.css`, every color, spacing and duration value is a `var(--token)` reference, never a hex/`rgb()`/`rgba()`/raw-px/raw-ms literal.

**Validates: Requirements 13.1, 13.2**

### Property 12: Only allowed font sizes and font families are used

For every `font-size` declaration under `site/src/`, the value is one of `12, 14, 16, 18, 24, 32, 56` (px); for every `font-family` declaration, every named family appears in the Steering_File's font allowlist.

**Validates: Requirements 13.3, 13.4**

### Property 13: No transition or animation exceeds 400ms

For every `transition-duration` and `animation-duration` declaration (including shorthand `transition`/`animation`) under `site/src/`, the duration value is at most 400ms.

**Validates: Requirements 13.5**

### Property 14: Anti-slop patterns are absent from all site files

For all files under `site/src/`, no gradient background, no `backdrop-filter`, no emoji character used in rendered icon/button content, and no occurrence of the phrase "Two worlds" appears.

**Validates: Requirements 11.1, 13.6**

### Property 15: Every section heading and interactive element follows global layout and focus rules

For all section heading elements (`h1`/`h2`) rendered by the page, the computed text alignment is left; and for all interactive elements (links, buttons, and the Pause_Control) rendered by the page, the keyboard-focus outline color resolves to the `--focus` token.

**Validates: Requirements 11.3, 12.3, 5.5, 7.5**

### Property 16: Token color pairs meet their contrast threshold

For all color-token pairs used as (text, background) by body text, large text, or component boundaries on the page — including the new `--ember`/`--serious-bg`, `--tag-yellow`/`--tag-black` pairs — the computed contrast ratio is at least 4.5:1 for body text and at least 3:1 for large text or boundaries.

**Validates: Requirements 9.5, 12.2**

## Testing Strategy

**Unit / example tests** (concrete, fixed scenarios):
- Hero renders exactly one `<h1>` with the exact text; headline, sub-headline, and both CTA hrefs (`#try-your-code`, `#demo`) are present (1.1–1.7).
- Hero contains no `<video>` element and no Caption_CTA text (1.8).
- `SpecimenDiagram` renders the Code_Panel, Engine_Node with the four stage names in order, three chip anchors, and the Outcome_Strip with the exact badge text (2.1, 2.2, 2.4).
- A text-alternative node describing bug → verified rollback exists (2.6).
- Under a `matchMedia` reduced-motion mock, `SpecimenDiagram` renders step `3` synchronously on mount, with no intermediate step observed (3.3).
- With real timers faked, the full sequence (`"advance"` dispatched on schedule) reaches step `3` within `4000ms ± 500ms` (3.1).
- CSS source scan confirms specimen-diagram transitions declare only `transform`/`opacity` properties (3.6).
- The Sample_Repo verification test (4.1–4.3): calls `createEngine()`, derives `routeRequest`'s blast-radius percent, affected-node count, and the HIGH/`UNCAUGHT_EXCEPTION` finding with its fix-availability, and asserts each `specimenData.ts` string against the derived value, naming the differing field on failure (4.4).
- `lint:boundaries` run against the repository with the new `site/**/*.test.ts` importing the core entry still exits 0 (4.5), and a fixture-tree test (using `BOUNDARY_ROOT`, following the existing checker test pattern) confirms R9 rejects a disallowed combination (e.g., a non-test site file importing the core, or a test file importing an internal core path).
- Each of the three Body_Chip anchors has a non-empty `href`; Necro/Infra chips equal `NECRO_URL`/`INFRA_URL`; the CLI chip equals `#cli-band`, which is the `CliBand` root's `id` (5.1–5.4).
- `BodiesSection` has `id="demo"` and an `<h2>` with the exact left-aligned heading text; videos sit edge to edge with no horizontal padding (6.1, 6.2).
- Both `BodyVideo`s carry `autoplay`, `muted`, `loop`, `playsinline`, and a `poster` ending in `.webp` resolving under `site/public/previews/` (6.3, 6.4); both declare a fixed `aspect-ratio` (6.5).
- Under reduced motion, both videos show only the poster, start no playback, and hide their Pause_Control (6.9, 7.6, matches 14.2).
- Simulated `<video>` `error` event leaves the poster `<img>` visible (6.10, edge case).
- Both Pause_Controls are square, ≤44px, with the exact accessible-name template, and are reachable/operable via `Tab` + `Enter`/`Space` (7.1, 7.2, 7.7).
- `SpineLine` renders with `aria-hidden="true"` (8.2); no `<hr>` or hairline class exists between any two sections (8.6).
- Flex-grow transition duration reads `var(--dur-expand)` (400ms) in CSS (8.4); reduced motion removes the transition property for that rule (8.5).
- Caption_CTAs render at the bottom-left, with the exact copy and the `--ember`/`--tag-yellow`+`--tag-black` classes, no `border-radius: 999px` or equivalent, and `href` equal to `NECRO_URL`/`INFRA_URL` (9.1–9.4, 9.6).
- After the typing effect completes, three result lines labelled "Body 3 · morpheus CLI" render, matching `CLI_RESULT_LINES` (10.3); under reduced motion the full command and all three lines render immediately with no intermediate typed state observed (10.4); the container's reserved `min-height` is set from first render (10.6).
- Static scan of `site/` confirms "Two worlds" does not occur anywhere (11.1, matches 14.6); the try-your-code, anatomy, scan-output, ledger, and footer sections are still present and unchanged in content (11.2); the page has exactly one `<h1>` and no skipped heading level (11.4).
- Existing `repoLink.ts`/`repoLink.test.ts` and `ledgerCounts.test.ts` assertions are re-run unmodified and continue to pass (11.5, 11.6).
- Extend `a11y.test.tsx` to assert zero serious/critical axe violations in both the default and the reduced-motion render (12.1, matches 14.7); viewport forced to 320px shows no horizontal scrollbar (12.4); the existing wide-code-block scroll region keeps its `role="region"`/`aria-label`/`tabIndex={0}` (12.5).
- `site.css` contains exactly one `@media (prefers-reduced-motion: reduce)` block, and it names the specimen, video-autoplay, and CLI-typing selectors (13.7).

**Property tests** (minimum 100 iterations each, tagged `Feature: landing-core-story, Property N: <text>`):
- Properties 1–16 above, implemented with `fast-check` generators over: synthetic `BODY_CHIPS`/`CLI_RESULT_LINES`-shaped records (Property 1); the full `SpecimenStep`/`SpecimenEvent` space (Property 2); random finite sequences of `{isIntersecting, pauseToggle}` events (Properties 3, 5); random intersection-entry sequences (Properties 4, 10); random `{video, triggerKind}` pairs (Property 6); the actual file list under `site/src/` for static-analysis properties (Properties 7, 11–14, reusing the existing `antiSlop.test.ts`/`colorLiterals.pbt.test.ts`/`fontAllowlist.pbt.test.ts` generators and extending their file globs to the new components); random `(path, specifier)` pairs for the boundary-checker logic (Property 8, exercised as a pure function extracted from or mirroring the R9 predicate); random typed-length integers in range (Property 9); the rendered set of heading/interactive elements (Property 15); and the token hex-pair table including the two new pairs (Property 16, extending `contrast.pbt.test.ts`'s existing generator).
