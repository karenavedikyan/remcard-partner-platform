#!/usr/bin/env node
/**
 * П-М1.3 д4: замеры кнопок/заметок мастера — прототип (стр. 172) и кабинет (.next).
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
const PROTO_ROOT = process.env.REPAIR_PROJECTS_PROTO_DIR || "/tmp/proto-ref-20261207";
const ARTIFACTS = "/opt/cursor/artifacts/repair-projects-m13-d4";

async function startStatic(root, port) {
  const child = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], {
    cwd: root,
    stdio: "pipe",
  });
  for (let i = 0; i < 30; i++) {
    if (await isLoopbackPortOpen(port)) return child;
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`static_timeout:${port}`);
}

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

function rowKey(r) {
  return `${r.testId || ""}|${r.text.slice(0, 48)}|${r.className}`;
}

async function collect(page) {
  return page.evaluate(() => {
    const out = [];
    const pick = (el) => {
      const c = getComputedStyle(el);
      const icons = el.querySelectorAll("svg, i[data-lucide], [data-icon]").length;
      return {
        tag: el.tagName.toLowerCase(),
        className: el.className,
        text: (el.textContent ?? "").replace(/\s+/g, " ").trim(),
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
      out.push(pick(el));
    }
    for (const el of document.querySelectorAll(".notice, p.notice.rt-note")) {
      out.push(pick(el));
    }
    return out;
  });
}

async function openProtoWizard(page, protoOrigin) {
  const url = `${protoOrigin}/partner/index.html?role=specialist&open=routes&rt_view=new`;
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForSelector('[data-testid="view-cabinet"][aria-pressed="true"]', { timeout: 30_000 }).catch(
    () => {},
  );
  await page.waitForSelector('[data-testid="rt-wizard"]', { timeout: 60_000 });
}

async function openCabinetWizard(page, origin) {
  await page.goto(`${origin}/projects/new`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector('[data-testid="rt-wizard"]', { timeout: 45_000 });
}

async function flowToPlanCabinet(page) {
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

async function flowToPlanProto(page) {
  await page.locator('[data-rt-action^="wq:type:"]').first().click();
  await page.locator('[data-rt-action="wq:scope:full"]').click();
  await page.locator('[data-rt-action^="wq:city:"]').filter({ hasText: "Краснодар" }).click();
  await page.locator('[data-rt-action="wq:area:60"]').click();
  await page.getByTestId("rt-wq-next").click();
  await page.locator('[data-rt-action="wq:rooms:2"]').click();
  await page.locator('[data-rt-action^="wq:stage:"]').first().click();
  await page.locator('[data-rt-action^="wq:segment:"]').filter({ hasText: "Комфорт" }).click();
  await page.getByTestId("rt-wq-skip-all").click();
  await page.waitForSelector('[data-testid="rt-wiz-plan"]', { timeout: 60_000 });
}

async function measureScene(page, key, bucket, scene) {
  const rows = await collect(page);
  for (const r of rows) {
    bucket.push({ scene: key, ...r });
  }
  await page.screenshot({ path: path.join(ARTIFACTS, `${scene}-${key}.png`), fullPage: true });
}

async function runFlow(page, keyPrefix, bucket, sceneLabel, { proto = false } = {}) {
  await measureScene(page, `${keyPrefix}-step1-q`, bucket, sceneLabel);
  if (proto) await flowToPlanProto(page);
  else await flowToPlanCabinet(page);
  await measureScene(page, `${keyPrefix}-step2-plan`, bucket, sceneLabel);
  await page.getByTestId("rt-plan-edit").first().click();
  await page.waitForSelector('[data-testid="rt-plan-editor"]', { timeout: 15_000 });
  await measureScene(page, `${keyPrefix}-step2-editor`, bucket, sceneLabel);
  await page.getByTestId("rt-plan-save").click();
  await page.getByTestId("rt-wiz-next").click();
  await page.waitForSelector('[data-testid="rt-wiz-est"]', { timeout: 30_000 });
  await measureScene(page, `${keyPrefix}-step3`, bucket, sceneLabel);
  await page.getByTestId("rt-wiz-next").click();
  await page.waitForSelector('[data-testid="rt-finish-field"]', { timeout: 30_000 });
  await page.getByRole("button", { name: "Новый заказчик" }).click();
  await page.locator("label.rt-radio").filter({ hasText: "Несколько человек" }).click();
  await measureScene(page, `${keyPrefix}-step4`, bucket, sceneLabel);
}

async function main() {
  mkdirSync(ARTIFACTS, { recursive: true });
  const protoPort = 3902;
  const appPort = await findFreeLoopbackPort(3910);
  const protoOrigin = `http://127.0.0.1:${protoPort}`;
  const appOrigin = `http://127.0.0.1:${appPort}`;

  const staticSrv = await startStatic(PROTO_ROOT, protoPort);
  const mock = await startMock();
  const next = await startNext(appPort, "http://127.0.0.1:3901");

  const all = { proto: [], cabinet: [] };

  try {
    const browser = await chromium.launch();
    const ctx = await browser.newContext();
    await ctx.addCookies([
      { name: "remcard-token", value: "smoke", domain: "127.0.0.1", path: "/" },
    ]);

    for (const [vp, w, h, theme] of [
      ["390-light", 390, 844, "light"],
      ["1386-light", 1386, 719, "light"],
      ["390-dark", 390, 844, "dark"],
      ["1386-dark", 1386, 719, "dark"],
    ]) {
      const protoPage = await ctx.newPage();
      await protoPage.setViewportSize({ width: w, height: h });
      await protoPage.goto(`${protoOrigin}/partner/index.html`, { waitUntil: "domcontentloaded" });
      await protoPage.evaluate((t) => {
        localStorage.setItem("remcard-theme", t);
        document.documentElement.setAttribute("data-theme", t);
      }, theme);
      await openProtoWizard(protoPage, protoOrigin);
      await runFlow(protoPage, vp, all.proto, "proto", { proto: true });
      await protoPage.close();

      const cabPage = await ctx.newPage();
      await cabPage.setViewportSize({ width: w, height: h });
      await cabPage.goto(`${appOrigin}/projects`, { waitUntil: "domcontentloaded" });
      await cabPage.evaluate((t) => {
        localStorage.setItem("remcard-theme", t);
        document.documentElement.setAttribute("data-theme", t);
      }, theme);
      await openCabinetWizard(cabPage, appOrigin);
      await runFlow(cabPage, vp, all.cabinet, "cabinet", { proto: false });
      await cabPage.close();
    }

    await browser.close();

    writeFileSync(path.join(ARTIFACTS, "compare-raw.json"), JSON.stringify(all, null, 2));

    const foot = [];
    foot.push("| Сцена | Источник | testId | классы | размер | фон | pad | radius | иконки | текст |");
    foot.push("| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |");
    for (const source of ["proto", "cabinet"]) {
      for (const r of all[source]) {
        foot.push(
          `| ${r.scene} | ${source} | ${r.testId ?? ""} | \`${String(r.className).slice(0, 80)}\` | ${r.width}×${r.height} | ${r.backgroundColor} | ${r.paddingTop} | ${r.borderRadius} | ${r.iconCount} | ${r.text.slice(0, 55)} |`,
        );
      }
    }
    writeFileSync(path.join(ARTIFACTS, "compare-table.md"), `${foot.join("\n")}\n`);
    console.log("wrote", ARTIFACTS, "proto", all.proto.length, "cabinet", all.cabinet.length);
  } finally {
    await stopOwnedServer(next);
    mock.kill("SIGTERM");
    staticSrv.kill("SIGTERM");
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});