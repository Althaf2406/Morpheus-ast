import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
// Resolve the core from source so tests need no prior core build (a fresh clone works).
const coreEntry = fileURLToPath(new URL("../morpheus-ast-core/src/index.ts", import.meta.url));
export default defineConfig({
  resolve: { alias: { "morpheus-ast-core": coreEntry } },
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
  },
});
