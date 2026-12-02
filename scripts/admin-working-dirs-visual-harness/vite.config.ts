import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  root: path.resolve(__dirname),
  plugins: [react()],
  resolve: {
    alias: [
      { find: "@/lib/prof-admin-moderation-api", replacement: path.resolve(__dirname, "mocks/moderation-api.ts") },
      { find: "@/lib/prof-admin-api", replacement: path.resolve(__dirname, "mocks/prof-admin-api.ts") },
      { find: "next/link", replacement: path.resolve(__dirname, "stubs/next-link.tsx") },
      { find: "next/navigation", replacement: path.resolve(__dirname, "stubs/next-navigation.tsx") },
      { find: "@", replacement: path.resolve(__dirname, "../../src") },
    ],
  },
  define: {
    "process.env.NEXT_PUBLIC_APP_URL": JSON.stringify("http://127.0.0.1:4312"),
    "process.env.REMCARD_API_BASE_URL": JSON.stringify("http://127.0.0.1:4312"),
  },
  server: {
    host: "127.0.0.1",
    port: 5231,
    strictPort: true,
  },
});
