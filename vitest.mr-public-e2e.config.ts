import path from "path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  test: {
    include: ["src/lib/repair-projects/material-request-public-layout.e2e.test.ts"],
    exclude: [],
    environment: "node",
    testTimeout: 60_000,
    hookTimeout: 240_000,
  },
});