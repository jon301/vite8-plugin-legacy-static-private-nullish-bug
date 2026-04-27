import legacy from "@vitejs/plugin-legacy";
import { defineConfig } from "vite";

// Minimal: only `@vitejs/plugin-legacy`. No React plugin needed —
// the bug reproduces with plain TypeScript.
export default defineConfig({
  plugins: [
    legacy({
      targets: "defaults, safari >= 15",
    }),
  ],
});
