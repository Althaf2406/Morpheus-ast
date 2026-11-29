/**
 * Scan: no literal hex color under src/ outside tokens.ts.
 * **Validates: Requirements 2.1, 2.5**
 */
import { describe, expect, it } from "vitest";
import { PALETTE } from "../tokens.ts";
import { listSourceFiles, readSource } from "./srcFiles.ts";

const HEX = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![0-9a-zA-Z_-])/;

// Every restyle task has landed, so no surface is pending.
const KNOWN_EXCEPTIONS = new Set<string>();

describe("no hex literals outside tokens.ts", () => {
  const files = listSourceFiles().filter((f) => f !== "design/tokens.ts");

  it("scans a non-empty set of ts, tsx, and css files", () => {
    expect(files.some((f) => f.endsWith(".css"))).toBe(true);
    expect(files.some((f) => f.endsWith(".tsx"))).toBe(true);
  });

  it("finds no hex literal in any file outside the known-exceptions allowlist", () => {
    const offenders = files.filter((f) => !KNOWN_EXCEPTIONS.has(f) && HEX.test(readSource(f)));
    expect(offenders).toEqual([]);
  });

  it("tokens.ts is the only file that defines the palette hex values", () => {
    const hexes = Object.values(PALETTE);
    const definers = files.filter((f) => {
      const text = readSource(f).toLowerCase();
      return hexes.some((h) => text.includes(h));
    });
    expect(definers).toEqual([]);
  });

  it("allowlist entries refer to files that exist", () => {
    const all = new Set(files);
    expect([...KNOWN_EXCEPTIONS].filter((f) => !all.has(f))).toEqual([]);
  });
});
