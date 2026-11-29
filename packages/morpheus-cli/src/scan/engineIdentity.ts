import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

/** Reads name and version from the core's own package.json, found by walking up from its entry. */
export function readEngineIdentity(): { name: string; version: string } {
  const entry = createRequire(import.meta.url).resolve("morpheus-ast-core");
  let dir = dirname(entry);
  for (;;) {
    try {
      const parsed: unknown = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
      if (typeof parsed === "object" && parsed !== null) {
        const { name, version } = parsed as { name?: unknown; version?: unknown };
        if (name === "morpheus-ast-core" && typeof version === "string") {
          return { name, version };
        }
      }
    } catch {
      // no package.json at this level; keep walking up
    }
    const parent = dirname(dir);
    if (parent === dir) return { name: "morpheus-ast-core", version: "unknown" };
    dir = parent;
  }
}
