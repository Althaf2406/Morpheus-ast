import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// --- Build chunking: keep three, react and the Engine glue in distinct chunks ---
function chunkFor(id: string): string | undefined {
  if (/[\\/]node_modules[\\/]three[\\/]/.test(id)) return "three";
  if (/[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/.test(id)) return "react-vendor";
  if (/[\\/]node_modules[\\/]typescript[\\/]/.test(id)) return "typescript";
  if (/[\\/]packages[\\/]morpheus-ast-core[\\/]src[\\/]/.test(id)) return "engine-glue";
  return undefined;
}

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: chunkFor,
      },
    },
  },
  test: {
    environment: "node",
    globals: true,
  },
});
