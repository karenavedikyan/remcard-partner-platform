#!/usr/bin/env node
/**
 * П-М1.3 д4: аудит кнопок и .notice мастера на собранном приложении (.next).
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
const ARTIFACTS = "/opt/cursor/artifacts/repair-projects-m13-d4";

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

async function snapshotControls(page, label) {
  return page.evaluate((lbl) => {
    const rows = [];
    const sel = (el) => {
      const c = getComputedStyle(el);
      const icons = el.querySelectorAll("svg, i[data-lucide]").length;
      return {
        label: lbl,
        tag: el.tagName.toLowerCase(),
        className: el.className,
        text: (el.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 120),
        testId: el.getAttribute("data-testid"),
        width: el.offsetWidth,
        height: el.offsetHeight,
        backgroundColor: c.backgroundColor,
        paddingTop: c.paddingTop,
        borderRadius: c.borderTopLeftRadius,
        iconCount: icons,
      };
    };
    for (const el of document.querySelectorAll("button.btn, button.linkbtn, a.btn")) {
      rows.push(sel(el));
    }
    for (const el of document.querySelectorAll(".notice, p.notice.rt-note")) {
      const c = getComputedStyle(el);
      rows.push({
        label: lbl,
        tag: el.tagName.toLowerCase(),
        className: el.className,
        text: (el.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 160),
        testId: el.getAttribute("data-testid"),
        width: el.offsetWidth,
        height: el.offsetHeight,
        backgroundColor: c.backgroundColor,
        paddingTop: c.paddingTop,
        borderRadius: c.borderTopLeftRadius,
        iconCount: el.querySelectorAll("svg").length,
      });
    }
    return rows;
  }, label);
}

async function wizardBaseline(page, origin) {
  await page.goto(`${origin}/projects/new`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector('[data-testid="rt-wizard"]', { timeout: 45_000 });
}

async function reachPlanStep(page) {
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
  const appPort = await findFreeLoopbackPort(3910);
  const origin = `http://127.0.0.1:${appPort}`;
  const mock = await startMock();
  const next = await startNext(appPort, "http://127.0.0.1:3901");
  const all = [];

  try {
    const browser = await chromium.launch();
    const ctx = await browser.newContext();
    await ctx.addCookies([
      { name: "remcard-token", value: "smoke", domain: "127.0.0.1", path: "/" },
    ]);

    for (const [vp, w, h, theme] of [
      ["1386", 1386, 719, "light"],
      ["390", 390, 844, "light"],
      ["1386", 1386, 719, "dark"],
      ["390", 390, 844, "dark"],
    ]) {
      const page = await ctx.newPage();
      await page.setViewportSize({ width: w, height: h });
      await page.goto(`${origin}/projects`, { waitUntil: "domcontentloaded" });
      await page.evaluate((t) => {
        localStorage.setItem("remcard-theme", t);
        document.documentElement.setAttribute("data-theme", t);
      }, theme);

      await wizardBaseline(page, origin);
      all.push(...(await snapshotControls(page, `step1-q-${vp}-${theme}`)));
      await page.screenshot({
        path: path.join(ARTIFACTS, `wizard-step1-${vp}-${theme}.png`),
        fullPage: true,
      });

      await reachPlanStep(page);
      all.push(...(await snapshotControls(page, `step2-plan-${vp}-${theme}`)));
      await page.getByTestId("rt-plan-edit").first().click();
      await page.waitForSelector('[data-testid="rt-plan-editor"]', { timeout: 15_000 });
      all.push(...(await snapshotControls(page, `step2-editor-${vp}-${theme}`)));
      await page.screenshot({
        path: path.join(ARTIFACTS, `wizard-step2-editor-${vp}-${theme}.png`),
        fullPage: true,
      });
      await page.getByTestId("rt-plan-save").click();

      await page.getByTestId("rt-wiz-next").click();
      await page.waitForSelector('[data-testid="rt-wiz-est"]', { timeout: 30_000 });
      all.push(...(await snapshotControls(page, `step3-stages-${vp}-${theme}`)));
      await page.screenshot({
        path: path.join(ARTIFACTS, `wizard-step3-${vp}-${theme}.png`),
        fullPage: true,
      });

      await page.getByTestId("rt-wiz-next").click();
      await page.waitForSelector('[data-testid="rt-finish-field"]', { timeout: 30_000 });
      await page.getByRole("button", { name: "Новый заказчик" }).click();
      await page.getByRole("button", { name: "Несколько человек" }).click();
      all.push(...(await snapshotControls(page, `step4-customer-${vp}-${theme}`)));
      await page.screenshot({
        path: path.join(ARTIFACTS, `wizard-step4-${vp}-${theme}.png`),
        fullPage: true,
      });
      await page.close();
    }
    await browser.close();

    writeFileSync(path.join(ARTIFACTS, "wizard-controls.json"), JSON.stringify(all, null, 2));
    const md = [
      "| Сцена | testId | классы | размер | фон | иконки | текст |",
      "| --- | --- | --- | --- | --- | --- | --- |",
      ...all.map((r) =>
        `| ${r.label} | ${r.testId ?? ""} | \`${r.className}\` | ${r.width}×${r.height} | ${r.backgroundColor} | ${r.iconCount} | ${r.text.slice(0, 60)} |`,
      ),
    ].join("\n");
    writeFileSync(path.join(ARTIFACTS, "wizard-controls.md"), `${md}\n`);
    console.log("rows", all.length, "artifacts", ARTIFACTS);
  } finally {
    await stopOwnedServer(next);
    mock.kill("SIGTERM");
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});