# Design Document

## Overview

This redesign reworks the existing `site/` landing page into a "two worlds" page. The current page (`Hero`, `WorldCard`, `TryYourCode`, `HowItWorks`, `BuiltWithKiro`, `Footer`, `repoLink.ts`) already contains most of the required behavior — repo parsing, a try-it input, a Kiro ledger, a footer — so this design **reshapes and extends** those files rather than replacing the architecture. The main structural change is splitting the single-column `Hero` + `WorldCards` pair into one split-hero component (`Hero` becomes the two-halves component), and adding three new sections (`Anatomy`, `ScanSnippet`) plus a steering file and an OG-image script. `HowItWorks` is restructured from a 3-column icon grid (banned by Requirement 11.2) into a linear pipeline list.

Every new or changed `.ts`/`.tsx` file under `site/` stays at or under 150 lines, matching the existing project convention of one concern per file plus a co-located `.css` file.

## Architecture

```
site/
  index.html                      (updated: OG/twitter meta, title/description)
  src/
    main.tsx                      (unchanged)
    App.tsx                       (updated: new section order)
    site.css                      (updated: Design_Tokens, fonts, reduced-motion)
    sections.css                  (updated: HowItWorks → pipeline list, ledger)
    repoLink.ts                   (unchanged — behavior and tests preserved)
    repoLink.test.ts              (unchanged)
    repoLink.pbt.test.ts          (unchanged)
    repoLink.invalid.pbt.test.ts  (unchanged)
    indexHtml.test.ts             (updated: add OG/twitter assertions)
    components/
      Hero.tsx                    (rewritten: split hero, two halves, hairline)
      hero.css                    (rewritten: split-hero layout, hover-expand)
      WorldCard.tsx                (kept as the per-half card content, reused inside Hero)
      worldCards.css               (kept, scoped to half content)
      TryYourCode.tsx              (updated: two submit actions, aria-live error)
      tryYourCode.css              (unchanged structure, minor additions)
      HowItWorks.tsx               (rewritten: pipeline list, not icon grid)
      Anatomy.tsx                  (new: engine + two consumers SVG diagram)
      anatomy.css                  (new)
      ScanSnippet.tsx              (new: static scan output block)
      scanSnippet.css              (new)
      BuiltWithKiro.tsx            (updated: exact counts + per-item command)
      Footer.tsx                   (updated: app links)
      __tests__/
        staticSections.test.tsx    (updated/extended)
        TryYourCode.test.tsx       (updated: two actions)
        Hero.test.tsx              (new: hover-expand, images, hairline)
        copyAudit.test.ts          (new: banned words, color-token, font allowlist properties)
        contrast.ts                (new: pure contrast-ratio helper, tested by copyAudit or its own file)
  scripts/
    generate-og-image.mjs          (new: OG_Script, manual-only, uses sharp)
  public/
    og.png                        (new: committed 1200x630 OG_Image)
    previews/
      infrashield-preview.webp     (existing, 1440x900 — reused, resized via CSS)
      necro-preview.webp           (existing, 1440x900 — reused, resized via CSS)

.kiro/steering/site-design-system.md   (new steering file)
```

No file under `packages/morpheus-ast-core/`, `apps/infrashield-chaos/`, or `apps/necro-compiler-game/` is touched.

### Component responsibilities

