/**
 * Chromium layout acceptance: article.rt-kp must not overflow its host.
 * - /kp/<token> against production `next start` (API mocked).
 * - Offer sheet column: same markup/CSS in `.rt-offer-sheet` harness (auth-free).
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser, type Page } from "playwright";
import { type ChildProcess, spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { RepairProjectOfferSheetView } from "@/components/repair-projects/offer/RepairProjectOfferSheet";
import type { PublicRepairOfferSheet } from "@/lib/repair-projects/offer-public-types";

const PORT = 3199;
const BASE = `http://127.0.0.1:${PORT}`;
const TOKEN = "e2e-kp-fit-token";
const VIEWPORTS = [390, 600, 900, 1100, 1386] as const;
const CSS_PATH = path.join(
  process.cwd(),
  "src/components/repair-projects/repair-projects.global.css",
);

const publicFixture = JSON.parse(
  readFileSync(
    path.join(import.meta.dirname, "fixtures/offer-kp-fit-public.snapshot.json"),
    "utf8",
  ),
) as { sheet: PublicRepairOfferSheet };

const globalCss = readFileSync(CSS_PATH, "utf8");

function sheetArticleHtml(): string {
  const sheet = publicFixture.sheet;
  return renderToStaticMarkup(
    createElement(RepairProjectOfferSheetView, {
      sheet,
      partnerName: sheet.responsible.split(",")[0]?.trim() || sheet.responsible,
      projectName: sheet.projectTitle,
      objectSummary: sheet.objectSummary,
      address: "",
      partnerPageLabel: sheet.executorSubtitle,
    }),
  );
}

async function waitForServer(timeoutMs = 180_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(BASE, { redirect: "manual" });
      if (res.status < 500) return;
    } catch {
      /* booting */
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`next start on :${PORT} did not become ready`);
}

type FitMetrics = {
  kpScroll: number;
  kpClient: number;
  docScroll: number;
  innerWidth: number;
  rcTextWidthRatio: number;
  rcLineEstimate: number;
};

async function measureFit(page: Page): Promise<FitMetrics> {
  return page.evaluate(() => {
    const kp = document.querySelector("article.rt-kp");
    if (!kp) throw new Error("article.rt-kp not found");
    const rcText = document.querySelector(".rt-kp-rc > p");
    const kpEl = kp as HTMLElement;
    const rcEl = rcText as HTMLElement | null;
    let rcLineEstimate = 0;
    let rcTextWidthRatio = 1;
    if (rcEl) {
      const style = getComputedStyle(rcEl);
      const lh = parseFloat(style.lineHeight) || 18;
      rcLineEstimate = Math.max(1, Math.round(rcEl.getBoundingClientRect().height / lh));
      rcTextWidthRatio = rcEl.clientWidth / Math.max(1, kpEl.clientWidth);
    }
    return {
      kpScroll: kpEl.scrollWidth,
      kpClient: kpEl.clientWidth,
      docScroll: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      rcTextWidthRatio,
      rcLineEstimate,
    };
  });
}

async function setTheme(page: Page, theme: "light" | "dark") {
  await page.evaluate((t) => {
    document.documentElement.setAttribute("data-theme", t);
  }, theme);
}

function assertMetrics(m: FitMetrics, label: string) {
  expect(m.kpScroll, `${label} kp overflow`).toBeLessThanOrEqual(m.kpClient + 1);
  expect(m.docScroll, `${label} doc overflow`).toBeLessThanOrEqual(m.innerWidth + 1);
  if (m.kpClient < 720) {
    expect(m.rcTextWidthRatio, `${label} rc text width (stacked host)`).toBeGreaterThan(0.72);
  }
  expect(m.rcLineEstimate, `${label} rc lines`).toBeLessThanOrEqual(4);
}

function harnessHtml(mode: "kp-public" | "offer-sheet", theme: "light" | "dark"): string {
  const article = sheetArticleHtml();
  const host =
    mode === "kp-public"
      ? `<div class="rt-worker-public rt-scope" style="max-width:720px;margin:0 auto;padding:16px">
           <div class="rt-kp-public-sheet">${article}</div>
         </div>`
      : `<div class="rt-section rt-scope stack" data-rt-view="offer" style="width:100%;box-sizing:border-box;padding:16px">
           <section class="rt-offer"><div class="rt-offer-grid"><div class="rt-offer-sheet">${article}</div></div></section>
         </div>`;
  return `<!DOCTYPE html>
<html lang="ru" data-theme="${theme}">
<head><meta charset="utf-8" /><style>${globalCss}</style>
<style>body{margin:0;background:var(--paper,#f6f5f1)} [data-theme="dark"] body{background:#141414}</style>
</head><body>${host}</body></html>`;
}

describe("offer KP sheet browser fit", () => {
  let server: ChildProcess;
  let browser: Browser;

  beforeAll(async () => {
    let serverUp = false;
    try {
      const probe = await fetch(BASE, { redirect: "manual" });
      serverUp = probe.status < 500;
    } catch {
      serverUp = false;
    }
    if (!serverUp) {
      server = spawn("npm", ["run", "start", "--", "-p", String(PORT)], {
        cwd: process.cwd(),
        env: { ...process.env, PORT: String(PORT) },
        stdio: "pipe",
      });
      await waitForServer();
    }
    browser = await chromium.launch();
  }, 240_000);

  afterAll(async () => {
    await browser?.close();
    server?.kill("SIGTERM");
  });

  async function mockPublicApi(page: Page) {
    await page.route("**/api/public/repair-offers/**", async (route) => {
      if (route.request().method() === "GET") {
        await route.fulfill({
          contentType: "application/json",
          body: JSON.stringify(publicFixture),
        });
        return;
      }
      await route.continue();
    });
  }

  for (const theme of ["light", "dark"] as const) {
    for (const width of VIEWPORTS) {
      it(`/kp/${TOKEN} ${width}px ${theme}`, async () => {
        const page = await browser.newPage();
        await mockPublicApi(page);
        try {
          await page.setViewportSize({ width, height: 900 });
          await page.goto(`${BASE}/kp/${TOKEN}`, { waitUntil: "domcontentloaded" });
          await page.waitForSelector("article.rt-kp", { timeout: 30_000 });
          await setTheme(page, theme);
          await page.waitForTimeout(100);
          assertMetrics(await measureFit(page), `/kp ${width}px ${theme}`);
        } finally {
          await page.close();
        }
      }, 60_000);

      it(`offer sheet column (same as /projects/.../offer) ${width}px ${theme}`, async () => {
        const page = await browser.newPage();
        try {
          await page.setViewportSize({ width, height: 900 });
          await page.setContent(harnessHtml("offer-sheet", theme), { waitUntil: "load" });
          await page.waitForSelector("article.rt-kp", { timeout: 10_000 });
          assertMetrics(
            await measureFit(page),
            `offer-sheet ${width}px ${theme}`,
          );
        } finally {
          await page.close();
        }
      }, 30_000);

    }
  }
});