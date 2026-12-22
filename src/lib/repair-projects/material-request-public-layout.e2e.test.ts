/**
 * Chromium layout: /m/<token> reply rows must not overlap at 1386px (and 390px).
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser, type Page } from "playwright";
import { type ChildProcess, spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

const PORT = 3198;
const BASE = `http://127.0.0.1:${PORT}`;
const TOKEN = "e2e-mr-layout-token";
const VIEWPORTS = [390, 900, 1386] as const;
const LONG_SENDER =
  "Очень длинное название отправителя для переноса строки в шапке листа заявки";

const fixture = JSON.parse(
  readFileSync(
    path.join(import.meta.dirname, "fixtures/material-request-public.snapshot.json"),
    "utf8",
  ),
);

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

async function measureSheetHeader(page: Page) {
  return page.evaluate(() => {
    const sheet = document.querySelector('[data-testid="rt-mr-sheet"]');
    if (!sheet) throw new Error("sheet missing");
    const brand = sheet.querySelector("[data-testid='rt-kp-brand']") as HTMLElement | null;
    const meta = sheet.querySelector(".rt-kp-meta") as HTMLElement | null;
    const logo = sheet.querySelector(".rt-kp-logo:not(.is-file)") as HTMLElement | null;
    if (!brand || !meta) throw new Error("header blocks missing");
    const br = brand.getBoundingClientRect();
    const mr = meta.getBoundingClientRect();
    const overlap = (a: DOMRect, b: DOMRect) =>
      a.left < b.right - 1 &&
      b.left < a.right - 1 &&
      a.top < b.bottom - 1 &&
      b.top < a.bottom - 1;
    let logoOpaque = true;
    if (logo) {
      const bg = getComputedStyle(logo).backgroundColor;
      logoOpaque = bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent";
    }
    return {
      brandMetaOverlap: overlap(br, mr),
      logoOpaque,
    };
  });
}

async function measureStockField(page: Page, index = 0) {
  return page.evaluate((rowIndex) => {
    const stock = document.querySelector(
      `[data-testid="rt-mr-stock-${rowIndex}"]`,
    ) as HTMLSelectElement | null;
    if (!stock) throw new Error("stock select missing");
    const option = stock.selectedOptions[0];
    const label = option?.textContent?.trim() ?? "";
    return {
      label,
      fits: stock.scrollWidth <= stock.clientWidth + 2,
    };
  }, index);
}

async function measureReplyRow(page: Page, index = 0) {
  return page.evaluate((rowIndex) => {
    const row = document.querySelector(`[data-testid="rt-mr-row-${rowIndex}"]`);
    if (!row) throw new Error("reply row not found");
    const name = row.querySelector(".rt-mr-name") as HTMLElement | null;
    const fields = row.querySelector(".rt-mr-fields") as HTMLElement | null;
    const price = row.querySelector(`[data-testid="rt-mr-price-${rowIndex}"]`) as HTMLElement | null;
    const stock = row.querySelector(`[data-testid="rt-mr-stock-${rowIndex}"]`) as HTMLElement | null;
    if (!name || !fields || !price || !stock) throw new Error("row parts missing");
    const nr = name.getBoundingClientRect();
    const fr = fields.getBoundingClientRect();
    const pr = price.getBoundingClientRect();
    const sr = stock.getBoundingClientRect();
    const overlap = (a: DOMRect, b: DOMRect) =>
      a.left < b.right - 1 &&
      b.left < a.right - 1 &&
      a.top < b.bottom - 1 &&
      b.top < a.bottom - 1;
    return {
      nameAboveFields: nr.bottom <= fr.top + 2,
      priceStockOverlap: overlap(pr, sr),
      priceUsesField: price.closest("label")?.classList.contains("field") ?? false,
    };
  }, index);
}

describe("material request public page browser layout", () => {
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

  async function mockApi(page: Page) {
    const body = {
      ...fixture,
      sheet: {
        ...fixture.sheet,
        sender: { name: LONG_SENDER, logoUrl: null },
      },
    };
    await page.route("**/api/remcard/api/public/repair-material-requests/**", async (route) => {
      if (route.request().method() === "GET") {
        await route.fulfill({
          contentType: "application/json",
          body: JSON.stringify(body),
        });
        return;
      }
      await route.continue();
    });
  }

  for (const theme of ["light", "dark"] as const) {
    for (const width of VIEWPORTS) {
      it(`/m/${TOKEN} reply row ${width}px ${theme}`, async () => {
        const page = await browser.newPage();
        await mockApi(page);
        try {
          await page.setViewportSize({ width, height: 900 });
          await page.goto(`${BASE}/m/${TOKEN}`, { waitUntil: "domcontentloaded" });
          await page.waitForSelector('[data-testid="rt-mr-row-0"]', { timeout: 30_000 });
          await page.evaluate((t) => {
            document.documentElement.setAttribute("data-theme", t);
          }, theme);
          await page.waitForTimeout(80);
          const header = await measureSheetHeader(page);
          expect(header.brandMetaOverlap, "sheet header overlap").toBe(false);
          expect(header.logoOpaque, "initials logo background").toBe(true);
          const stock = await measureStockField(page, 0);
          expect(stock.label).toBe("В наличии");
          expect(stock.fits, "stock select text fits").toBe(true);
          const m = await measureReplyRow(page, 0);
          expect(m.nameAboveFields, "name block above fields").toBe(true);
          expect(m.priceStockOverlap, "price/stock horizontal overlap").toBe(false);
          expect(m.priceUsesField).toBe(true);
        } finally {
          await page.close();
        }
      }, 60_000);
    }
  }
});