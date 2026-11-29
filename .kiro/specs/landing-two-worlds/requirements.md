# Requirements Document

## Introduction

This feature redesigns the landing page in `site/` as a "two worlds" page. One shared AST engine powers two applications: a serious cloud-resilience tool and a gothic dungeon game. The hero is split into two halves divided by an SVG hairline drawn as an AST. The page also offers a try-on-your-code CLI input, an anatomy diagram, a static scan snippet, a "Built with Kiro" ledger, a footer, a committed Open Graph image, and a steering file that governs the site design system.

Scope is limited to `site/` and `.kiro/steering/site-design-system.md`. No file under `packages/morpheus-ast-core/`, `apps/infrashield-chaos/` or `apps/necro-compiler-game/` is changed.

## Glossary

- **Landing_Page**: The single-page site built from `site/index.html` and `site/src/`.
- **Hero**: The top section of the Landing_Page, split into a Serious_Half and a Gothic_Half.
- **Serious_Half**: The Hero half presenting the cloud-resilience application.
- **Gothic_Half**: The Hero half presenting the dungeon-game application.
- **Hairline**: The 1px SVG line between the two halves, drawn as an AST (nodes joined by edges).
- **Hover_Expand**: Enlargement of the hovered or focused half and reduction of the other half.
- **Try_Input**: The CLI-style text input where a visitor enters a repository to try the engine on.
- **Repo_Parser**: The existing site module that parses the Try_Input value and builds URLs.
- **Anatomy_Diagram**: The diagram showing the engine in the middle and the two applications as consumers.
- **Scan_Snippet**: The static code block showing the output of a scan command.
- **Ledger**: The "Built with Kiro" section listing counted facts about the repository.
- **Footer**: The closing section of the Landing_Page.
- **Preview_Images**: The files `site/public/previews/*.webp`, provided by the user.
- **OG_Image**: The committed file `site/public/og.png`, 1200x630 pixels.
- **OG_Script**: The one-off development script that generates the OG_Image using `sharp`.
- **Steering_File**: `.kiro/steering/site-design-system.md`.
- **Design_Tokens**: The named colors, type scale, spacing and motion values defined for the site.
- **Reduced_Motion**: The user preference expressed by the CSS media query `prefers-reduced-motion: reduce`.
- **Quality_Gates**: The commands `pnpm run lint:length`, `pnpm run lint:boundaries`, `pnpm run typecheck`, `pnpm run test` and `pnpm run build:site`.
- **Slop_Pattern**: A generic template look listed in the Steering_File anti-slop rules.

## Requirements

### Requirement 1: Steering file

**User Story:** As a maintainer, I want a steering file for the site design system, so that future edits to the site stay consistent.

#### Acceptance Criteria

1. THE Steering_File SHALL exist at `.kiro/steering/site-design-system.md`.
2. THE Steering_File SHALL declare front matter with `inclusion: fileMatch` and `fileMatchPattern: site/**`.
3. THE Steering_File SHALL define the Design_Tokens for color, type scale, spacing and motion duration.
4. THE Steering_File SHALL list the anti-slop rules defined in Requirement 11.
5. THE Steering_File SHALL state the 150-line file limit and the list of Quality_Gates.
6. THE Steering_File SHALL state that all copy and counts on the Landing_Page are verified against the repository.

### Requirement 2: Split hero

**User Story:** As a visitor, I want a split hero showing both applications, so that I understand at once that one engine serves two very different worlds.

#### Acceptance Criteria

1. THE Hero SHALL render the Serious_Half and the Gothic_Half side by side at viewport widths of 900px and above.
2. WHEN the viewport width is below 900px, THE Hero SHALL stack the Serious_Half above the Gothic_Half.
3. THE Hero SHALL render the Hairline between the two halves as inline SVG with nodes and edges forming a tree.
4. WHEN a pointer hovers over a half, THE Hero SHALL apply Hover_Expand to that half.
5. WHEN keyboard focus enters a half, THE Hero SHALL apply Hover_Expand to that half.
6. WHEN the pointer leaves a half and no half has keyboard focus, THE Hero SHALL restore both halves to equal size.
7. THE Hero SHALL display one Preview_Image in each half.
8. THE Hero SHALL provide in each half a link to the corresponding application.
9. THE Hero SHALL give each Preview_Image a non-empty `alt` text describing its content and explicit `width` and `height` attributes.

### Requirement 3: Try-on-your-code input

**User Story:** As a visitor, I want to type my own repository into a command-line style input, so that I can try the engine on my code.

