import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const dist = resolve(dirname(fileURLToPath(import.meta.url)), "../../dist");
const indexPath = resolve(dist, "index.html");
const built = existsSync(indexPath);

if (!built) {
  console.warn(`SKIPPED: ${indexPath} not found. Run "vite build" for this app first.`);
}

function preloads(html: string): string[] {
  const out: string[] = [];
  for (const m of html.matchAll(/<link\s+rel="modulepreload"[^>]*href="([^"]+)"/g)) {
    out.push(m[1] ?? "");
  }
  return out;
}

describe.skipIf(!built)("built dist/index.html modulepreload", () => {
  const html = built ? readFileSync(indexPath, "utf8") : "";
  const links = preloads(html);

  it("preloads the engine chunk", () => {
    expect(links.some((h) => /\/assets\/engine-glue-[\w-]+\.js$/.test(h))).toBe(true);
  });

  it("preloads a separate typescript chunk that holds the compiler", () => {
    const ts = links.find((h) => /\/assets\/typescript-[\w-]+\.js$/.test(h));
    expect(ts).toBeDefined();
    const tsSrc = readFileSync(resolve(dist, `.${ts ?? ""}`), "utf8");
    expect(tsSrc).toContain("Unterminated string literal");
    const glue = readdirSync(resolve(dist, "assets")).find((f) => f.startsWith("engine-glue-"));
    const glueSrc = readFileSync(resolve(dist, "assets", glue ?? ""), "utf8");
    expect(glueSrc).not.toContain("Unterminated string literal");
  });

  it("every preload target exists in dist", () => {
    for (const href of links) expect(existsSync(resolve(dist, `.${href}`))).toBe(true);
  });
});
