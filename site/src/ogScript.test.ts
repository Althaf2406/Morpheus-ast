// @vitest-environment node
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import sharp from "sharp";

const siteRoot = resolve(__dirname, "..");
const ogPath = join(siteRoot, "public", "og.png");
const scriptPath = join(siteRoot, "scripts", "generate-og-image.mjs");

describe("committed og.png (Requirements 10.1, 10.4)", () => {
  it("exists and is 1200x630", async () => {
    expect(existsSync(ogPath)).toBe(true);
    const meta = await sharp(ogPath).metadata();
    expect(meta.width).toBe(1200);
    expect(meta.height).toBe(630);
  });
});

describe("OG script with a missing preview (Requirement 10.7)", () => {
  let tmp: string;

  beforeEach(() => {
    tmp = mkdtempSync(join(tmpdir(), "og-script-"));
  });

  afterEach(() => {
    rmSync(tmp, { recursive: true, force: true });
  });

  it("exits non-zero, names the missing path, and writes no output", () => {
    const previews = join(tmp, "previews");
    const outDir = join(tmp, "out");
    const output = join(outDir, "og.png");
    spawnSync("mkdir", ["-p", previews, outDir]);

    const result = spawnSync("node", [scriptPath, previews, output], {
      cwd: siteRoot,
      encoding: "utf8",
    });

    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("Missing preview image");
    expect(result.stderr).toContain(join(previews, "infrashield-preview.webp"));
    expect(existsSync(output)).toBe(false);
    expect(readdirSync(outDir)).toEqual([]);
  });
});
