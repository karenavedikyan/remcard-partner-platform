/**
 * Playwright: З-6 — публичная форма закупки @ 360 / 1386, светлая и тёмная тема (static harness).
 */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser, type Page } from "playwright";
import { publicDoorPurchasePositionsMeta } from "@/lib/organization-door-purchases/public-logic";

const VIEWPORTS = [
  { width: 360, height: 900, label: "360" },
  { width: 1386, height: 900, label: "1386" },
] as const;

const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");
const RT_CSS = readFileSync(
  path.join(process.cwd(), "src/components/repair-projects/repair-projects.global.css"),
  "utf8",
);
const DP_CSS = readFileSync(
  path.join(process.cwd(), "src/components/doorCalculator/door-purchase-public.css"),
  "utf8",
);

const FROM = "Организация длинного названия для переноса строки";
const TITLE = "Заявка на двери";
const SELLER = "Оптовик";
const META = publicDoorPurchasePositionsMeta(1, SELLER);

function resolveArtifactDir(): string {
  const fromEnv = process.env.DOOR_PURCHASE_PUBLIC_SNAP_DIR?.trim();
  if (fromEnv) {
    mkdirSync(fromEnv, { recursive: true });
    return fromEnv;
  }
  return mkdtempSync(path.join(os.tmpdir(), "door-purchase-public-layout-"));
}

function publicFormFixtureHtml(theme: "light" | "dark"): string {
  return `<!DOCTYPE html><html lang="ru" data-theme="${theme}"><head>
<meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${RT_CSS}</style><style>${DP_CSS}</style></head>
<body class="rt-scope"><div class="dp-public stack" data-testid="dp-public">
<header class="panel stack dp-public__head">
<p class="dp-public__from" data-testid="dp-public-from">Заявка от: ${FROM}</p>
<h1 class="dp-public__title" data-testid="dp-public-title"><strong>${TITLE}</strong>
<span class="dp-public__meta" data-testid="dp-public-meta">${META}</span></h1>
</header>
<form class="panel dp-public__form" data-testid="dp-public-form">
<div class="dp-public__table">
<div class="dp-public__headrow">
<span>Позиция</span><span>Кол-во</span><span>Цена за ед.</span><span>Наличие</span><span class="dp-public__sum">Сумма</span>
</div>
<div class="dp-public__row" data-testid="dp-public-row-box">
<div class="dp-public__name"><strong>Короб стандартный</strong></div>
<div class="dp-public__qty" data-testid="dp-public-qty-box">3 шт</div>
<label class="dp-public__price">
<span class="dp-public__cell-label">Цена за ед.</span>
<span class="dp-public__price-unit">
<input type="text" value="" data-testid="dp-public-price-box" />
<span class="dp-public__rub" aria-hidden>₽</span>
</span>
</label>
<label class="dp-public__avail">
<span class="dp-public__cell-label">Наличие</span>
<select data-testid="dp-public-avail-box"><option value="yes">В наличии</option><option value="no">Нет</option></select>
</label>
<div class="dp-public__sum" data-testid="dp-public-sum-box">—</div>
</div>
<div class="dp-public__totals"><span>Итого</span><span data-testid="dp-public-total">—</span></div>
</div>
<label class="dp-public__field dp-public__field--term">Срок поставки
<input type="text" placeholder="Например, 3–5 дней" data-testid="dp-public-term" />
</label>
<button type="submit" disabled data-testid="dp-public-submit">Отправить ответ</button>
</form>
</div></body></html>`;
}

async function measureForm(page: Page) {
  return page.evaluate(() => {
    const root = document.querySelector('[data-testid="dp-public-form"]') as HTMLElement | null;
    if (!root) throw new Error("form missing");
    const price = root.querySelector('[data-testid="dp-public-price-box"]') as HTMLElement | null;
    const avail = root.querySelector('[data-testid="dp-public-avail-box"]') as HTMLElement | null;
    const term = root.querySelector('[data-testid="dp-public-term"]') as HTMLElement | null;
    if (!price || !avail || !term) throw new Error("fields missing");
    const pr = price.getBoundingClientRect();
    const ar = avail.getBoundingClientRect();
    const tr = term.getBoundingClientRect();
    const overlap =
      pr.left < ar.right - 1 &&
      ar.left < pr.right - 1 &&
      pr.top < ar.bottom - 1 &&
      ar.top < pr.bottom - 1;
    const docW = document.documentElement.clientWidth;
    const table = root.querySelector(".dp-public__table") as HTMLElement | null;
    const tableW = table?.getBoundingClientRect().width ?? 0;
    return {
      docW,
      scrollW: document.documentElement.scrollWidth,
      overlap,
      termMatchesTable: tableW > 0 ? Math.abs(tr.width - tableW) < 3 : true,
      theme: document.documentElement.getAttribute("data-theme"),
    };
  });
}

describe("door purchase public layout (playwright)", () => {
  let browser: Browser;
  const artifactDir = resolveArtifactDir();

  beforeAll(async () => {
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
    if (!process.env.DOOR_PURCHASE_PUBLIC_SNAP_DIR?.trim()) {
      rmSync(artifactDir, { recursive: true, force: true });
    }
  });

  for (const theme of ["light", "dark"] as const) {
    for (const vp of VIEWPORTS) {
      it(`zakupka form ${vp.label}px ${theme}`, async () => {
        const file = path.join(artifactDir, `dp-public-${vp.label}-${theme}.html`);
        writeFileSync(file, publicFormFixtureHtml(theme));

        const page = await browser.newPage();
        try {
          await page.setViewportSize({ width: vp.width, height: vp.height });
          await page.goto(`file://${file}`, { waitUntil: "domcontentloaded" });
          await page.waitForSelector('[data-testid="dp-public-form"]');

          const m = await measureForm(page);
          expect(m.theme).toBe(theme);
          expect(m.scrollW).toBeLessThanOrEqual(m.docW + 2);
          expect(m.overlap).toBe(false);
          if (vp.width <= 400) {
            expect(m.termMatchesTable).toBe(true);
          }
          expect(await page.getByTestId("dp-public-from").textContent()).toMatch(/Заявка от:/);
          expect(await page.getByTestId("dp-public-meta").textContent()).toMatch(/для: Оптовик/);
          expect(await page.getByTestId("dp-public-submit").isDisabled()).toBe(true);
        } finally {
          await page.close();
        }
      });
    }
  }
});