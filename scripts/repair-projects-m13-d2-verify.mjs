#!/usr/bin/env node
/**
 * П-М1.3 доработка 2: типографика и снимки на собранном приложении.
 */
import { execSync, spawn } from "node:child_process";
import { createServer } from "node:http";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import {
  findFreeLoopbackPort,
  isLoopbackPortOpen,
  stopOwnedServer,
} from "../artifacts/remcard-login-entry-prototype-01/login-entry-process-lifecycle.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = ".next-rp-m13-smoke";
const ARTIFACTS = "/opt/cursor/artifacts/repair-projects-m13-d2";
const PROJECT_ID = "cmxdibkpf0001215rfxcu1sfv";

const detailFixture = JSON.parse(
  readFileSync(path.join(ROOT, "scripts/fixtures/repair-project-detail-active.json"), "utf8"),
);
const CALC_STUB = JSON.parse(
  readFileSync(path.join(ROOT, "scripts/fixtures/repair-projects-calculator-stub.json"), "utf8"),
);
const ESTIMATE_WIRE = JSON.parse(
  readFileSync(path.join(ROOT, "scripts/fixtures/repair-projects-estimate-wire.json"), "utf8"),
);

const NAVIGATOR_STUB = {
  objectType: "apartment-new",
  roomType: null,
  rtStages: [
    "Диагностика",
    "Планирование",
    "Черновые",
    "Инженерия",
    "Чистовая",
    "Оборудование",
    "Приёмка",
    "Сдача",
    "Финиш",
  ].map((name, i) => ({
    id: `L1-${i}`,
    name,
    icon: "hammer",
    works: [{ id: `w-${i}`, name, calc: [] }],
  })),
};

function sendJson(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body));
}

function startMockBff() {
  return createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    const { pathname } = url;
    const send = (s, b) => sendJson(res, s, b);
    if (pathname === "/api/auth/me" && req.method === "GET") {
      send(200, {
        user: {
          id: "smoke-user",
          role: "PRO",
          displayName: "Smoke Master",
          partnerType: "MASTER",
          isBlocked: false,
        },
      });
      return;
    }
    if (pathname === "/api/account/cabinet-readiness" && req.method === "GET") {
      send(200, {
        nextStep: "ready",
        missingConsents: [],
        canAccessCabinet: true,
        needsProfileOnboarding: false,
        needsProfileCompletion: false,
        isEmployee: false,
        isAdmin: false,
        catalogStatus: "DRAFT",
      });
      return;
    }
    if (pathname === "/api/pro/context" && req.method === "GET") {
      send(200, {
        role: "PRO",
        branches: [],
        activeBranch: null,
        organization: null,
        teamCapabilities: {
          canOpenTeamSection: false,
          canFetchEmployeesOverview: false,
          canManageEmployeesByBranchId: {},
        },
      });
      return;
    }
    if (pathname === "/api/pro/repair-projects" && req.method === "GET") {
      send(200, {
        projects: [
          {
            id: detailFixture.r.id,
            name: detailFixture.r.name,
            state: detailFixture.r.state,
            scope: detailFixture.r.scope,
            viewerRole: "lead",
            roleLabel: detailFixture.r.role,
            leadName: "Smoke",
            customerTitle: detailFixture.r.customer?.title ?? null,
            currentStage: { id: "L1-0", name: "Диагностика", index: 1, total: 9 },
            progress: detailFixture.r.progress,
            total: detailFixture.r.estimateTotal,
            totalKind: "estimate",
            estimateRange: {
              min: detailFixture.r.estimate.min,
              max: detailFixture.r.estimate.max,
            },
            finishDate: detailFixture.r.finish,
            finishLabel: null,
            doneAt: null,
            myMoves: 1,
          },
        ],
        counts: { all: 1, action: 1, active: 1, done: 0 },
      });
      return;
    }
    if (pathname === `/api/pro/repair-projects/${PROJECT_ID}` && req.method === "GET") {
      send(200, detailFixture);
      return;
    }
    if (pathname === "/api/pro/repair-projects/reference/calculator" && req.method === "GET") {
      send(200, CALC_STUB);
      return;
    }
    if (pathname === "/api/pro/repair-projects/reference/navigator" && req.method === "GET") {
      send(200, NAVIGATOR_STUB);
      return;
    }
    if (pathname === "/api/pro/repair-projects/estimate" && req.method === "POST") {
      send(200, ESTIMATE_WIRE);
      return;
    }
    send(404, { error: "not found", path: pathname });
  });
}