- **`Hero`** (`src/components/Hero.tsx` + `hero.css`): renders `<header className="hero">` containing the Hairline SVG and two `<article>` halves (Serious_Half, Gothic_Half), each with a `Preview_Image`, heading, tagline, and an "Enter" link. Hover/focus state is tracked per half with `onPointerEnter`/`onPointerLeave`/`onFocus`/`onBlur` and expressed through a `data-expanded` attribute consumed by CSS `grid-template-columns` transitions — satisfying Requirements 2.4–2.6 and 9.5 (focus and hover are equivalent triggers, so keyboard-only users get the same behavior).
- **`WorldCard`**: becomes the half's inner content renderer (name, tagline, art/preview, enter link), reused by `Hero` for both halves. `WorldCards` (the old side-by-side section below the hero) is removed — its content now lives inside `Hero` to avoid duplicating the two-world concept in two places on the page.
- **`TryYourCode`**: keeps `repoLink.ts` untouched; adds a second, explicitly separate submit action (Requirement 3.6) already present as two buttons (`try-code-button--ember` / `try-code-button--cyan`) — only the error-message plumbing needs an explicit `aria-live="polite"` region (Requirement 3.4) and must retain the entered value (Requirement 3.3), which the current `value` state already does since `setValue` is never cleared on error.
- **`HowItWorks`**: keeps the three `Parse → Analyze → Mutate` steps as data but renders them as an ordered, single-column pipeline (`<ol>` with a connecting vertical rule) instead of a 3-column grid, satisfying Requirement 11.2 without losing content.
- **`Anatomy`** (new): inline SVG with `<title>`/`<desc>`, one central node labeled with the real module path `packages/morpheus-ast-core/src/index.ts`, and two consumer nodes labeled with the real adapter paths `apps/infrashield-chaos/src/adapter.ts` and `apps/necro-compiler-game/src/adapter.ts`.
- **`ScanSnippet`** (new): a `<pre><code>` block inside a horizontally scrollable, keyboard-focusable (`tabIndex={0}`, `role="region"`, labeled) container. First line is the command; the remaining lines are the captured output of `pnpm morpheus scan .` copied verbatim (with ellipsis) from `docs/KIRO_USAGE.md`'s committed transcript, which was captured from a real run — so it is labeled as captured, not illustrative (Requirement 5.2 branch).
- **`BuiltWithKiro`**: counts are recomputed from the repository (specs, steering files, hooks, tests) and each `Feature` gains a `command` field rendered in a `<code>` element styled as visually secondary; any count that cannot be verified is omitted from the `FEATURES` array entirely (Requirement 6.4).
- **`Footer`**: adds direct links to both application URLs alongside the existing repository link and MIT license text; stays a `<footer>` landmark.

## Components and Interfaces

See **Architecture** above for the file layout and the responsibilities of `Hero`, `WorldCard`, `TryYourCode`, `HowItWorks`, `Anatomy`, `ScanSnippet`, `BuiltWithKiro`, and `Footer`. Public interfaces exposed to tests and between components are listed under **Interfaces** below; data shapes are listed under **Data Models**.

## Data Models

```ts
// components/Hero.tsx
interface HalfSpec {
  readonly id: "serious" | "gothic";
  readonly name: string;
  readonly tagline: string;
  readonly href: string;
  readonly previewSrc: string;
  readonly previewAlt: string;
  readonly previewWidth: number;
  readonly previewHeight: number;
}

// components/BuiltWithKiro.tsx
interface Feature {
  readonly name: string;
  readonly fact: string;      // exact integer counts only, no rounding words
  readonly command: string;   // e.g. "find .kiro/specs -maxdepth 1 -type d | wc -l"
}

// components/Anatomy.tsx
interface AnatomyNode {
  readonly id: string;
  readonly label: string;     // must equal an existing repo path
  readonly x: number;
  readonly y: number;
}
```

No server or persisted data model is introduced; all data is static, repository-derived constants checked in at authoring time.

## Interfaces

- **`repoLink.ts`** keeps its existing public surface (`parseRepoReference`, `formatRepoSlug`, `buildAppUrl`, `REPO_FORMAT_HINT`, `RepoSlug`) unchanged, so `repoLink.test.ts`, `repoLink.pbt.test.ts`, and `repoLink.invalid.pbt.test.ts` keep passing without modification (Requirement 3.5).
- **`contrast.ts`** (new, pure): `contrastRatio(fgHex: string, bgHex: string): number`, computed via relative luminance per WCAG formula — no DOM dependency, so it is directly property-testable.
- **`generate-og-image.mjs`** (new script, Node + `sharp`, not imported by any app code): reads the two `Preview_Images`, composites them side by side onto a 1200×630 canvas, writes `site/public/og.png`. Invoked only via a `package.json` script (`"og:generate": "node scripts/generate-og-image.mjs"`), never from `build` or `dev`. Exits non-zero with the missing file's path printed to stderr if a `Preview_Image` is absent.

