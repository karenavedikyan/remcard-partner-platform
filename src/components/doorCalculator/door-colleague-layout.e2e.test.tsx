/**
 * @vitest-environment node
 * Снимки диалога и публичной страницы @ 390/1386, светлая/тёмная тема.
 */
import { chromium, type Browser } from "playwright";
import { mkdtempSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import path from "path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const THEMES = ["light", "dark"] as const;
const VIEWPORTS = [
  { label: "390", width: 390, height: 844 },
  { label: "1386", width: 1386, height: 900 },
] as const;

const GLOBALS_CSS = path.join(process.cwd(), "src/app/globals.css");
const WIZARD_CSS = path.join(process.cwd(), "src/components/doorCalculator/door-wizard.css");
const OFFER_CSS = path.join(process.cwd(), "src/components/doorCalculator/door-offer.css");
const PUBLIC_CSS = path.join(process.cwd(), "src/components/doorCalculator/door-colleague-public.css");
const REPAIR_CSS = path.join(
  process.cwd(),
  "src/components/repair-projects/repair-projects.global.css",
);

function pageHtml(body: string, theme: string) {
  const css = [GLOBALS_CSS, REPAIR_CSS, WIZARD_CSS, OFFER_CSS, PUBLIC_CSS]
    .map((p) => `@import url("file://${p}");`)
    .join("\n");
  return `<!doctype html><html data-theme="${theme}"><head><meta charset="utf-8"/><style>${css}</style></head><body class="door-wizard ctx-lk">${body}</body></html>`;
}

const dialogMarkup = `
<dialog open class="dw-quote-dialog" data-testid="door-colleague-offer-dialog">
  <form class="stack ch-dialog">
    <h2 class="dw-seller-dialog__title">Передать коллеге</h2>
    <p class="ch-dsum"><strong>Двери и проёмы</strong> · 88 525 ₽</p>
    <p class="small">Коллега откроет копию расчёта в своём кабинете и сможет менять её. Ваш расчёт не изменится.</p>
    <label class="ch-check"><input type="checkbox" checked><span>Показать цены для клиента</span></label>
    <p class="ch-hint"><span>Позиции и количество передаются всегда. Закупка и прибыль — никогда.</span></p>
    <label class="f or-f"><span>Ссылка для коллеги</span><input readonly value="https://example.test/colleague/tok"></label>
    <div class="ch-dfoot door-colleague-dialog-foot">
      <button type="button" class="ch-link" data-testid="ch-peer-look">Посмотреть глазами коллеги</button>
      <button type="button" class="btn btn--primary" data-testid="ch-peer-ok">Скопировать ссылку</button>
    </div>
  </form>
</dialog>`;

const publicMarkup = `
<div class="door-colleague-public" data-testid="door-colleague-public-page">
  <header class="door-colleague-public__head">
    <p class="door-colleague-public__from">Расчёт от <strong>ООО Ремдвери</strong></p>
    <h1>Двери и проёмы</h1>
    <p class="door-colleague-public__meta">2 проёма · 54 900 ₽</p>
    <div class="door-colleague-public__actions">
      <button type="button" class="btn primary door-colleague-public__accept" data-testid="door-colleague-accept">Принять в кабинет</button>
    </div>
  </header>
</div>`;

describe("door colleague layout snapshots", () => {
  let browser: Browser;
  const artifactDir = mkdtempSync(path.join(tmpdir(), "door-colleague-kc7-"));

  beforeAll(async () => {
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
  });

  for (const theme of THEMES) {
    for (const vp of VIEWPORTS) {
      it(`dialog ${vp.label}px ${theme}`, async () => {
        const file = path.join(artifactDir, `colleague-dialog-${vp.label}-${theme}.html`);
        writeFileSync(file, pageHtml(dialogMarkup, theme));
        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto(`file://${file}`);
        const dialog = page.locator('[data-testid="door-colleague-offer-dialog"]');
        const box = await dialog.boundingBox();
        expect(box?.width ?? 0).toBeLessThanOrEqual(vp.width + 2);
        expect(await page.getByText("Передать коллеге").count()).toBe(1);
        await page.close();
      });

      it(`public ${vp.label}px ${theme}`, async () => {
        const file = path.join(artifactDir, `colleague-public-${vp.label}-${theme}.html`);
        writeFileSync(file, pageHtml(publicMarkup, theme));
        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto(`file://${file}`);
        const root = page.locator('[data-testid="door-colleague-public-page"]');
        const box = await root.boundingBox();
        expect(box?.width ?? 0).toBeLessThanOrEqual(vp.width + 2);
        const scrollW = await page.evaluate(() => document.documentElement.scrollWidth);
        expect(scrollW).toBeLessThanOrEqual(vp.width + 2);
        await page.close();
      });
    }
  }
});