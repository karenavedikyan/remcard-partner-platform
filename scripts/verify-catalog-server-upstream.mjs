#!/usr/bin/env node
/**
 * Smoke: SSR catalog loader hits REMCARD_API_BASE_URL (not /api/remcard).
 * Usage:
 *   node scripts/verify-catalog-server-upstream.mjs
 *   PARTNER_1C_CATALOG_ENABLED=1 npm run build && npm run start &
 *   curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:3000/catalog
 * Vitest coverage: npx vitest run src/lib/partner-1c-catalog/api.server.test.ts
 */
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const vitest = path.join(root, "node_modules", ".bin", "vitest");

const child = spawn(
  vitest,
  ["run", "src/lib/partner-1c-catalog/api.server.test.ts", "src/lib/partner-1c-catalog/snapshot-load.upstream-error.test.ts"],
  { cwd: root, stdio: "inherit", env: { ...process.env } },
);

child.on("exit", (code) => process.exit(code ?? 1));