#### Acceptance Criteria

1. THE Landing_Page SHALL render the Try_Input as a labeled text field styled as a command line.
2. WHEN a visitor submits a valid repository value, THE Repo_Parser SHALL produce the application URLs carrying the parsed repository.
3. WHEN a visitor submits a value the Repo_Parser cannot parse, THE Landing_Page SHALL show an inline error message adjacent to the Try_Input and SHALL keep the entered value.
4. THE Landing_Page SHALL expose the error message to assistive technology through `aria-live="polite"`.
5. THE Landing_Page SHALL retain the existing Repo_Parser behavior and its existing fast-check property tests, and those tests SHALL pass without weakened assertions.
6. WHERE the Landing_Page offers choices of target application, THE Landing_Page SHALL provide one submit action for the Serious_Half application and one for the Gothic_Half application.

### Requirement 4: Anatomy diagram

**User Story:** As a visitor, I want to see how the engine and the two applications relate, so that I understand the architecture.

#### Acceptance Criteria

1. THE Anatomy_Diagram SHALL show the engine as a central element and the two applications as separate consumers connected to it.
2. THE Anatomy_Diagram SHALL be inline SVG with a `<title>` element and a `<desc>` element.
3. THE Anatomy_Diagram SHALL use only labels that name modules or files existing in the repository.
4. IF a label names a module or file that does not exist in the repository, THEN THE Quality_Gates SHALL be considered unmet until the label is corrected.

### Requirement 5: Scan snippet

**User Story:** As a visitor, I want to see what a scan produces, so that I can judge the tool before I run it.

#### Acceptance Criteria

1. THE Scan_Snippet SHALL be a static code block rendered in the Landing_Page without runtime execution.
2. WHERE the scan command is runnable in the repository, THE Scan_Snippet SHALL contain the captured output of that command, with no edited lines other than truncation marked by an ellipsis line.
3. WHERE the scan command is not runnable in the repository, THE Scan_Snippet SHALL be labeled as illustrative output.
4. THE Scan_Snippet SHALL display the command that produced the output on its first line.
5. THE Scan_Snippet SHALL be reachable by keyboard when its content overflows horizontally.

### Requirement 6: Built with Kiro ledger

**User Story:** As a visitor, I want to see how Kiro was used to build the project, so that I can trust the claims.

#### Acceptance Criteria

1. THE Ledger SHALL list counts of specs, steering files, agent hooks and tests.
2. THE Ledger SHALL derive each count from the repository state at implementation time using a documented command.
3. THE Ledger SHALL show the command used for each count in a visually secondary style or in the source comments.
4. IF a count cannot be verified from the repository, THEN THE Ledger SHALL omit that count.
5. THE Ledger SHALL contain no rounded, estimated or superlative figures.

### Requirement 7: Footer

**User Story:** As a visitor, I want a footer with the essentials, so that I can find the source and license.

#### Acceptance Criteria

1. THE Footer SHALL link to the source repository.
2. THE Footer SHALL state the license named in the repository `LICENSE` file.
3. THE Footer SHALL link to each of the two applications.
4. THE Footer SHALL be a `<footer>` landmark element.

### Requirement 8: Motion

**User Story:** As a visitor sensitive to motion, I want animation to respect my settings, so that the page remains comfortable.

#### Acceptance Criteria

1. THE Landing_Page SHALL animate only the CSS properties `transform` and `opacity`, and the Hover_Expand size change SHALL be implemented with `flex-grow` or `grid-template-columns` transitions of at most 400ms.
2. WHILE Reduced_Motion is active, THE Landing_Page SHALL disable all transitions and animations, and Hover_Expand SHALL apply its size change without transition.
3. WHEN the Landing_Page loads, THE Landing_Page SHALL render all content visible without depending on an animation completing.
4. THE Landing_Page SHALL contain no auto-playing animation lasting longer than 5 seconds without a mechanism to pause it.

### Requirement 9: Accessibility and quality

**User Story:** As a visitor using assistive technology, I want the page accessible and fast, so that I can use it on any device.

#### Acceptance Criteria

