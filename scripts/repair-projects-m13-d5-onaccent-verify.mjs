#!/usr/bin/env node
/** П-М1.3 д5: проверка --onaccent в светлой/тёмной теме на .next */
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import {
  findFreeLoopbackPort,
  isLoopbackPortOpen,
  stopOwnedServer,
} from "../artifacts/remcard-login-entry-prototype-01/login-entry-process-lifecycle.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ARTIFACTS = "/opt/cursor/artifacts/repair-projects-m13-d5";

async function startMock() {
  const child = spawn("node", ["scripts/repair-projects-m13-mock-only.mjs"], {
    cwd: ROOT,
    env: { ...process.env, REPAIR_PROJECTS_MOCK_PORT: "3901" },
    stdio: "pipe",
  });
  for (let i = 0; i < 40; i++) {
    if (await isLoopbackPortOpen(3901)) return child;
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error("mock_timeout");
}

async function startNext(port) {
  const child = spawn("npx", ["next", "start", "-H", "127.0.0.1", "-p", String(port)], {
    cwd: ROOT,
    env: {
      ...process.env,
      NODE_ENV: "production",
      REMCARD_API_BASE_URL: "http://127.0.0.1:3901",
      NEXT_PUBLIC_APP_URL: `http://127.0.0.1:${port}`,
    },
    stdio: "pipe",
  });
  for (let i = 0; i < 120; i++) {
    if (await isLoopbackPortOpen(port)) return child;
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("next_timeout");
}

async function colorOf(page, selector) {
  const el = await page.$(selector);
  if (!el) return null;
  return page.evaluate((node) => getComputedStyle(node).color, el);
}

async function flowToPlan(page) {
  await page.getByRole("button", { name: /Квартира/i }).first().click();
  await page.getByRole("button", { name: /Весь объект/i }).click();
  await page.getByRole("button", { name: /Краснодар/i }).click();
  await page.getByTestId("rt-wq-next").click();
  await page.getByRole("button", { name: "2", exact: true }).click();
  await page.getByRole("button", { name: /Без отделки/i }).click();
  await page.getByRole("button", { name: /Комфорт/i }).click();
  await page.getByTestId("rt-wq-skip-all").click();
  await page.waitForSelector('[data-testid="rt-wiz-plan"]', { timeout: 60_000 });
}

async function main() {
  mkdirSync(ARTIFACTS, { recursive: true });
  const port = await findFreeLoopbackPort(3920);
  const origin = `http://127.0.0.1:${port}`;
  const mock = await startMock();
  const next = await startNext(port);
  const out = {};

  try {
    const browser = await chromium.launch();
    const ctx = await browser.newContext();
    await ctx.addCookies([
      { name: "remcard-token", value: "smoke", domain: "127.0.0.1", path: "/" },
    ]);

    for (const [vp, w, h, theme] of [
      ["390", 390, 844, "dark"],
      ["1386", 1386, 719, "dark"],
      ["390", 390, 844, "light"],
      ["1386", 1386, 719, "light"],
    ]) {
      const page = await ctx.newPage();
      await page.setViewportSize({ width: w, height: h });
      await page.goto(`${origin}/projects`, { waitUntil: "domcontentloaded" });
      await page.evaluate((t) => {
        localStorage.setItem("remcard-theme", t);
        document.documentElement.setAttribute("data-theme", t);
      }, theme);

      const key = `${vp}-${theme}`;
      out[key] = {
        listPrimary: await colorOf(page, '[data-testid="rt-new"]'),
      };

      await page.goto(`${origin}/projects/new`, { waitUntil: "domcontentloaded" });
      await page.waitForSelector('[data-testid="rt-wizard"]', { timeout: 45_000 });
      await flowToPlan(page);
      out[key].wizardStepCurrent = await colorOf(page, ".rt-steps .is-current span");

      await page.getByTestId("rt-plan-edit").first().click();
      await page.waitForSelector('[data-testid="rt-plan-save"]', { timeout: 15_000 });
      out[key].wizardPlanSave = await colorOf(page, '[data-testid="rt-plan-save"]');

      await page.getByTestId("rt-wiz-next").click();
      await page.waitForSelector('[data-testid="rt-wiz-picked"]', { timeout: 60_000 });
      out[key].wizardStep3Next = await colorOf(page, '[data-testid="rt-wiz-next"]');
      out[key].wizardStepCurrent3 = await colorOf(page, ".rt-steps .is-current span");
      const workIn = page.locator(".rt-work input").first();
      if (await workIn.count()) {
        await workIn.check();
        out[key].workChecked = await colorOf(page, ".rt-work.is-on span");
      }

      await page.goto(`${origin}/projects/cmxdibkpf0001215rfxcu1sfv`, {
        waitUntil: "domcontentloaded",
      });
      await page.waitForSelector(".rt-line-dot", { timeout: 45_000 }).catch(() => {});
      out[key].lineDot = await colorOf(
        page,
        ".rt-line .is-active .rt-line-dot, .rt-line .is-review .rt-line-dot",
      );

      await page.close();
    }
    await browser.close();
    writeFileSync(path.join(ARTIFACTS, "onaccent-colors.json"), JSON.stringify(out, null, 2));
    console.log(JSON.stringify(out, null, 2));
  } finally {
    await stopOwnedServer(next);
    mock.kill("SIGTERM");
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});