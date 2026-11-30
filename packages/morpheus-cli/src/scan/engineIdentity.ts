import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
/** Reads name and version from the core's package.json (exported by the core, so no build is needed). */
export function readEngineIdentity(): { name: string; version: string } {
  try {
    const file = createRequire(import.meta.url).resolve("morpheus-ast-core/package.json");
    const parsed: unknown = JSON.parse(readFileSync(file, "utf8"));
    if (typeof parsed === "object" && parsed !== null) {
      const { name, version } = parsed as { name?: unknown; version?: unknown };
      if (name === "morpheus-ast-core" && typeof version === "string") return { name, version };
    }
  } catch {
    // fall through to the placeholder identity
  }
  return { name: "morpheus-ast-core", version: "unknown" };
}
