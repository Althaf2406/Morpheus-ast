/**
 * Perf test: production bundle size, read from `dist/assets` after `vite build`.
 *
 * **Feature: necro-visual-world, Perf: app JS + CSS stays within 320 KB**
 * **Validates: Requirements 15.12**
 */
import { existsSync, readdirSync, statSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
// --- Budget: uncompressed bytes of all app chunks except the typescript, three, react-vendor and engine-glue chunks ---
const BUDGET_BYTES = 320 * 1024;
const VENDOR_CHUNK = /^(typescript|three|react-vendor|engine-glue)-/;
const assets = resolve(dirname(fileURLToPath(import.meta.url)), "../../../dist/assets");
const built = existsSync(assets);
if (!built) console.warn(`SKIPPED: ${assets} not found. Run "vite build" for this app first.`);
function appBytes(): number {
  return readdirSync(assets)
    .filter((name) => /\.(js|css)$/.test(name) && !VENDOR_CHUNK.test(name))
    .reduce((total, name) => total + statSync(resolve(assets, name)).size, 0);
}
describe.skipIf(!built)("built bundle size", () => {
  it("keeps app JS + CSS within 320 KB uncompressed", () => {
    expect(appBytes()).toBeLessThanOrEqual(BUDGET_BYTES);
  });
});
