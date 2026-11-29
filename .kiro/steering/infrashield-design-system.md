---
inclusion: fileMatch
fileMatchPattern: 'apps/infrashield-chaos/**'
---

# InfraShield: "Grid Control Room" Design System

This file governs every visual change in `apps/infrashield-chaos/`. It supersedes the look described in `chaos-engineering-sre.md` (the "Cyber City" metaphor, cyan/steel healthy color, amber affected color). The data-boundary, rendering, and code-style rules in that file still apply. Fault, patch, rollback, bugfix, and load logic and `packages/morpheus-ast-core/` are never changed for visual work. Every UI task in the `infrashield-visual-world` spec follows this file.

## Concept

InfraShield is the night-shift control room of a city's power-and-traffic grid. The UI is a physical mimic board and instrument panel: industrial, legible from across a room, calm until an alarm trips. References: electrical grid control centers, railway signal boxes, ISO 3864 safety signage, DIN 1451 lettering.

## Anti-slop rules

Reject any change that does one of these:

- NO neon-cyan cyberpunk look.
- NO purple gradients.
- NO Inter, Roboto, Arial, or system-ui fonts (anywhere, including fallbacks that render first).
- NO rounded soft-shadow cards (corners are square, borders are 1px, no drop-shadow elevation).
- NO glassmorphism blur panels (no `backdrop-filter`, no translucent frosted surfaces).
- NO generic dashboard card grid (instruments are placed by function on the rack, not as equal tiles).

## Tokens rule

- Every color, type size, spacing value, and the radius limit lives in one module: `apps/infrashield-chaos/src/design/tokens.ts`. CSS custom properties are generated from it.
- No hex color literal may appear under `src/` outside `tokens.ts`. A test enforces this. Three.js code reads colors from the tokens too.
- A value must not be defined in a second place.

## Palette (meaning only, never decoration)

| Token | Hex | Use |
|---|---|---|
| --night | #0b0d0c | Page and scene background |
| --board | #15181a | Panel steel |
| --rail | #2b3133 | Borders and rules |
| --label | #e9e4d4 | Warm off-white text |
| --muted | #9a9a8c | Secondary text |
| --sodium | #ffa83a | City lights, neutral activity |
| --safe | #2fbf71 | ISO safe green: healthy and patched |
| --caution | #ffd21f | ISO safety yellow: affected and cascade, focus ring |
| --danger | #e5242b | ISO safety red: faulted and HIGH severity |
| --info | #3b82c4 | ISO blue: informational and cycles |
| --phosphor | #9cff8a | Instrument readout digits only |

Contrast (WCAG AA, enforced by test): small text must reach 4.5:1 against --night, --board, and --rail where it is placed. --label, --muted (on --night and --board), --sodium, --safe, --caution, and --phosphor qualify. --danger and --info do not reach 4.5:1 on --board, so they are used only for fills, borders, lamps, needles, and rules, or for text of 22px or larger (3:1). Severity tags are written in --label on --board with a --danger or --caution border and an LED, never as small --danger text.

## Type (bundled via @fontsource, no CDN)

- "Barlow Condensed" 600 and 700, uppercase, for labels and headings.
- "IBM Plex Mono" for numbers, IDs, code, and readouts, with tabular figures.
- "IBM Plex Sans" for prose.
- Scale: 11, 12, 14, 16, 22, 32, 56 px.
- Fallbacks are `monospace`, `sans-serif`, and `serif` generics only.

## Panels

- Flat steel plates in --board, 1px --rail border, square corners (radius 0).
- Screw heads in the four corners (CSS-drawn).
- Engraved label strip at the top: yellow-on-black ID tag, for example `PNL-02 // FAULT CONSOLE`.
- A thin hazard-stripe trim appears only on the fault console.
- No blur. No glow halos except on instrument LEDs.

## Controls

- Fault type: 4-position rotary/segmented selector, arrow-key navigable.
- Inject Fault: guarded red switch. A hinged safety cover flips up on the first click or Enter, the second activation confirms, Esc closes the cover. Keyboard accessible.
- Apply Patch and Rollback: illuminated push buttons (green and yellow).
- Status LEDs: off, steady, or blinking.
- Targets are at least 44px. The focus ring is visible and uses --caution.

## Readouts

- BLAST RADIUS: large analog needle gauge (0 to 100, clamped) with a --phosphor 7-segment-style numeric readout beneath at 56px.
- Affected count and cascade: annunciator panel, a grid of labeled lamps lighting in cascade order. Red for the target, yellow for affected.
- Topology stats: small labeled counters.
- Security findings: printed alarm log in monospace lines: time, severity tag, function, file:line.

## Layout

- Left: Fault Console panel (PNL-02).
- Right: Instrument Rack holding gauge, annunciator, counters, alarm log, Patch card, and Bugfix actions.
- Load dialog, Inspector, tour, WebGL fallback, mobile bottom sheet, and chrome icon buttons use the same language.
- No interactive control may be covered at 1440x900 or 375x812 (a layout test checks this).

## Scene (Three.js, instancing kept)

- Night city: dark concrete buildings with sparse warm --sodium windows (emissive grid shader, deterministic per building), height = complexity, thin roof outline. Ground is dark asphalt with faint road markings. Roads glow faintly sodium, with small light pulses moving along call direction (instanced, capped).
- Fault: target lights cut out, red rotating beacon on the roof, one red ground-ring pulse. The cascade spreads building by building in the existing reveal order: lights flicker, then go --caution. Affected roads turn yellow. Annunciator lamps light in sync. One short red screen-edge strobe.
- Patch: green sweep over the target, buildings re-light --sodium one by one, beacon off. Rollback plays the inverse.
- Hover and select: CSS2D tag in signage style (function name, file:line, complexity). The selected building gets a --caution ground marker.
- Camera: slow idle drift after 10 s untouched. It stops on interaction and is off under reduced motion.
- Keep instancing, draw-call, and performance tests green.

## Reduced_Motion rule

All motion respects `prefers-reduced-motion: reduce` (Reduced_Motion) by jumping to the end state. Idle drift is off, and fault, patch, and rollback sequences show their end state immediately.
