/**
 * Unit tests: exact token tables, single-source scans, WCAG AA contrast, Panel/button CSS.
 *
 * **Validates: Requirements 2.1, 2.2, 2.3, 2.4, 3.1, 3.5, 4.1, 4.6, 14.1, 14.2, 14.3**
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it, expect } from "vitest";
import { CSS_VARS, MAX_RADIUS_PX, PALETTE, ROOM_TINTS, SPACING_SCALE, TYPE_SCALE } from "../tokens.ts";

const here = dirname(fileURLToPath(import.meta.url));
const designDir = join(here, "..");
const srcDir = join(designDir, "..");
const read = (file: string): string => readFileSync(file, "utf8");

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return name === "__tests__" ? [] : walk(full);
    return /\.(ts|tsx|css)$/.test(name) ? [full] : [];
  });
const sourceFiles = walk(srcDir);
const rel = (f: string): string => relative(srcDir, f).split("\\").join("/");

const HEX = /#[0-9a-fA-F]{3,8}\b/;

// --- WCAG relative luminance and contrast ---
const channel = (v: number): number => {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
const luminance = (hex: string): number => {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
};
const contrast = (a: string, b: string): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe("exact token tables", () => {
  it("defines the eleven palette colors", () => {
    expect(PALETTE).toEqual({
      void: "#07050a", crypt: "#120c10", iron: "#2a2226", ironEdge: "#5a4a3f",
      bone: "#e8dcc4", parchment: "#d9c7a1", ember: "#ff6a2b", emberGlow: "#ffb347",
      blood: "#b3202c", ectoplasm: "#7dffb2", spectral: "#9b7bff",
    });
  });
  it("defines the type scale, spacing scale, and radius", () => {
    expect([...TYPE_SCALE]).toEqual([12, 14, 15, 18, 24, 32]);
    expect([...SPACING_SCALE]).toEqual([4, 8, 12, 16, 24, 32]);
    expect(MAX_RADIUS_PX).toBe(2);
  });
});

describe("single source of tokens", () => {
  it("tokens.ts exists and is the only module defining PALETTE", () => {
    expect(existsSync(join(designDir, "tokens.ts"))).toBe(true);
    const definers = sourceFiles.filter((f) => /\bconst\s+PALETTE\b/.test(read(f)));
    expect(definers.map(rel)).toEqual(["design/tokens.ts"]);
  });
  it("the retired hud/palette.ts is gone", () => {
    expect(existsSync(join(srcDir, "hud", "palette.ts"))).toBe(false);
  });
  it("no --iw-* color, size, or spacing variable is declared outside tokens.ts", () => {
    const decl = /--iw-(?:size|space|radius|ember|bone|void|crypt|iron|parchment|blood|ectoplasm|spectral)[\w-]*\s*:/;
    const offenders = sourceFiles.filter((f) => rel(f) !== "design/tokens.ts" && decl.test(read(f)));
    expect(offenders.map(rel)).toEqual([]);
  });
  it("no literal hex color outside tokens.ts", () => {
    const offenders = sourceFiles
      .filter((f) => rel(f) !== "design/tokens.ts")
      .filter((f) => HEX.test(read(f)));
    expect(offenders.map(rel)).toEqual([]);
  });
  it("the design CSS files contain no hex colors", () => {
    for (const name of ["typography.css", "panel.css", "button.css"]) {
      expect(HEX.test(read(join(designDir, name)))).toBe(false);
    }
  });
});

describe("WCAG AA text contrast (4.5:1)", () => {
  const texts = [PALETTE.bone, PALETTE.parchment];
  const backgrounds = [PALETTE.void, PALETTE.crypt, PALETTE.iron];
  for (const fg of texts) {
    for (const bg of backgrounds) {
      it(`${fg} on ${bg}`, () => {
        expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
      });
    }
  }
});

describe("tally chips and room tints", () => {
  const mix = (tint: string, pct: number, base: string): string => {
    const n = (hex: string, shift: number): number => (parseInt(hex.slice(1), 16) >> shift) & 255;
    const channel = (shift: number): number =>
      Math.round(n(tint, shift) * pct + n(base, shift) * (1 - pct));
    return `#${((channel(16) << 16) | (channel(8) << 8) | channel(0)).toString(16).padStart(6, "0")}`;
  };
  it("exposes every room tint as a --iw-tint-* variable", () => {
    for (const [name, hex] of Object.entries(ROOM_TINTS)) expect(CSS_VARS[`--iw-tint-${name}`]).toBe(hex);
  });
  for (const [name, tint] of Object.entries(ROOM_TINTS)) {
    it(`bone text on the ${name} chip (28% tint over crypt) meets AA`, () => {
      expect(contrast(PALETTE.bone, mix(tint, 0.28, PALETTE.crypt))).toBeGreaterThanOrEqual(4.5);
    });
  }
  it("the plaque chip CSS uses that 28% mix", () => {
    const css = read(join(srcDir, "hud", "titlePlaque.css"));
    expect(css).toContain("color-mix(in srgb, var(--iw-chip-tint) 28%, var(--iw-crypt))");
  });
  it("purified text (ectoplasm) meets AA on crypt", () => {
    expect(contrast(PALETTE.ectoplasm, PALETTE.crypt)).toBeGreaterThanOrEqual(4.5);
  });
});
describe("Panel and button CSS", () => {
  const panel = read(join(designDir, "panel.css"));
  const button = read(join(designDir, "button.css"));
  const typography = read(join(designDir, "typography.css"));
  it("panel defines iw-panel, active glow, 1px iron-edge border, token radius", () => {
    expect(panel).toContain(".iw-panel {");
    expect(panel).toContain(".iw-panel--active");
    expect(panel).toContain("border: 1px solid var(--iw-iron-edge)");
    expect(panel).toContain("border-radius: var(--iw-radius-max)");
  });
  it("buttons define primary, secondary, chip, focus ring, and 44px target", () => {
    for (const cls of [".iw-btn-primary", ".iw-btn-secondary", ".iw-chip"]) {
      expect(button).toContain(cls);
    }
    expect(button).toContain(":focus-visible");
    expect(button).toContain("var(--iw-ember-glow)");
    expect(button).toContain("min-width: 44px");
    expect(button).toContain("min-height: 44px");
  });
  it("pulse is disabled under prefers-reduced-motion", () => {
    expect(button).toMatch(/@media \(prefers-reduced-motion: reduce\)[\s\S]*animation: none/);
  });
  it("typography sets Cinzel title tracking and 15px/1.5 body", () => {
    expect(typography).toContain("letter-spacing: 0.08em");
    expect(typography).toContain("font-size: var(--iw-size-15)");
    expect(typography).toContain("line-height: 1.5");
  });
});
