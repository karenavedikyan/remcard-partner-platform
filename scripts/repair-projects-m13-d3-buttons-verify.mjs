#!/usr/bin/env node
/**
 * П-М1.3 д3: размеры кнопок мастера на собранном приложении (.next, /api/remcard).
 */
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
const ARTIFACTS = "/opt/cursor/artifacts/repair-projects-m13-d3";

async function startMock() {
  const child = spawn("node", ["scripts/repair-projects-m13-mock-only.mjs"], {
    cwd: ROOT,
    env: { ...process.env, REPAIR_PROJECTS_MOCK_PORT: "3901" },
    stdio: "pipe",
  });
  for (let i = 0; i < 30; i++) {
    if (await isLoopbackPortOpen(3901)) return child;
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error("mock_timeout");
}

async function startNext(port, backend) {
  const child = spawn("npx", ["next", "start", "-H", "127.0.0.1", "-p", String(port)], {
    cwd: ROOT,
    env: {
      ...process.env,
      NODE_ENV: "production",
      REMCARD_API_BASE_URL: backend,
      NEXT_PUBLIC_APP_URL: `http://127.0.0.1:${port}`,
    },
    stdio: "pipe",
  });
  for (let i = 0; i < 120; i++) {
    if (await isLoopbackPortOpen(port)) return { child, port };
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("next_timeout");
}

async function measureBtn(page, testId) {
  const el = page.locator(`[data-testid="${testId}"]`);
  const box = await el.boundingBox();
  const info = await el.evaluate((node) => {
    const c = getComputedStyle(node);
    return {
      className: node.className,
      width: node.offsetWidth,
      height: node.offsetHeight,
      fontSize: c.fontSize,
      fontWeight: c.fontWeight,
      backgroundColor: c.backgroundColor,
      borderTopColor: c.borderTopColor,
    };
  });
  return { box, ...info };
}

async function reachStyleQuestion(page, origin) {
  await page.goto(`${origin}/projects/new`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector('[data-testid="rt-wizard"]', { timeout: 45_000 });
  await page.getByRole("button", { name: /Квартира/i }).first().click();
  await page.getByRole("button", { name: /Весь объект/i }).click();
  await page.getByRole("button", { name: /Краснодар/i }).click();
  await page.getByTestId("rt-wq-next").click();
  await page.getByRole("button", { name: "2", exact: true }).click();
  const area60 = page.getByRole("button", { name: "60", exact: true });
  if (await area60.isVisible({ timeout: 2000 }).catch(() => false)) {
    await area60.click();
    await page.getByTestId("rt-wq-next").click();
  }
  await page.getByRole("button", { name: /Без отделки/i }).click();
  await page.getByRole("button", { name: /Комфорт/i }).click();
  for (let i = 0; i < 10; i++) {
    if (await page.getByTestId("rt-wq-skip").isVisible().catch(() => false)) return;
    const next = page.getByTestId("rt-wq-next");
    if (!(await next.isVisible().catch(() => false))) break;
    await next.click();
    await page.waitForTimeout(400);
  }
  await page.waitForSelector('[data-testid="rt-wq-skip"]', { timeout: 20_000 });
}

async function reachWizardStep(page, origin, step) {
  await page.goto(`${origin}/projects/new`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector('[data-testid="rt-wizard"]', { timeout: 45_000 });
  await page.getByRole("button", { name: /Квартира/i }).first().click();
  await page.getByRole("button", { name: /Весь объект/i }).click();
  await page.getByRole("button", { name: /Краснодар/i }).click();
  await page.getByTestId("rt-wq-next").click();
  await page.getByRole("button", { name: "2", exact: true }).click();
  await page.getByRole("button", { name: /Без отделки/i }).click();
  await page.getByRole("button", { name: /Комфорт/i }).click();
  await page.getByTestId("rt-wq-skip-all").click();
  await page.waitForSelector('[data-testid="rt-wiz-plan"]', { timeout: 60_000 });
  if (step >= 3) {
    await page.getByTestId("rt-wiz-next").click();
    await page.waitForSelector('[data-testid="rt-wiz-est"]', { timeout: 30_000 });
  }
  if (step >= 4) {
    await page.getByTestId("rt-wiz-next").click();
    await page.waitForSelector('[data-testid="rt-finish-field"]', { timeout: 30_000 });
  }
}

async function main() {
  mkdirSync(ARTIFACTS, { recursive: true });
  const appPort = await findFreeLoopbackPort(3910);
  const backend = "http://127.0.0.1:3901";
  const origin = `http://127.0.0.1:${appPort}`;
  const mock = await startMock();
  const next = await startNext(appPort, backend);
  const report = { origin, measurements: {} };

  try {
    const browser = await chromium.launch();
    const ctx = await browser.newContext();
    await ctx.addCookies([
      { name: "remcard-token", value: "smoke", domain: "127.0.0.1", path: "/" },
    ]);

    for (const [vp, w, h] of [
      ["1386", 1386, 719],
      ["390", 390, 844],
    ]) {
      const page = await ctx.newPage();
      await page.setViewportSize({ width: w, height: h });
      await reachStyleQuestion(page, origin);
      await page.screenshot({
        path: path.join(ARTIFACTS, `wizard-q-style-optional-${vp}-light.png`),
        fullPage: true,
      });
      report.measurements[`q_optional_${vp}`] = {
        skipAll: await measureBtn(page, "rt-wq-skip-all").catch(() => null),
        skip: await measureBtn(page, "rt-wq-skip").catch(() => null),
        next: await measureBtn(page, "rt-wq-next").catch(() => null),
      };

      await reachWizardStep(page, origin, 2);
      await page.screenshot({
        path: path.join(ARTIFACTS, `wizard-step2-foot-${vp}-light.png`),
        fullPage: true,
      });
      const foot2 = page.locator(".rt-wizard-foot button");
      const n2 = await foot2.count();
      report.measurements[`wiz2_${vp}`] = [];
      for (let i = 0; i < n2; i++) {
        const b = foot2.nth(i);
        report.measurements[`wiz2_${vp}`].push(await b.evaluate((node) => ({
          text: node.textContent?.trim(),
          className: node.className,
          width: node.offsetWidth,
          height: node.offsetHeight,
        })));
      }

      await page.getByTestId("rt-wiz-next").click();
      await page.waitForSelector('[data-testid="rt-wiz-est"]', { timeout: 30_000 });
      await page.screenshot({
        path: path.join(ARTIFACTS, `wizard-step3-foot-${vp}-light.png`),
        fullPage: true,
      });
      const foot3 = page.locator(".rt-wizard-foot button");
      const n3 = await foot3.count();
      report.measurements[`wiz3_${vp}`] = [];
      for (let i = 0; i < n3; i++) {
        const b = foot3.nth(i);
        report.measurements[`wiz3_${vp}`].push(await b.evaluate((node) => ({
          text: node.textContent?.trim(),
          className: node.className,
          width: node.offsetWidth,
          height: node.offsetHeight,
        })));
      }

      await page.close();
    }
    await browser.close();
    writeFileSync(path.join(ARTIFACTS, "button-measures.json"), JSON.stringify(report, null, 2));
    writeFileSync(
      path.join(ARTIFACTS, "button-measures.md"),
      `# Кнопки мастера (кабинет)\n\n\`\`\`json\n${JSON.stringify(report.measurements, null, 2)}\n\`\`\`\n`,
    );
    console.log(JSON.stringify(report.measurements, null, 2));
  } finally {
    await stopOwnedServer(next);
    mock.kill("SIGTERM");
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});