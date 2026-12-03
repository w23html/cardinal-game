import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// Production build is served from GitHub Pages at /cardinal-game/.
// Dev and unit tests stay at the site root.
export default defineConfig(({ mode }) => ({
  base: mode === "production" ? "/cardinal-game/" : "/",
  plugins: [react()],
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
}));
