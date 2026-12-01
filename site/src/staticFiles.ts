import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
/** File discovery and CSS helpers shared by the static-analysis property tests. */
export const siteRoot = resolve(__dirname, "..");
const SKIP = new Set(["node_modules", "dist", "public"]);
function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    if (SKIP.has(name)) return [];
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}
export const read = (path: string): string => readFileSync(path, "utf8");
export const rel = (path: string): string => relative(siteRoot, path).split("\\").join("/");
export const isTestFile = (path: string): boolean => /\.test\.tsx?$/.test(path) || path.includes("__tests__");
export const srcFiles: readonly string[] = walk(join(siteRoot, "src"));
export const cssFiles: readonly string[] = srcFiles.filter((p) => p.endsWith(".css"));
export const sourceFiles: readonly string[] = srcFiles.filter((p) => /\.tsx?$/.test(p) && !isTestFile(p));
export const stripComments = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, "");
/** Custom properties declared in the first :root block of site.css. */
export function rootTokens(css: string): Map<string, string> {
  const block = /:root\s*\{([^}]*)\}/.exec(stripComments(css));
  const tokens = new Map<string, string>();
  for (const m of (block?.[1] ?? "").matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) tokens.set(m[1] ?? "", (m[2] ?? "").trim());
  return tokens;
}
/** CSS with comments and the site.css :root block removed (the token file's only definitions). */
export function withoutTokenBlock(path: string): string {
  const css = stripComments(read(path));
  return path.endsWith("/src/site.css") ? css.replace(/:root\s*\{[^}]*\}/, "") : css;
}
/** Values of every declaration of `props` (exact property names) found in `css`. */
export function declarations(css: string, props: readonly string[]): string[] {
  const out: string[] = [];
  for (const m of css.matchAll(/(?<![\w-])([a-z-]+)\s*:\s*([^;{}]+)/g)) {
    if (props.includes(m[1] ?? "")) out.push((m[2] ?? "").trim());
  }
  return out;
}
