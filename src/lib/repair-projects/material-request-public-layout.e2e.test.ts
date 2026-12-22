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

async function measureSheetHeader(page: Page, expectedTheme: "light" | "dark") {
  return page.evaluate((theme) => {
    function parseColor(css: string): [number, number, number] | null {
      const t = css.trim();
      const hex = t.match(/^#([0-9a-f]{3,8})$/i);
      if (hex) {
        let h = hex[1]!;
        if (h.length === 3) h = [...h].map((c) => c + c).join("");
        const n = Number.parseInt(h.slice(0, 6), 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
      }
      const rgb = t.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/);
      if (rgb) {
        return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])];
      }
      return null;
    }
    function lum([r, g, b]: [number, number, number]) {
      const f = (v: number) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    }
    function contrast(fg: string, bg: string) {
      const a = parseColor(fg);
      const b = parseColor(bg);
      if (!a || !b) return 0;
      const l1 = lum(a);
      const l2 = lum(b);
      const hi = Math.max(l1, l2);
      const lo = Math.min(l1, l2);
      return (hi + 0.05) / (lo + 0.05);
    }
    function metaContentHeight(metaEl: HTMLElement) {
      const kids = [...metaEl.children] as HTMLElement[];
      if (!kids.length) return 0;
      const gap = Number.parseFloat(getComputedStyle(metaEl).rowGap || "0") || 0;
      return kids.reduce(
        (sum, el, i) => sum + el.getBoundingClientRect().height + (i ? gap : 0),
        0,
      );
    }

    const sheet = document.querySelector('[data-testid="rt-mr-sheet"]') as HTMLElement | null;
    if (!sheet) throw new Error("sheet missing");
    const brand = sheet.querySelector("[data-testid='rt-kp-brand']") as HTMLElement | null;
    const meta = sheet.querySelector(".rt-kp-meta") as HTMLElement | null;
    const logo = sheet.querySelector(".rt-kp-logo:not(.is-file)") as HTMLElement | null;
    const metaSample = meta?.querySelector("span") as HTMLElement | null;
    if (!brand || !meta || !metaSample) throw new Error("header blocks missing");
    const br = brand.getBoundingClientRect();
    const mr = meta.getBoundingClientRect();
    const overlap = (a: DOMRect, b: DOMRect) =>
      a.left < b.right - 1 &&
      b.left < a.right - 1 &&
      a.top < b.bottom - 1 &&
      b.top < a.bottom - 1;

    const activeTheme = document.documentElement.getAttribute("data-theme");
    const rootInk = getComputedStyle(document.documentElement).getPropertyValue("--ink").trim();
    const panelBg = getComputedStyle(sheet).backgroundColor;
    const metaColor = getComputedStyle(metaSample).color;
    const logoFg = logo ? getComputedStyle(logo).color : "";
    const logoBg = logo ? getComputedStyle(logo).backgroundColor : "";
    const logoOpaque =
      logoBg !== "rgba(0, 0, 0, 0)" && logoBg !== "transparent" && logoBg !== "";
    const contentH = metaContentHeight(meta);

    return {
      brandMetaOverlap: overlap(br, mr),
      logoOpaque,
      themeOk: activeTheme === theme,
      rootInk,
      metaTextContrast: contrast(metaColor, panelBg),
      logoTextContrast: logo ? contrast(logoFg, logoBg) : 21,
      logoPanelContrast: logo ? contrast(logoBg, panelBg) : 21,
      metaHeightOk: mr.height <= contentH + 8,
      metaHeight: mr.height,
      metaContentHeight: contentH,
    };
  }, expectedTheme);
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

async function measurePublicChrome(page: Page) {
  return page.evaluate(() => {
    const h1 = document.querySelector(".rt-mr-public-head h1");
    const qty = document.querySelector(
      ".rt-mr-sheet .rt-req-table tr:not(.rt-req-group) td:last-child",
    ) as HTMLElement | null;
    if (!h1 || !qty) throw new Error("public chrome parts missing");
    const style = getComputedStyle(qty);
    return {
      titleHasNbsp: h1.textContent?.includes("№\u00a0") ?? false,
      qtyNowrap: style.whiteSpace === "nowrap",
      qtySingleLine: qty.scrollHeight <= qty.clientHeight + 2,
      qtyText: qty.textContent?.trim() ?? "",
    };
  });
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
        positions: [
          {
            key: "row-cable",
            group: "Электрика",
            title: "Кабель ВВГнг-LS 3×2,5",
            qty: "3 шт",
          },
        ],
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
          await page.addInitScript((t: string) => {
            localStorage.setItem("remcard-theme", t);
          }, theme);
          await page.setViewportSize({ width, height: 900 });
          await page.goto(`${BASE}/m/${TOKEN}`, { waitUntil: "domcontentloaded" });
          await page.waitForSelector('[data-testid="rt-mr-row-0"]', { timeout: 30_000 });
          await page.waitForFunction((t) => document.documentElement.getAttribute("data-theme") === t, theme, {
            timeout: 10_000,
          });
          const header = await measureSheetHeader(page, theme);
          expect(header.themeOk, "theme from chrome").toBe(true);
          expect(header.brandMetaOverlap, "sheet header overlap").toBe(false);
          expect(header.logoOpaque, "initials logo background").toBe(true);
          expect(header.metaTextContrast, "meta text contrast").toBeGreaterThanOrEqual(4.5);
          expect(header.logoTextContrast, "initials contrast").toBeGreaterThanOrEqual(4.5);
          expect(header.logoPanelContrast, "logo vs panel").toBeGreaterThanOrEqual(3);
          expect(header.metaHeightOk, "meta content height").toBe(true);
          if (theme === "dark") {
            expect(header.rootInk.toLowerCase()).not.toBe("#252923");
          } else {
            expect(header.rootInk.toLowerCase()).toBe("#252923");
          }
          const chrome = await measurePublicChrome(page);
          expect(chrome.titleHasNbsp, "title № nbsp").toBe(true);
          expect(chrome.qtyNowrap, "qty nowrap").toBe(true);
          expect(chrome.qtySingleLine, "qty single line").toBe(true);
          expect(chrome.qtyText).toBe("3 шт");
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