async function waitForHttp(url, timeoutMs = 120_000) {
  const deadline = Date.now() + timeoutMs;
  let last = "";
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
      if (res.status < 500) return;
      last = `status ${res.status}`;
    } catch (e) {
      last = e instanceof Error ? e.message : String(e);
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`waitForHttp ${url} (${last})`);
}

async function startNextProductionServer(port, extraEnv) {
  const child = spawn("npx", ["next", "start", "-H", "127.0.0.1", "-p", String(port)], {
    cwd: ROOT,
    env: { ...process.env, ...extraEnv, NODE_ENV: "production", PORT: String(port) },
    stdio: "pipe",
  });
  const deadline = Date.now() + 90_000;
  while (Date.now() < deadline) {
    if (await isLoopbackPortOpen(port)) return { child, port };
    if (child.exitCode != null) throw new Error(`next_exit_${child.exitCode}`);
    await new Promise((r) => setTimeout(r, 400));
  }
  child.kill("SIGTERM");
  throw new Error("next_listen_timeout");
}

async function hasHorizontalOverflow(page) {
  return page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
}

async function collectTypography(page) {
  return page.evaluate(() => {
    const cs = (el) => (el ? getComputedStyle(el) : null);
    const root = getComputedStyle(document.documentElement);
    const textSm = root.getPropertyValue("--text-sm").trim();
    const muted = root.getPropertyValue("--muted").trim();
    const pick = (sel) => document.querySelector(sel);
    const btnCreate =
      pick('[data-testid="rt-new"]') ?? pick('a.btn.primary[href="/projects/new"]');
    const nowOpen = pick('[data-testid="rt-now-open"]');
    const tabBtn = pick(".rt-tabs button");
    const rtTabs = pick(".rt-tabs");
    const mapRow = pick('[data-testid="rt-map"] > .row.between');
    const mapH3 = pick('[data-testid="rt-map"] > .row.between > h3');
    const mapSmall = pick('[data-testid="rt-map"] > .row.between > small');
    const rtMap = pick('[data-testid="rt-map"]');
    const rtRoute = pick('[data-testid="rt-route"]');
    const nowMainH3 = pick(".rt-now-main h3");
    const norm = (el) => {
      const c = cs(el);
      if (!c) return null;
      return {
        fontSize: c.fontSize,
        fontWeight: c.fontWeight,
        color: c.color,
        flexWrap: c.flexWrap,
        gap: c.gap,
        paddingTop: c.paddingTop,
        paddingLeft: c.paddingLeft,
        paddingRight: c.paddingRight,
        paddingBottom: c.paddingBottom,
      };
    };
    return {
      cssTextSm: textSm,
      cssMuted: muted,
      btnCreate: norm(btnCreate),
      nowOpen: norm(nowOpen),
      tabBtn: norm(tabBtn),
      rtTabs: norm(rtTabs),
      mapRow: norm(mapRow),
      mapH3: norm(mapH3),
      mapSmall: norm(mapSmall),
      rtMapPadding: norm(rtMap),
      rtRoutePadding: norm(rtRoute),
      nowMainH3: norm(nowMainH3),
    };
  });
}

async function setTheme(page, theme, origin) {
  await page.goto(`${origin}/projects`, { waitUntil: "domcontentloaded" });
  await page.evaluate((t) => {
    try {
      localStorage.setItem("remcard-theme", t);
    } catch {
      /* private mode */
    }
    document.documentElement.setAttribute("data-theme", t);
  }, theme);
}

