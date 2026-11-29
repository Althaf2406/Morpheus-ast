import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    // Vitest blanks CSS modules by default; let raw CSS reads (static-analysis tests) through.
    css: { include: [/\.css\?raw/] },
  },
});