## Error Handling

- **Invalid repo input**: `parseRepoReference` returns `null`; `TryYourCode` sets an error flag, renders the hint inside the `aria-live="polite"` region with `role="alert"`, and leaves the input `value` untouched (no state is cleared on failure).
- **Missing `Preview_Image` at OG generation time**: `generate-og-image.mjs` checks `existsSync` for each required file before compositing; on the first missing file it writes `Missing preview image: <path>` to stderr and calls `process.exit(1)` without writing a placeholder.
- **Missing `Preview_Image` referenced by the Hero at implementation time**: handled as a pre-implementation verification task (not a runtime error path) — Requirement 14 is satisfied by a task that runs `test -f` against both existing files before any component code depends on them; both files already exist (`infrashield-preview.webp`, `necro-preview.webp`, 1440×900 each), so no missing-file stoppage is expected, but the check stays in the task list for safety.
- **Reduced motion**: a single `@media (prefers-reduced-motion: reduce)` block in `site.css` zeroes `transition-duration`/`animation-duration` and disables the hero hairline's draw/pulse keyframes, so `Hover_Expand` becomes an instant layout change rather than a transition.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Preview images are always properly described and sized

For all `Preview_Image` elements rendered in the Hero, each has a non-empty `alt` attribute and numeric `width` and `height` attributes.

**Validates: Requirements 2.9**

### Property 2: Valid repository submission always yields a correctly embedded URL

For any string accepted by `parseRepoReference` (i.e. `owner/repo` or a `github.com` URL), submitting it through either Try_Input action produces an application URL whose `repo` query parameter, when parsed back with `parseRepoReference`, yields the same `RepoSlug`.

**Validates: Requirements 3.2**

### Property 3: Invalid repository submission always shows the hint and keeps the value

For any string rejected by `parseRepoReference` (returns `null`), submitting it through either Try_Input action leaves the `aria-live="polite"` message region showing `REPO_FORMAT_HINT` and leaves the Try_Input's value equal to the submitted string.

**Validates: Requirements 3.3, 3.4**

### Property 4: Anatomy diagram labels always name real repository paths

For all text labels rendered inside the Anatomy_Diagram, each label string is a path that exists in the repository at test time.

**Validates: Requirements 4.3**

### Property 5: Ledger facts never contain approximate or superlative language

For all `Feature.fact` strings in the Built-with-Kiro ledger, the string contains only exact integers (no `~`, `about`, `approximately`, or superlative words such as `best`, `most`, `revolutionary`).

**Validates: Requirements 6.5**

### Property 6: Heading levels never skip a level

For all headings present in the rendered page, in document order, each heading's level is no more than one greater than the maximum heading level encountered so far.

**Validates: Requirements 9.2**

### Property 7: Design-token color pairs always meet their contrast threshold

For all declared (foreground, background) Design_Token pairs used for body text, the computed contrast ratio is at least 4.5:1; for all pairs used for large text or UI component boundaries, the computed contrast ratio is at least 3:1.

**Validates: Requirements 9.3**

### Property 8: Every interactive element stays keyboard-operable

For all interactive elements (links, buttons, inputs) rendered in the page, the element has no `tabIndex` of `-1`, and any element whose behavior changes on `onPointerEnter`/`onPointerLeave` (the Hero halves) also changes on the equivalent `onFocus`/`onBlur` pair.

**Validates: Requirements 2.4, 2.5, 9.5**

### Property 9: Image loading attributes always match fold position

For all `Preview_Image` elements rendered on the page, an image inside the Hero has `fetchpriority="high"` and no `loading="lazy"`, and every image below the Hero fold has `loading="lazy"`.

**Validates: Requirements 9.8**

### Property 10: Rendered copy never contains banned words

For all text content in the page's component source files, no banned word (`revolutionary`, `seamless`, `cutting-edge`, `unleash`, case-insensitive) appears.

