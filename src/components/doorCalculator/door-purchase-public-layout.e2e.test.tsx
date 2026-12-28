/**
 * Playwright: З-6 — /zakupka/{token} @ 360 / 1386, светлая и тёмная тема.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser, type Page } from "playwright";
import { type ChildProcess, spawn } from "node:child_process";

const PORT = 3197;
const BASE = `http://127.0.0.1:${PORT}`;
const TOKEN = "e2e-zakupka-layout";
const VIEWPORTS = [
  { width: 360, height: 900, label: "360" },
  { width: 1386, height: 900, label: "1386" },
] as const;

const sentBody = {
  status: "sent",
  title: "Заявка на двери",
  seller: "Оптовик",
  from: "Организация длинного названия для переноса строки",
  lines: [{ k: "box", name: "Короб стандартный", unit: "шт", qty: 3 }],
  answer: null,
  invoice: null,
};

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

async function measureForm(page: Page) {
  return page.evaluate(() => {
    const root = document.querySelector('[data-testid="dp-public-form"]') as HTMLElement | null;
    if (!root) throw new Error("form missing");
    const price = root.querySelector('[data-testid="dp-public-price-box"]') as HTMLElement | null;
    const avail = root.querySelector('[data-testid="dp-public-avail-box"]') as HTMLElement | null;
    if (!price || !avail) throw new Error("fields missing");
    const pr = price.getBoundingClientRect();
    const ar = avail.getBoundingClientRect();
    const overlap =
      pr.left < ar.right - 1 &&
      ar.left < pr.right - 1 &&
      pr.top < ar.bottom - 1 &&
      ar.top < pr.bottom - 1;
    return {
      docW: document.documentElement.clientWidth,
      scrollW: document.documentElement.scrollWidth,
      overlap,
      theme: document.documentElement.getAttribute("data-theme"),
    };
  });
}

describe("door purchase public layout (playwright)", () => {
  let server: ChildProcess | undefined;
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
      server = spawn("pnpm", ["exec", "next", "start", "-p", String(PORT)], {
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

  for (const theme of ["light", "dark"] as const) {
    for (const vp of VIEWPORTS) {
      it(`/zakupka/${TOKEN} ${vp.label}px ${theme}`, async () => {
        const page = await browser.newPage();
        await page.route("**/api/remcard/api/public/door-purchases/**", async (route) => {
          if (route.request().method() === "GET") {
            await route.fulfill({
              contentType: "application/json",
              body: JSON.stringify(sentBody),
            });
            return;
          }
          await route.continue();
        });
        try {
          await page.addInitScript((t) => {
            localStorage.setItem("remcard-theme", t);
          }, theme);
          await page.setViewportSize({ width: vp.width, height: vp.height });
          await page.goto(`${BASE}/zakupka/${TOKEN}`, { waitUntil: "domcontentloaded" });
          await page.waitForSelector('[data-testid="dp-public-form"]', { timeout: 60_000 });
          await page.waitForFunction(
            (t) => document.documentElement.getAttribute("data-theme") === t,
            theme,
            { timeout: 10_000 },
          );
          const m = await measureForm(page);
          expect(m.theme).toBe(theme);
          expect(m.scrollW).toBeLessThanOrEqual(m.docW + 2);
          expect(m.overlap).toBe(false);
          expect(await page.getByTestId("dp-public-from").textContent()).toMatch(/Заявка от:/);
          expect(await page.getByTestId("dp-public-submit").isDisabled()).toBe(true);
        } finally {
          await page.close();
        }
      }, 90_000);
    }
  }
});