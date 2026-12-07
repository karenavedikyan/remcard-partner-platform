#!/usr/bin/env node
/**
 * M1.3 built-app smoke: real /api/remcard proxy + mock upstream (contract fixture).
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
const ARTIFACTS = "/opt/cursor/artifacts/repair-projects-m13-smoke";
const PROJECT_ID = "cmxdibkpf0001215rfxcu1sfv";

function loadDetailFixture() {
  return JSON.parse(
    readFileSync(
      path.join(ROOT, "scripts/fixtures/repair-project-detail-active.json"),
      "utf8",
    ),
  );
}

const NAVIGATOR_STUB = {
  objectType: "apartment-new",
  roomType: null,
  rtStages: [
    "Диагностика",
    "Планирование",
    "Черновые работы",
    "Инженерные системы",
    "Чистовая отделка",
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

const CALC_STUB = JSON.parse(
  readFileSync(path.join(ROOT, "scripts/fixtures/repair-projects-calculator-stub.json"), "utf8"),
);

function sendJson(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body));
}

function startMockBff(detailFixture) {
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
    send(404, { error: "not found", path: pathname });
  });
}

async function waitForHttp(url, timeoutMs = 180_000) {
  const deadline = Date.now() + timeoutMs;
  let lastError = "";
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
      if (res.status < 500) return true;
      lastError = `status ${res.status}`;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`waitForHttp_timeout ${url} (${lastError})`);
}

async function collectLayoutStyles(page) {
  return page.evaluate(() => {
    const now = document.querySelector(".rt-now");
    const tabbody = document.querySelector('[data-testid="rt-tab-body-overview"]');
    const mapHead = document.querySelector(".rt-map .row.between");
    const station = document.querySelector(".rt-track li.is-mine a, .rt-track li.is-mine button");
    const mile = document.querySelector(".rt-miles li");
    const hero = document.querySelector(".rt-hero");
    const cs = (el) => (el ? getComputedStyle(el) : null);
    const n = cs(now);
    const t = cs(tabbody);
    const m = cs(mapHead);
    const s = cs(station);
    const h = cs(hero);
    return {
      rtNowBackground: n?.backgroundColor ?? "",
      rtNowBorderColor: n?.borderTopColor ?? "",
      tabBodyDisplay: t?.display ?? "",
      tabBodyGap: t?.gap ?? "",
      mapHeadDisplay: m?.display ?? "",
      mapHeadJustify: m?.justifyContent ?? "",
      stationTextDecoration: s?.textDecorationLine ?? "",
      stationJustifyItems: s?.justifyItems ?? "",
      heroBackgroundImage: h?.backgroundImage ?? "",
      mileClass: mile?.className ?? "",
    };
  });
}

async function openProject(page, appOrigin, projectId, query = "") {
  await page.goto(`${appOrigin}/projects/${projectId}${query}`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector('[data-testid="rt-route"]', { timeout: 30_000 });
}

async function startNextProductionServer(port, extraEnv) {
  const child = spawn(
    "npx",
    ["next", "start", "-H", "127.0.0.1", "-p", String(port)],
    {
      cwd: ROOT,
      env: {
        ...process.env,
        ...extraEnv,
        NODE_ENV: "production",
        PORT: String(port),
      },
      stdio: "pipe",
    },
  );
  const deadline = Date.now() + 90_000;
  while (Date.now() < deadline) {
    if (await isLoopbackPortOpen(port)) return { child, port };
    if (child.exitCode != null) {
      const err = child.stderr ? await new Promise((r) => {
        let b = "";
        child.stderr.on("data", (d) => {
          b += d;
        });
        child.stderr.on("end", () => r(b));
      }) : "";
      throw new Error(`next_exit_${child.exitCode}:${err.slice(0, 400)}`);
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  child.kill("SIGTERM");
  throw new Error(`next_listen_timeout_${port}`);
}

async function main() {
  mkdirSync(ARTIFACTS, { recursive: true });
  const detailFixture = loadDetailFixture();
  const bffPort = await findFreeLoopbackPort(3901);
  const appPort = await findFreeLoopbackPort(3910);
  const mock = startMockBff(detailFixture);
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

  const report = { backendOrigin, appOrigin, proxy: null, page: null, styles: null, ok: false };
  try {
    await waitForHttp(`${appOrigin}/`);

    const proxyRes = await fetch(
      `${appOrigin}/api/remcard/api/pro/repair-projects/${PROJECT_ID}`,
      { headers: { cookie: "remcard-token=smoke" } },
    );
    report.proxy = { status: proxyRes.status, body: await proxyRes.text().then((t) => t.slice(0, 120)) };
    if (proxyRes.status !== 200) throw new Error(`proxy_detail_status_${proxyRes.status}`);

    const browser = await chromium.launch();
    const context = await browser.newContext();
    await context.addCookies([
      {
        name: "remcard-token",
        value: "smoke",
        domain: "127.0.0.1",
        path: "/",
      },
    ]);

    const pageWide = await context.newPage();
    await pageWide.setViewportSize({ width: 1386, height: 719 });
    await openProject(pageWide, appOrigin, PROJECT_ID);
    report.page = {
      title: await pageWide.title(),
      hasNow: !!(await pageWide.$('[data-testid="rt-now"]')),
    };
    report.styles = await collectLayoutStyles(pageWide);
    await pageWide.screenshot({
      path: path.join(ARTIFACTS, "project-overview-1386-light.png"),
      fullPage: true,
    });
    await openProject(pageWide, appOrigin, PROJECT_ID, "?tab=stages");
    await pageWide.waitForSelector('[data-testid="rt-tab-body-stages"]', { timeout: 20_000 });
    await pageWide.screenshot({
      path: path.join(ARTIFACTS, "project-stages-1386-light.png"),
      fullPage: true,
    });

    await pageWide.evaluate(() => {
      localStorage.setItem("remcard-theme", "dark");
      document.documentElement.setAttribute("data-theme", "dark");
    });
    await openProject(pageWide, appOrigin, PROJECT_ID);
    await pageWide.screenshot({
      path: path.join(ARTIFACTS, "project-overview-1386-dark.png"),
      fullPage: true,
    });

    const pageNarrow = await context.newPage();
    await pageNarrow.setViewportSize({ width: 390, height: 844 });
    await openProject(pageNarrow, appOrigin, PROJECT_ID);
    await pageNarrow.screenshot({
      path: path.join(ARTIFACTS, "project-overview-390-light.png"),
      fullPage: true,
    });
    await openProject(pageNarrow, appOrigin, PROJECT_ID, "?created=Квартира+60");
    await pageNarrow.waitForSelector('[data-testid="rt-created-banner"]', { timeout: 10_000 });
    report.createdBanner = true;

    await pageWide.goto(`${appOrigin}/projects`, { waitUntil: "domcontentloaded" });
    await pageWide.waitForSelector('[data-testid="rt-list"], [data-testid="rt-empty"]', {
      timeout: 20_000,
    });
    await pageWide.screenshot({
      path: path.join(ARTIFACTS, "projects-list-1386-light.png"),
      fullPage: true,
    });
    try {
      await pageWide.goto(`${appOrigin}/projects/new`, { waitUntil: "domcontentloaded" });
      await pageWide.waitForSelector('[data-testid="rt-wizard"]', { timeout: 45_000 });
      await pageWide.screenshot({
        path: path.join(ARTIFACTS, "projects-wizard-step1-1386-light.png"),
        fullPage: true,
      });
      report.wizardStep1 = true;
    } catch (wizardErr) {
      report.wizardStep1 = false;
      report.wizardError = wizardErr instanceof Error ? wizardErr.message : String(wizardErr);
    }

    const stylesRows = Object.entries(report.styles)
      .map(([k, v]) => `| \`${k}\` | ${String(v).replace(/\|/g, "\\|")} |`)
      .join("\n");
    writeFileSync(
      path.join(ARTIFACTS, "computed-styles.md"),
      `| Свойство | Значение (1386px, светлая) |\n| --- | --- |\n${stylesRows}\n`,
    );

    await browser.close();

    report.ok = true;
    writeFileSync(path.join(ARTIFACTS, "report.json"), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
  } finally {
    await stopOwnedServer(next);
    mock.close();
  }

  if (!report.ok) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});