**Validates: Requirements 11.4**

### Property 11: Font families are always drawn from the steering file's allowlist

For all `font-family` declarations across the site's CSS files, every named family appears in the Steering_File's typeface allowlist.

**Validates: Requirements 11.5**

### Property 12: Color literals never appear outside the token definition file

For all CSS files under `site/src` except the token definition file (`site.css`'s `:root` block), no raw hex or `rgb()`/`rgba()` color literal appears outside a `var(--token)` usage.

**Validates: Requirements 11.6**

### Property 13: No source file ever references an external font host

For all HTML and CSS source files under `site/`, no URL referencing `fonts.googleapis.com`, `fonts.gstatic.com`, or any other third-party font host appears.

**Validates: Requirements 12.2**

### Property 14: Every referenced preview image exists on disk

For all `previewSrc` values referenced by Hero half specs, the corresponding file exists under `site/public/previews/`.

**Validates: Requirements 14.1, 14.3**

## Testing Strategy

**Unit / example tests** (Vitest + Testing Library, extending the existing `staticSections.test.tsx` / `TryYourCode.test.tsx` pattern):
- Hero renders exactly one `<h1>`, the Hairline SVG with `<circle>`/`<path>` nodes and edges, and two halves each with one Preview_Image and one enter link (Requirements 2.1–2.3, 2.7, 2.8).
- Hover/focus toggles `data-expanded` on the correct half; leaving/blurring both halves restores the equal-size baseline (Requirements 2.4–2.6, round-trip style).
- Two distinct Try_Input submit actions exist, each targeting the correct app base URL (Requirement 3.6).
- Anatomy_Diagram has a `<title>` and `<desc>` and one central plus two consumer nodes (Requirements 4.1, 4.2).
- Scan_Snippet's first line equals the documented command string, and the block is a focusable, labeled, horizontally scrollable region (Requirements 5.4, 5.5).
- Ledger renders four items, each with a visible command string (Requirements 6.1, 6.3).
- Footer is a `<footer>` with links to the repo, both apps, and the MIT license text read from `LICENSE` (Requirements 7.1–7.4).
- `index.html` has the required `og:*`/`twitter:*` meta tags pointing at `og.png`, plus `lang`, viewport, and a `<title>` of at most 60 characters (Requirements 9.6, 9.9, 10.5, 10.6).
- `site/package.json` lists `sharp` as a devDependency and the `build` script does not invoke the OG script (Requirements 10.2, 10.3).
- `site/public/og.png` exists (Requirement 10.4).
- Reduced-motion media query zeroes transition/animation durations in `site.css` (Requirement 8.2); hero keyframes use a bounded, non-autoplaying-forever duration or a pause mechanism (Requirement 8.4).

**Property-based tests** (fast-check, ≥100 runs each, tagged `Feature: landing-two-worlds, Property N: ...`), implementing Properties 1–14 above. Properties 2 and 3 reuse arbitraries already defined in `repoLink.pbt.test.ts`/`repoLink.invalid.pbt.test.ts` for valid/invalid repository strings, composed with a rendered `TryYourCode` instance. Properties 4, 5, 10, 11, 12, 13, 14 operate on static source text (via `import.meta.glob(..., { query: "?raw" })`, matching the existing `indexHtml.test.ts` pattern) and real filesystem checks, so their "input space" is the fixed but enumerable set of source files and repository paths — each is still expressed as a universal quantification and run as a single deterministic check plus, where the underlying data is a generated string (Properties 5, 10, 12 banned-word/color-literal scanning), fed through fast-check string arbitraries to fuzz additional candidate substrings against the same regex/allowlist logic to increase confidence in the matcher itself.

**Process / Quality_Gates** (not unit tests): `pnpm run lint:length`, `pnpm run lint:boundaries`, `pnpm run typecheck`, `pnpm run test`, `pnpm run build:site` must each complete with zero violations/errors, per Requirement 13. These are run as part of the task checklist, not encoded as test functions.
