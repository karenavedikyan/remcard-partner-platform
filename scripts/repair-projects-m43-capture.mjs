#!/usr/bin/env node
/**
 * П-М4.3: Playwright @390 light/dark — «Деньги», «Файлы», окно «Поручить» (команда + этап).
 */
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import {
  findFreeLoopbackPort,
  isLoopbackPortOpen,
} from "../artifacts/remcard-login-entry-prototype-01/login-entry-process-lifecycle.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ARTIFACTS = "/opt/cursor/artifacts/repair-projects-m43";
const PROJECT_ID = "cmxdibkpf0001215rfxcu1sfv";

const detailFixture = JSON.parse(
  readFileSync(path.join(ROOT, "scripts/fixtures/repair-project-detail-active.json"), "utf8"),
);
const moneyFixture = JSON.parse(
  readFileSync(
    path.join(ROOT, "src/lib/repair-projects/fixtures/money-tab-lead.snapshot.json"),
    "utf8",
  ),
);
const CALC_STUB = JSON.parse(
  readFileSync(path.join(ROOT, "scripts/fixtures/repair-projects-calculator-stub.json"), "utf8"),
);
const NAVIGATOR_STUB = {
  objectType: "apartment-new",
  roomType: null,
  rtStages: detailFixture.r.stages.map((s, i) => ({
    id: s.stageL1Id,
    name: s.name,
    icon: "hammer",
    works: (s.workIds ?? [`w-${i}`]).map((wid) => ({
      id: wid,
      name: wid,
      calc: [],
    })),
  })),
};
const filesFixture = {
  documents: [
    {
      id: "d1",
      name: "Договор.pdf",
      kind: "Документ",
      date: "2026-12-11",
      url: "/f.pdf",
      contentType: "application/pdf",
      showToCustomer: true,
      authorMemberId: "m1",
      createdAt: "2026-12-11T10:00:00.000Z",
    },
  ],
  stagePhotos: [
    {
      id: "p1",
      stageId: "st1",
      stageName: "Диагностика",
      title: "Входная группа",
      url: "/p.jpg",
      category: "before",
      showToCustomer: false,
      authorName: "Игорь Волков",
      createdAt: "2026-12-11T10:00:00.000Z",
    },
  ],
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
      send(200, { projects: [], counts: { all: 1, action: 0, active: 1, done: 0 } });
      return;
    }
    if (pathname === `/api/pro/repair-projects/${PROJECT_ID}` && req.method === "GET") {
      send(200, detailFixture);
      return;
    }
    if (pathname === `/api/pro/repair-projects/${PROJECT_ID}/money` && req.method === "GET") {
      send(200, moneyFixture);
      return;
    }
    if (pathname === `/api/pro/repair-projects/${PROJECT_ID}/files` && req.method === "GET") {
      send(200, filesFixture);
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

async function waitForHttp(url, timeoutMs = 120_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
      if (res.status < 500) return;
    } catch {
      /* retry */
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`timeout ${url}`);
}

async function startNext(port, backendOrigin, appOrigin) {
  const child = spawn(
    "npx",
    ["next", "start", "-H", "127.0.0.1", "-p", String(port)],
    {
      cwd: ROOT,
      env: {
        ...process.env,
        NODE_ENV: "production",
        PORT: String(port),
        NEXT_PUBLIC_APP_URL: appOrigin,
        REMCARD_API_BASE_URL: backendOrigin,
      },
      stdio: "pipe",
    },
  );
  const deadline = Date.now() + 90_000;
  while (Date.now() < deadline) {
    if (await isLoopbackPortOpen(port)) return child;
    if (child.exitCode != null) throw new Error(`next_exit_${child.exitCode}`);
    await new Promise((r) => setTimeout(r, 400));
  }
  child.kill("SIGTERM");
  throw new Error("next_timeout");
}

async function setTheme(page, theme) {
  await page.evaluate((t) => {
    localStorage.setItem("remcard-theme", t);
    document.documentElement.setAttribute("data-theme", t);
  }, theme);
}

async function shot(page, name) {
  await page.screenshot({
    path: path.join(ARTIFACTS, name),
    fullPage: true,
  });
}

async function main() {
  mkdirSync(ARTIFACTS, { recursive: true });
  const bffPort = await findFreeLoopbackPort(3901);
  const appPort = await findFreeLoopbackPort(3912);
  const mock = startMockBff();
  await new Promise((r) => mock.listen(bffPort, "127.0.0.1", r));
  const backendOrigin = `http://127.0.0.1:${bffPort}`;
  const appOrigin = `http://127.0.0.1:${appPort}`;
  const next = await startNext(appPort, backendOrigin, appOrigin);

  const browser = await chromium.launch();
  const context = await browser.newContext();
  await context.addCookies([
    { name: "remcard-token", value: "smoke", domain: "127.0.0.1", path: "/" },
  ]);

  try {
    await waitForHttp(`${appOrigin}/`);
    const page = await context.newPage();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${appOrigin}/projects`, { waitUntil: "domcontentloaded" });

    for (const theme of ["light", "dark"]) {
      await setTheme(page, theme);
      const suffix = `390-${theme}`;

      await page.goto(`${appOrigin}/projects/${PROJECT_ID}?tab=money`, {
        waitUntil: "domcontentloaded",
      });
      await page.waitForSelector('[data-testid="rt-tab-body-money"]', { timeout: 30_000 });
      await page.waitForSelector('[data-testid="rt-customer-payment-row"]', { timeout: 15_000 });
      await shot(page, `money-tab-${suffix}.png`);

      await page.goto(`${appOrigin}/projects/${PROJECT_ID}?tab=files`, {
        waitUntil: "domcontentloaded",
      });
      await page.waitForSelector('[data-testid="rt-tab-body-files"]', { timeout: 30_000 });
      await shot(page, `files-tab-${suffix}.png`);

      await page.goto(`${appOrigin}/projects/${PROJECT_ID}?tab=team`, {
        waitUntil: "domcontentloaded",
      });
      await page.waitForSelector('[data-testid="rt-tab-body-team"]', { timeout: 30_000 });
      await page.click('[data-testid="rt-assign"]');
      await page.waitForSelector('[data-testid="rt-assign-fund-sum"]', { timeout: 15_000 });
      await shot(page, `assign-team-dialog-${suffix}.png`);
      await page.keyboard.press("Escape");

      await page.goto(`${appOrigin}/projects/${PROJECT_ID}/stages/L1-0`, {
        waitUntil: "domcontentloaded",
      });
      await page.waitForSelector('[data-testid="rt-stage-assign"]', { timeout: 30_000 });
      await page.click('[data-testid="rt-stage-assign"]');
      await page.waitForSelector('[data-testid="rt-assign-fund-sum"]', { timeout: 15_000 });
      await shot(page, `assign-stage-dialog-${suffix}.png`);
    }

    console.log(JSON.stringify({ ok: true, artifactsDir: ARTIFACTS }, null, 2));
  } finally {
    await browser.close();
    next.kill("SIGTERM");
    mock.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});