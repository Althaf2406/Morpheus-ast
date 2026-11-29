/**
 * Exact token tables and single-source checks.
 * **Validates: Requirements 2.1, 2.2, 2.3, 2.5**
 */
import { describe, expect, it } from "vitest";
import { CSS_VARS, LARGE_TEXT_PX, MAX_RADIUS_PX, PALETTE, PANEL_RADIUS_PX, TYPE_SCALE } from "../tokens.ts";
import { listSourceFiles, readSource } from "./srcFiles.ts";

describe("design tokens tables", () => {
  it("has the exact eleven-color palette", () => {
    expect(PALETTE).toEqual({
      night: "#0b0d0c",
      board: "#15181a",
      rail: "#2b3133",
      label: "#e9e4d4",
      muted: "#9a9a8c",
      sodium: "#ffa83a",
      safe: "#2fbf71",
      caution: "#ffd21f",
      danger: "#e5242b",
      info: "#3b82c4",
      phosphor: "#9cff8a",
    });
  });

  it("has the exact type scale", () => {
    expect([...TYPE_SCALE]).toEqual([11, 12, 14, 16, 22, 32, 56]);
  });

  it("has the exact radius limits and large-text size", () => {
    expect(PANEL_RADIUS_PX).toBe(0);
    expect(MAX_RADIUS_PX).toBe(2);
    expect(LARGE_TEXT_PX).toBe(22);
    expect(TYPE_SCALE).toContain(LARGE_TEXT_PX);
  });

  it("generates one --is-* CSS variable per palette entry", () => {
    expect(Object.keys(CSS_VARS)).toHaveLength(11);
    expect(CSS_VARS["--is-caution"]).toBe("#ffd21f");
  });
});

describe("single source", () => {
  const others = listSourceFiles().filter((f) => f !== "design/tokens.ts");

  it("no other source defines PALETTE, TYPE_SCALE, CSS_VARS, or the radius constants", () => {
    const pattern = /\b(?:const|let|var)\s+(PALETTE|TYPE_SCALE|CSS_VARS|PANEL_RADIUS_PX|MAX_RADIUS_PX|LARGE_TEXT_PX)\b/;
    expect(others.filter((f) => pattern.test(readSource(f)))).toEqual([]);
  });

  it("no source redeclares an --is-<palette> custom property with a value", () => {
    const names = Object.keys(PALETTE).join("|");
    const pattern = new RegExp(`--is-(?:${names})\\s*:\\s*[^;}\\s]`);
    expect(others.filter((f) => pattern.test(readSource(f)))).toEqual([]);
  });

  it("no source defines the type scale as a literal array", () => {
    expect(others.filter((f) => /\[\s*11\s*,\s*12\s*,\s*14\s*,\s*16\s*,\s*22/.test(readSource(f)))).toEqual([]);
  });
});
