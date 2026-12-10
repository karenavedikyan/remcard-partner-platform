#!/usr/bin/env node
/**
 * Шлюз пакета repair-projects (M8 lifecycle + общие проверки).
 * Запуск: node scripts/lib/repair-projects-gate.mjs
 */
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

function run(cmd, args, env = {}) {
  const result = spawnSync(cmd, args, {
    cwd: ROOT,
    stdio: "inherit",
    env: { ...process.env, ...env },
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

run("pnpm", ["exec", "tsc", "--noEmit"]);
run("pnpm", ["exec", "vitest", "run", "src/lib/repair-projects/lifecycle-contract.test.ts"]);
run("pnpm", ["exec", "vitest", "run", "src/lib/repair-projects/lifecycle-logic.test.ts"]);
run("pnpm", ["exec", "vitest", "run", "src/lib/repair-projects/lifecycle-api.test.ts"]);
run("pnpm", [
  "exec",
  "vitest",
  "run",
  "--config",
  "vitest.lifecycle-layout.config.ts",
]);
run("pnpm", ["build"], {
  NODE_ENV: "production",
  PLATFORM_INN: "1",
  PLATFORM_OGRN: "1",
  CI: "true",
});