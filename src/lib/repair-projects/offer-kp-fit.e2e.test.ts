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
const CONTRAST_VIEWPORTS = [390, 1386] as const;
const CSS_PATH = path.join(
  process.cwd(),
  "src/components/repair-projects/repair-projects.global.css",
);
const GLOBALS_CSS_PATH = path.join(process.cwd(), "src/app/globals.css");

const publicFixture = JSON.parse(
  readFileSync(
    path.join(import.meta.dirname, "fixtures/offer-kp-fit-public.snapshot.json"),
    "utf8",
  ),
) as { sheet: PublicRepairOfferSheet };

const globalCss = readFileSync(CSS_PATH, "utf8");
const globalsCss = readFileSync(GLOBALS_CSS_PATH, "utf8");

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

type ContrastFail = { selector: string; ratio: number; fg: string; bg: string };

async function measureKpContrast(page: Page, minRatio = 4.5): Promise<ContrastFail[]> {
  return page.evaluate((min) => {
    function parseRgb(css: string): [number, number, number, number] | null {
      const m = css.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
      if (!m) return null;
      return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] === undefined ? 1 : Number(m[4])];
    }

    function lum(r: number, g: number, b: number): number {
      const f = (c: number) => {
        const s = c / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    }

    function contrast(fg: [number, number, number], bg: [number, number, number]): number {
      const L1 = lum(fg[0], fg[1], fg[2]);
      const L2 = lum(bg[0], bg[1], bg[2]);
      const hi = Math.max(L1, L2);
      const lo = Math.min(L1, L2);
      return (hi + 0.05) / (lo + 0.05);
    }

    function effectiveBg(el: Element): [number, number, number] | null {
      let node: Element | null = el;
      while (node) {
        const bg = parseRgb(getComputedStyle(node).backgroundColor);
        if (bg && bg[3] > 0.02) return [bg[0], bg[1], bg[2]];
        node = node.parentElement;
      }
      return null;
    }

    const kp = document.querySelector("article.rt-kp");
    if (!kp) throw new Error("article.rt-kp not found");
    const fails: { selector: string; ratio: number; fg: string; bg: string }[] = [];
    const candidates = kp.querySelectorAll<HTMLElement>(
      "p, span, li, small, th, td, b, strong, h2, h3, button.rt-kp-link",
    );
    for (const el of candidates) {
      if (el.closest(".rt-kp-hero")) continue;
      const text = (el.innerText ?? "").trim();
      if (!text) continue;
      if (el.closest(".rt-kp-bar")) continue;
      const style = getComputedStyle(el);
      if (style.visibility === "hidden" || style.display === "none") continue;
      const fg = parseRgb(style.color);
      const bg = effectiveBg(el);
      if (!fg || !bg) continue;
      const ratio = contrast([fg[0], fg[1], fg[2]], bg);
      if (ratio + 0.01 < min) {
        const tag = `${el.tagName.toLowerCase()}${el.className ? `.${el.className.split(/\s+/).slice(0, 2).join(".")}` : ""}`;
        fails.push({
          selector: tag,
          ratio: Math.round(ratio * 100) / 100,
          fg: style.color,
          bg: `rgb(${bg.join(",")})`,
        });
      }
    }
    return fails;
  }, minRatio);
}

function assertContrast(fails: ContrastFail[], label: string) {
  expect(fails, `${label} WCAG contrast`).toEqual([]);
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
<head><meta charset="utf-8" /><style>${globalsCss}</style><style>${globalCss}</style>
<style>body{margin:0;background:var(--bg)} .rt-worker-public{--good:var(--green);--paper:var(--surface)}</style>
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
    await page.route("**/api/remcard/api/public/repair-offers/**", async (route) => {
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

  for (const theme of ["light", "dark"] as const) {
    for (const width of CONTRAST_VIEWPORTS) {
      it(`KP sheet contrast inside .rt-kp /kp ${width}px ${theme}`, async () => {
        const page = await browser.newPage();
        await mockPublicApi(page);
        try {
          await page.setViewportSize({ width, height: 900 });
          await page.goto(`${BASE}/kp/${TOKEN}`, { waitUntil: "domcontentloaded" });
          await page.waitForSelector("article.rt-kp", { timeout: 30_000 });
          await setTheme(page, theme);
          await page.waitForTimeout(100);
          assertContrast(await measureKpContrast(page), `/kp contrast ${width}px ${theme}`);
        } finally {
          await page.close();
        }
      }, 60_000);

      it(`KP sheet contrast inside .rt-kp offer column ${width}px ${theme}`, async () => {
        const page = await browser.newPage();
        try {
          await page.setViewportSize({ width, height: 900 });
          await page.setContent(harnessHtml("offer-sheet", theme), { waitUntil: "load" });
          await page.waitForSelector("article.rt-kp", { timeout: 10_000 });
          assertContrast(
            await measureKpContrast(page),
            `offer-sheet contrast ${width}px ${theme}`,
          );
        } finally {
          await page.close();
        }
      }, 30_000);

      it(`KP sheet contrast inside .rt-kp public harness ${width}px ${theme}`, async () => {
        const page = await browser.newPage();
        try {
          await page.setViewportSize({ width, height: 900 });
          await page.setContent(harnessHtml("kp-public", theme), { waitUntil: "load" });
          await page.waitForSelector("article.rt-kp", { timeout: 10_000 });
          assertContrast(
            await measureKpContrast(page),
            `kp-public harness contrast ${width}px ${theme}`,
          );
        } finally {
          await page.close();
        }
      }, 30_000);
    }
  }
});