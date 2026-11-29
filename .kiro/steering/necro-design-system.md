---
inclusion: fileMatch
fileMatchPattern: apps/necro-compiler-game/**
---

# Necro Compiler: Iron & Ember Grimoire Design System

This file governs every visual change in `apps/necro-compiler-game/`. It complements `necro-dungeon-lore.md` and the `necro-visual-world` spec. Gameplay logic (`spells/`, `adapter/`) and `packages/morpheus-ast-core/` are never changed for visual work.

## Mood

Forged iron, dying embers, and parchment and bone text on near-black crypt surfaces. Serious, gothic, and readable. Decoration never reduces legibility.

## Design_Tokens rule

- All colors, type sizes, spacing values, and the radius limit live in one module: `src/design/tokens.ts`.
- Components consume Design_Tokens (TypeScript constants or the `--iw-*` CSS custom properties generated from them) and contain no literal hex colors.
- No literal hex color may appear under `src/` outside `tokens.ts`. CSS reads `var(--iw-*)` only.
- A color, type size, or spacing value must not be defined in a second place.

## Palette

| Name | Hex | Use |
|---|---|---|
| void | #07050a | Deepest background, vignette edge |
| crypt | #120c10 | Panel and page surfaces |
| iron | #2a2226 | Secondary buttons, raised surfaces |
| iron-edge | #5a4a3f | 1px borders |
| bone | #e8dcc4 | Primary text |
| parchment | #d9c7a1 | Secondary text, `var` findings |
| ember | #ff6a2b | Primary actions, accents |
| ember-glow | #ffb347 | Focus ring, active glow, highlights |
| blood | #b3202c | Uncaught findings, danger |
| ectoplasm | #7dffb2 | Purified and success states |
| spectral | #9b7bff | Loose-eq findings, magic effects |

## Severity and finding colors

| Finding | Color |
|---|---|
| uncaught | blood |
| unused-var | sickly green |
| loose-eq | spectral violet |
| empty-catch | cold blue |
| var | parchment |
| clean room | dark stone |

The Room_Tint_Map is the single mapping from Dominant_Finding to tint color and wall height. Ties resolve in the order uncaught, unused-var, loose-eq, empty-catch, var.

## Typography

- Type scale (px): 12, 14, 15, 18, 24, 32. No other font sizes.
- Titles: uppercase Cinzel, letter-spacing 0.08em.
- Body: "Iowan Old Style", Georgia, serif at 15px with line-height 1.5.
- Code and keyboard text: `ui-monospace`.
- Text contrast: bone and parchment on void, crypt, and iron must meet WCAG AA 4.5:1.

## Spacing and shape

- Spacing scale (px): 4, 8, 12, 16, 24, 32. No other gaps or paddings.
- Maximum border radius: 2px.

## Panels (`iw-panel`)

- 1px border in iron-edge.
- Inner highlight (inset top edge in bone at low opacity).
- Noise texture and rivets generated with CSS gradients only. No image files.
- Radius 2px or less.
- `iw-panel--active` adds an ember inner glow.

## Buttons

- Primary (`iw-btn-primary`): ember gradient background with an idle pulse while enabled.
- Secondary (`iw-btn-secondary`): iron background.
- Keyboard hints (`iw-chip`): engraved chips in monospace.
- Focus: `:focus-visible` shows an ember-glow ring.
- Hit target: at least 44px by 44px.
- No pulse under Reduced_Motion.

## HUD layout

- Title_Plaque: top-left. Cinzel game title and Tally_Counters (per category and purified count).
- Grimoire: top-right. Session casts only. Undone entries stay listed with strikethrough. Empty-state message when there are no casts. Cleared on file load.
- Altar: bottom-center. Monster_Card, Cast (primary) and Undo (secondary) with key chips. Cast is disabled when nothing is selected or no spell applies. On mobile the Altar content renders inside the existing Bottom_Sheet.
- Vignette overlay: covers the HUD and passes pointer events through (`pointer-events: none`).
- Victory_Plaque: an `iw-panel` reading "CRYPT IS CLEANSED". Shown when every Castable_Monster is purified. Hidden after an undo that restores one, and on new file load.

## Scene readability

- Monsters render at 1.6x their prior scale, with a shadow disc beneath and a vertical bob.
- Name_Labels (CSS2DRenderer) show only for monsters that are hovered, selected, or Boss.
- Summoning_Circle sits under the selected monster. All other monsters are dimmed while a selection exists. Clearing the selection removes the circle and restores brightness.
- Room tint and wall height follow the Dominant_Finding of each room. Boss torches stay.
- Cast_VFX lasts about 1.4s: 150ms anticipation (ember flare, 1.15 swell), a 300ms ember beam (0.25 wide, additive glow) from above the Altar side, a burst of 72 additive ember particles, a 700ms upward dissolve into ectoplasm particles with a rising light column, a soft floor flash and a 2px screen shake (off under Reduced_Motion), room tint fade and tally flash. Undo plays it in reverse: ectoplasm falls back and the monster reforms with a dark-violet flash. All VFX meshes are pooled per layer and add no lights. Hovering a monster shows only its Name_Label; details live in the Altar card (no tooltip). The effect is a pure function of elapsed time, direction, and Reduced_Motion, and it never changes game state.
- Ambient_Layer: drifting fog and floating embers in the scene.

## Reduced_Motion

Under `prefers-reduced-motion: reduce`, every animation introduced by this design system is disabled: button pulse, monster bob, Cast_VFX (shows the final state at once), and ambient drift (static fog and embers).

## Constraints for every UI change

- Follow this file for CSS, HUD components, scene components, and wiring.
- Each file stays at or under 150 lines.
- No `any`. TypeScript `strict: true`.
- Dispose Three.js resources on unmount.
- Import from `./adapter` only. Never import from `morpheus-ast-core` or `apps/infrashield-chaos`.
