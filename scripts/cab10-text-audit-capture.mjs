#!/usr/bin/env node
/** cab10: 390/1386 light+dark for затронутые экраны (mock upstream). */
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import {
  findFreeLoopbackPort,
  isLoopbackPortOpen,
  stopOwnedServer,
} from "../artifacts/remcard-login-entry-prototype-01/login-entry-process-lifecycle.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ART = "/opt/cursor/artifacts/repair-projects-cab10-text";
const PROJECT_ID = "cmxdibkpf0001215rfxcu1sfv";

mkdirSync(ART, { recursive: true });

const detail = JSON.parse(
  readFileSync(path.join(ROOT, "scripts/fixtures/repair-project-detail-active.json"), "utf8"),
);
const guestCustomer = JSON.parse(
  readFileSync(
    path.join(ROOT, "src/lib/repair-projects/fixtures/customer-sheet.snapshot.json"),
    "utf8",
  ),
);

function sendJson(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body));
}

function startMock() {
  return createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    const p = url.pathname;
    const send = (s, b) => sendJson(res, s, b);
    if (p === "/api/auth/me" && req.method === "GET") {
      send(200, { user: { id: "u1", role: "PRO", displayName: "Smoke", partnerType: "MASTER" } });
      return;
    }
    if (p === "/api/account/cabinet-readiness") {
      send(200, { nextStep: "ready", canAccessCabinet: true, missingConsents: [] });
      return;
    }
    if (p === "/api/pro/context") {
      send(200, { role: "PRO", branches: [], activeBranch: null, organization: null });
      return;
    }
    if (p === "/api/pro/repair-projects" && req.method === "GET") {
      send(200, { projects: [], counts: { all: 0, action: 0, active: 0, done: 0 } });
      return;
    }
    if (p === `/api/pro/repair-projects/${PROJECT_ID}` && req.method === "GET") {
      send(200, detail);
      return;
    }
    if (p.startsWith("/api/public/repair-projects/") && req.method === "GET") {
      send(200, guestCustomer);
      return;
    }
    if (p.startsWith("/api/public/repair-material-requests/") && req.method === "GET") {
      send(200, {
        sheet: {
          number: "1042",
          date: "09.12.2026",
          projectName: "Квартира · Краснодар",
          stageName: "Инженерия",
          workSummary: "Электрика",
          fulfillment: "delivery",
          needDate: "12.12.2026",
          deliveryAddress: "ул. Примерная, 1",
          comment: null,
          specialistName: "Игорь Волков",
          specialistPhone: "+7 900 000-00-00",
          positions: [{ key: "p1", group: "Кабель", title: "Кабель ВВГнг", qty: "100 м" }],
          disclaimer: "Специалист отправил заявку из раздела «Проекты».",
        },
      });
      return;
    }
    if (p.includes("/navigator-ref")) {
      send(200, { objectType: "apartment-new", rtStages: [] });
      return;
    }
    send(404, { error: "not found", path: p });
  });
}

async function startNext(port, apiBase) {
  const child = spawn("npm", ["run", "start", "--", "-p", String(port)], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port), REMCARD_API_BASE_URL: apiBase },
    stdio: "ignore",
  });
  for (let i = 0; i < 90; i++) {
    if (await isLoopbackPortOpen(port)) return child;
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error("next start timeout");
}

async function shot(page, name) {
  await page.screenshot({ path: path.join(ART, name), fullPage: true });
}

async function main() {
  const mockPort = await findFreeLoopbackPort(3910);
  const mock = startMock();
  await new Promise((r) => mock.listen(mockPort, "127.0.0.1", r));
  const apiBase = `http://127.0.0.1:${mockPort}`;
  const appPort = await findFreeLoopbackPort(3920);
  const next = await startNext(appPort, apiBase);
  const base = `http://127.0.0.1:${appPort}`;
  const browser = await chromium.launch();
  const scenes = [
    ["/projects", "list-empty"],
    [`/projects/${PROJECT_ID}?tab=stages`, "project-stages"],
    [`/projects/${PROJECT_ID}?tab=team`, "project-team"],
    ["/p/demo-guest-token", "guest-customer"],
    ["/m/demo-mr-token", "guest-material"],
  ];
  try {
    for (const [width, h] of [
      [390, 844],
      [1386, 900],
    ]) {
      for (const theme of ["light", "dark"]) {
        const page = await browser.newPage({ viewport: { width, height: h } });
        await page.addInitScript((t) => {
          document.documentElement.dataset.theme = t;
        }, theme);
        for (const [route, slug] of scenes) {
          await page.goto(`${base}${route}`, { waitUntil: "networkidle", timeout: 120_000 });
          await shot(page, `${slug}-${width}-${theme}.png`);
        }
        await page.close();
      }
    }
  } finally {
    await browser.close();
    stopOwnedServer(next);
    mock.close();
  }
  console.log("cab10 screenshots ->", ART);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});