1. THE Landing_Page SHALL use landmark elements `<header>`, `<main>` and `<footer>`, and exactly one `<h1>`.
2. THE Landing_Page SHALL keep heading levels in order without skipped levels.
3. THE Landing_Page SHALL provide a text contrast ratio of at least 4.5:1 for body text and 3:1 for large text and UI component boundaries, in both halves of the Hero.
4. THE Landing_Page SHALL show a visible focus indicator on every interactive element.
5. THE Landing_Page SHALL allow every interactive element to be operated by keyboard alone.
6. THE Landing_Page SHALL set the `lang` attribute on the `<html>` element and define a viewport meta tag.
7. THE Landing_Page SHALL render without horizontal scrolling at a viewport width of 320px.
8. THE Landing_Page SHALL load Preview_Images below the Hero fold with `loading="lazy"` and the Hero images with `fetchpriority="high"` where the image is visible on first paint.
9. THE Landing_Page SHALL use `<meta name="description">` and a `<title>` of at most 60 characters.

### Requirement 10: Social preview image

**User Story:** As someone sharing the link, I want a correct preview card, so that the page looks right on social platforms.

#### Acceptance Criteria

1. THE OG_Script SHALL generate the OG_Image at 1200x630 pixels from the Preview_Images, composited side by side.
2. THE OG_Script SHALL use `sharp` declared as a devDependency of `site/package.json`.
3. THE OG_Script SHALL run only when invoked manually and SHALL NOT run during the site build.
4. THE Landing_Page repository SHALL contain the OG_Image as a committed file at `site/public/og.png`.
5. THE `site/index.html` file SHALL define `og:title`, `og:description`, `og:type`, `og:image`, `og:image:width`, `og:image:height`, `twitter:card` with value `summary_large_image`, and `twitter:image` meta tags.
6. THE `og:image` and `twitter:image` values SHALL point to `og.png`.
7. IF a Preview_Image is missing when the OG_Script runs, THEN THE OG_Script SHALL exit with a non-zero code and print the missing file path.

### Requirement 11: Anti-slop rules

**User Story:** As a maintainer, I want explicit anti-slop rules, so that the page has a distinct identity instead of a generic template look.

#### Acceptance Criteria

1. THE Landing_Page SHALL use no purple-to-blue gradient backgrounds, no emoji used as icons, and no glassmorphism blur cards.
2. THE Landing_Page SHALL use no three-column icon-and-title feature grids.
3. THE Landing_Page SHALL contain no placeholder text such as "Lorem ipsum", and no unverified metrics or testimonials.
4. THE Landing_Page SHALL contain no copy using the words "revolutionary", "seamless", "cutting-edge" or "unleash".
5. THE Landing_Page SHALL limit the typefaces to those named in the Steering_File.
6. THE Landing_Page SHALL use the Design_Tokens for all colors, so that no raw color literal appears outside the token definition file.

### Requirement 12: Fonts

**User Story:** As a visitor, I want fonts that load reliably, so that text renders consistently without third-party requests.

#### Acceptance Criteria

1. THE Landing_Page SHALL load all web fonts from `@fontsource` packages declared as dependencies of `site/package.json`.
2. THE Landing_Page SHALL issue no request to Google Fonts or any other external font host.
3. THE Landing_Page SHALL import only the font weights and subsets that the Landing_Page uses.
4. THE Landing_Page SHALL use `font-display: swap` for every font face.

### Requirement 13: File size and quality gates

**User Story:** As a maintainer, I want small files and green checks, so that the codebase stays reviewable.

#### Acceptance Criteria

1. THE Landing_Page source files under `site/` that are written or changed by this feature SHALL each contain at most 150 lines.
2. WHEN `pnpm run lint:length` is executed, THE repository SHALL report zero violations.
3. WHEN `pnpm run lint:boundaries` is executed, THE repository SHALL report zero violations.
4. WHEN `pnpm run typecheck` is executed, THE repository SHALL complete with zero errors.
5. WHEN `pnpm run test` is executed, THE repository SHALL report zero failing tests.
6. WHEN `pnpm run build:site` is executed, THE repository SHALL complete with exit code 0.
7. THE Landing_Page source SHALL contain no use of the TypeScript type `any`.

### Requirement 14: Asset integrity

**User Story:** As a maintainer, I want real screenshots and no fabricated assets, so that the page shows the actual applications.

#### Acceptance Criteria

1. THE implementation tasks SHALL include a step that verifies each file in `site/public/previews/*.webp` referenced by the Landing_Page exists before implementation depends on it.
2. IF a referenced Preview_Image is missing, THEN THE implementation SHALL stop the dependent work, report the missing file path to the user and SHALL NOT create a substitute image.
3. THE Landing_Page SHALL reference only Preview_Images that exist in the repository.
4. THE implementation SHALL NOT modify files outside `site/` and `.kiro/steering/site-design-system.md`, apart from spec files under `.kiro/specs/landing-two-worlds/`.
