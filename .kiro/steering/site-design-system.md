---
inclusion: fileMatch
fileMatchPattern: site/**
---
# Site: "Two Worlds" Design System
This file governs every visual and copy change in `site/`. The landing page presents one AST engine and its two applications. The left or top half is the serious cloud-resilience tool (InfraShield). The right or bottom half is the gothic dungeon game (Necro Compiler). Nothing under `packages/morpheus-ast-core/`, `apps/infrashield-chaos/` or `apps/necro-compiler-game/` is changed for site work.

## Verified copy
- All copy, counts, file paths, commands and captured output on the page are verified against the repository before they are written.
- A count that cannot be verified is omitted. No rounded, estimated or superlative figures.
- Each Ledger count shows the command that produced it.
- Diagram labels name files that exist. Preview images referenced by the page exist under `site/public/previews/`. A missing image is reported, never replaced.

## Design_Tokens rule
- Every color, type size, spacing value and motion duration is a CSS custom property in the `:root` block of `site/src/site.css`.
- All other CSS and TSX reads `var(--token)`. No hex, `rgb()` or `rgba()` literal appears anywhere else under `site/src/`.
- A value is never defined in a second place.

## Color tokens
Serious half (palette follows `infrashield-design-system.md`):
| Token | Hex | Use |
|---|---|---|
| --serious-bg | #0b0d0c | Half background |
| --serious-panel | #15181a | Panels |
| --serious-edge | #6f787b | 1px boundaries (3.9:1 or more on both backgrounds) |
| --serious-text | #e9e4d4 | Body text (14:1 or more) |
| --serious-muted | #9a9a8c | Secondary text (6.8:1 on bg) |
| --serious-accent | #ffa83a | Links and accents (10:1 on bg) |

Gothic half (palette follows `necro-design-system.md`):
| Token | Hex | Use |
|---|---|---|
| --gothic-bg | #07050a | Half background |
| --gothic-panel | #120c10 | Panels |
| --gothic-edge | #8a7565 | 1px boundaries (4.4:1 or more on both backgrounds) |
| --gothic-text | #e8dcc4 | Body text (14.9:1 on bg) |
| --gothic-muted | #d9c7a1 | Secondary text (12.2:1 on bg) |
| --gothic-accent | #ff6a2b | Links and accents (6.8:1 or more) |

Shared:
| Token | Hex | Use |
|---|---|---|
| --focus | #ffd54a | Focus ring on every interactive element (13.8:1 or more on both backgrounds) |

- Body text needs 4.5:1 and large text or component boundaries need 3:1, in both halves. A test computes this from the token values.

## Typefaces (allowlist)
Property 11 reads this list. Every `font-family` name in `site/**/*.css` must appear here. Generic keywords `monospace`, `sans-serif` and `serif` are the only permitted fallbacks.

<!-- font-allowlist:start -->
- Barlow Condensed
- Cinzel
- IBM Plex Sans
- IBM Plex Mono
<!-- font-allowlist:end -->

| Family | Role | @fontsource package | Weights | Subset |
|---|---|---|---|---|
| Barlow Condensed | Serious half headings | `@fontsource/barlow-condensed` | 600, 700 | latin |
| Cinzel | Gothic half headings | `@fontsource/cinzel` | 600 | latin |
| IBM Plex Sans | Prose | `@fontsource/ibm-plex-sans` | 400 | latin |
| IBM Plex Mono | Commands, counts, code | `@fontsource/ibm-plex-mono` | 400 | latin |

- Import only these weights and the `latin` subset, in `site/src/fonts.ts`, for example `@fontsource/cinzel/latin-600.css`.
- Fonts come from `@fontsource` packages listed in `site/package.json` dependencies. No Google Fonts or other external font host.
- Every font face uses `font-display: swap`.

## Type scale (px)
12, 14, 16, 18, 24, 32, 56. No other font sizes. Tokens: `--fs-12`, `--fs-14`, `--fs-16`, `--fs-18`, `--fs-24`, `--fs-32`, `--fs-56`. Body text is 16 and never below 14, except 12 for secondary command annotations.

## Spacing
`--s1` 8, `--s2` 16, `--s3` 24, `--s4` 32, `--s6` 48, `--s8` 64 (px). Use no other spacing values.

## Motion
- Tokens: `--dur-fast` 150ms, `--dur-expand` 400ms. No duration exceeds 400ms.
- Hover_Expand uses a `grid-template-columns` or `flex-grow` transition of at most 400ms (`--dur-expand`).
- All other animation touches only `transform` and `opacity`.
- A single `@media (prefers-reduced-motion: reduce)` block in `site.css` zeroes `transition-duration` and `animation-duration` and disables the hairline draw and pulse.
- Content is visible on load without waiting for an animation. No auto-playing animation runs longer than 5 seconds without a pause control.
- Hover and keyboard focus trigger Hover_Expand equally.

## Anti-slop rules
Reject any change that does one of these:
- NO purple-to-blue gradient backgrounds. No gradient backgrounds.
- NO emoji used as icons.
- NO glassmorphism: no `backdrop-filter`, no frosted translucent cards.
- NO three-column icon-and-title feature grids. Use a linear list or pipeline.
- NO placeholder text ("Lorem ipsum"), unverified metrics or testimonials.
- NO copy with the words "revolutionary", "seamless", "cutting-edge" or "unleash".
- NO typeface outside the allowlist above. No Inter, Roboto, Arial or system-ui.
- NO raw color literal outside the `:root` block of `site/src/site.css`.
- NO use of the TypeScript type `any`.

## Accessibility
- Landmarks `<header>`, `<main>`, `<footer>`. Exactly one `<h1>`. No skipped heading levels.
- Visible focus ring (`--focus`) on every interactive element. All controls work by keyboard alone.
- Hero previews have non-empty `alt`, numeric `width` and `height`. Hero images use `fetchpriority="high"`. Images below the fold use `loading="lazy"`.
- No horizontal scrolling at 320px. Wide code blocks scroll inside a focusable, labeled region.
- Errors appear in an `aria-live="polite"` region and keep the entered value.

## File size and Quality_Gates
- Every file under `site/` written or changed by site work has at most 150 lines. Split by concern, with a co-located `.css` file per component.
- All five commands must pass with zero violations and exit code 0 before work is done:
  1. `pnpm run lint:length`
  2. `pnpm run lint:boundaries`
  3. `pnpm run typecheck`
  4. `pnpm run test`
  5. `pnpm run build:site`
- `site/src/repoLink.ts` and its tests keep their behavior. Do not weaken their assertions.
- The OG image script (`site/scripts/generate-og-image.mjs`) runs only by hand with `pnpm --filter ./site run og:generate`, never from `build` or `dev`.