async function openProject(page, origin, query = "") {
  await page.goto(`${origin}/projects/${PROJECT_ID}${query}`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector('[data-testid="rt-route"]', { timeout: 45_000 });
}

async function completeWizardStep1(page) {
  await page.getByRole("button", { name: /Квартира/i }).first().click();
  await page.getByRole("button", { name: /Весь объект/i }).click();
  await page.getByRole("button", { name: /Краснодар/i }).click();
  await page.getByTestId("rt-wq-next").click();
  await page.getByRole("button", { name: "2", exact: true }).click();
  const areaPreset = page.getByRole("button", { name: "60", exact: true });
  if (await areaPreset.isVisible({ timeout: 3000 }).catch(() => false)) {
    await areaPreset.click();
    await page.getByTestId("rt-wq-next").click();
  }
  await page.getByRole("button", { name: /Без отделки/i }).click();
  await page.getByRole("button", { name: /Комфорт/i }).click();
  await page.getByTestId("rt-wq-skip-all").click();
  await page.waitForSelector('[data-testid="rt-wiz-plan"]', { timeout: 25_000 });
}

async function shot(page, name) {
  await page.screenshot({ path: path.join(ARTIFACTS, name), fullPage: true });
}

function mdTable(rows) {
  const header =
    "| Элемент | 1386px кабинет | 390px кабинет | Ожидается |\n| --- | --- | --- | --- |\n";
  return header + rows.join("\n") + "\n";
}

async function main() {
  mkdirSync(ARTIFACTS, { recursive: true });
  const bffPort = await findFreeLoopbackPort(3901);
  const appPort = await findFreeLoopbackPort(3910);
  const mock = startMockBff();
  await new Promise((r) => mock.listen(bffPort, "127.0.0.1", r));
  const backendOrigin = `http://127.0.0.1:${bffPort}`;
  const appOrigin = `http://127.0.0.1:${appPort}`;

  if (process.env.SKIP_BUILD !== "1") {
    execSync(
      `env -u R06_NEXT_DIST_DIR LOGIN_ENTRY_NEXT_DIST_DIR=${DIST} NEXT_PUBLIC_APP_URL=${appOrigin} REMCARD_API_BASE_URL=${backendOrigin} npm run build`,
      { cwd: ROOT, stdio: "inherit" },
    );
  }

  const next = await startNextProductionServer(appPort, {
    LOGIN_ENTRY_NEXT_DIST_DIR: DIST,
    NEXT_PUBLIC_APP_URL: appOrigin,
    REMCARD_API_BASE_URL: backendOrigin,
  });

  const metrics = { w1386: null, w390: null, overflow: {} };
  try {
    await waitForHttp(`${appOrigin}/`);
    const browser = await chromium.launch();
    const ctx = await browser.newContext();
    await ctx.addCookies([
      { name: "remcard-token", value: "smoke", domain: "127.0.0.1", path: "/" },
    ]);

    for (const [vp, key, w, h] of [
      ["1386", "w1386", 1386, 719],
      ["390", "w390", 390, 844],
    ]) {
      for (const theme of ["light", "dark"]) {
        const page = await ctx.newPage();
        await page.setViewportSize({ width: w, height: h });
        await setTheme(page, theme, appOrigin);
        await page.waitForSelector('[data-testid="rt-list"]', { timeout: 30_000 });
        await shot(page, `list-${vp}-${theme}.png`);
        let btnCreate = null;
        if (theme === "light") {
          btnCreate = await page.evaluate(() => {
            const el = document.querySelector('[data-testid="rt-new"]');
            if (!el) return null;
            const c = getComputedStyle(el);
            return { fontSize: c.fontSize, fontWeight: c.fontWeight };
          });
        }
        await openProject(page, appOrigin);
        await shot(page, `project-overview-${vp}-${theme}.png`);
        if (theme === "light") {
          metrics[key] = await collectTypography(page);
          metrics[key].btnCreate = btnCreate;
        }
        await page.goto(`${appOrigin}/projects/${PROJECT_ID}?tab=stages`, {
          waitUntil: "domcontentloaded",
        });
        await page.waitForSelector('[data-testid="rt-tab-body-stages"]', { timeout: 20_000 });
        await shot(page, `project-stages-${vp}-${theme}.png`);
        metrics.overflow[`${key}_${theme}`] = await hasHorizontalOverflow(page);
        await page.close();
      }
    }

    let wizardError = null;
    if (process.env.CAPTURE_WIZARD === "1") try {
      const pageW = await ctx.newPage();
      await pageW.setViewportSize({ width: 1386, height: 719 });
      await setTheme(pageW, "light", appOrigin);
      await pageW.goto(`${appOrigin}/projects/new`, { waitUntil: "domcontentloaded" });
      await pageW.waitForSelector('[data-testid="rt-wizard"]', { timeout: 45_000 });
      await shot(pageW, "wizard-step1-1386-light.png");
      await completeWizardStep1(pageW);
      await shot(pageW, "wizard-step2-plan-1386-light.png");
      await pageW.getByTestId("rt-wiz-next").click();
      await pageW.waitForSelector('[data-testid="rt-wiz-est"]', { timeout: 30_000 });
      await shot(pageW, "wizard-step3-stages-1386-light.png");
      await pageW.getByTestId("rt-wiz-next").click();
      await pageW.waitForSelector('[data-testid="rt-finish-field"]', { timeout: 30_000 });
      await shot(pageW, "wizard-step4-customer-1386-light.png");
      await pageW.setViewportSize({ width: 390, height: 844 });
      await pageW.goto(`${appOrigin}/projects/new`, { waitUntil: "domcontentloaded" });
      await pageW.waitForSelector('[data-testid="rt-wizard"]', { timeout: 45_000 });
      await completeWizardStep1(pageW);
      await pageW.getByTestId("rt-wiz-next").click();
      await pageW.waitForSelector('[data-testid="rt-wiz-est"]', { timeout: 30_000 });
      await pageW.getByTestId("rt-wiz-next").click();
      await pageW.waitForSelector('[data-testid="rt-finish-field"]', { timeout: 30_000 });
      await pageW.waitForSelector(".rt-cust-tabs", { timeout: 10_000 });
      await shot(pageW, "wizard-customer-tabs-390-light.png");
      metrics.overflow.wizard390 = await hasHorizontalOverflow(pageW);
      await pageW.close();
    } catch (error) {
      wizardError = error instanceof Error ? error.message : String(error);
    } else {
      const pageW = await ctx.newPage();
      await pageW.setViewportSize({ width: 1386, height: 719 });
      await setTheme(pageW, "light", appOrigin);
      await pageW.goto(`${appOrigin}/projects/new`, { waitUntil: "domcontentloaded" });
      await pageW.waitForSelector('[data-testid="rt-wizard"]', { timeout: 45_000 });
      await shot(pageW, "wizard-step1-1386-light.png");
      await pageW.close();
      wizardError = "steps2-4: run CAPTURE_WIZARD=1 locally";
    }
    await browser.close();

    const mW = metrics.w1386;
    const mN = metrics.w390;
    const rows = [
      `| \`.btn.primary\` «Создать проект» | ${mW?.btnCreate?.fontSize} / ${mW?.btnCreate?.fontWeight} | — | var(--text-sm) / 700 |`,
      `| \`[data-testid="rt-now-open"]\` | ${mW?.nowOpen?.fontSize} / ${mW?.nowOpen?.fontWeight} | ${mN?.nowOpen?.fontSize} / ${mN?.nowOpen?.fontWeight} | var(--text-sm) / 700 |`,
      `| \`.rt-tabs button\` | ${mW?.tabBtn?.fontSize} / ${mW?.tabBtn?.fontWeight} | ${mN?.tabBtn?.fontSize} / ${mN?.tabBtn?.fontWeight} | var(--text-sm) / 700 |`,
      `| \`.rt-tabs\` flex-wrap | ${mW?.rtTabs?.flexWrap} | ${mN?.rtTabs?.flexWrap} | nowrap |`,
      `| \`[data-testid="rt-map"] > .row\` | wrap ${mW?.mapRow?.flexWrap}, gap ${mW?.mapRow?.gap} | wrap ${mN?.mapRow?.flexWrap}, gap ${mN?.mapRow?.gap} | wrap, gap 12px |`,
      `| map row \`h3\` | ${mW?.mapH3?.fontSize} | ${mN?.mapH3?.fontSize} | 16px (text-base) |`,
      `| map row \`small\` | ${mW?.mapSmall?.fontSize}, ${mW?.mapSmall?.color} | ${mN?.mapSmall?.fontSize}, ${mN?.mapSmall?.color} | var(--text-sm), --muted |`,
      `| \`rt-map\` padding | ${mW?.rtMapPadding?.paddingTop} | ${mN?.rtMapPadding?.paddingTop} | 20px @390 |`,
      `| \`rt-route\` padding | ${mW?.rtRoutePadding?.paddingTop} | ${mN?.rtRoutePadding?.paddingTop} | 20px @390 |`,
      `| \`.rt-now-main h3\` | ${mW?.nowMainH3?.fontSize} | ${mN?.nowMainH3?.fontSize} | 1.25rem (без изменений) |`,
    ];
    writeFileSync(path.join(ARTIFACTS, "typography-table.md"), mdTable(rows));
    writeFileSync(
      path.join(ARTIFACTS, "report.json"),
      JSON.stringify({ appOrigin, metrics, wizardError, ok: !wizardError }, null, 2),
    );
    console.log("ok", JSON.stringify({ overflow: metrics.overflow, wizardError }));
    if (wizardError) {
      console.warn("wizard_capture_skipped", wizardError.split("\n")[0]);
    }
  } finally {
    await stopOwnedServer(next);
    mock.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});