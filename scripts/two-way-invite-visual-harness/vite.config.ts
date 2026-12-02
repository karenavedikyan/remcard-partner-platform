import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  root: path.resolve(__dirname),
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "../../src"),
      "next/navigation": path.resolve(__dirname, "next-navigation-stub.ts"),
      "@/lib/api-client": path.resolve(__dirname, "api-client-stub.ts"),
    },
  },
  define: {
    "process.env.NEXT_PUBLIC_APP_URL": JSON.stringify("http://127.0.0.1:4312"),
    "process.env.REMCARD_API_BASE_URL": JSON.stringify("http://127.0.0.1:4312"),
  },
  server: {
    host: "127.0.0.1",
    port: 5231,
  },
});
