/**
 * @vitest-environment jsdom
 * Playwright: З-4 — заявка продавцу и панель «Закупка» @ 390 / 1386.
 */
import "./door-calculator-vitest-mocks";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser } from "playwright";
import { newOpening } from "@/lib/doorCalculator/calc";
import { buildDoorSellerRequestOfferPayload } from "@/lib/doorCalculator/door-seller-request-offer";
import { encodeOfferPayload } from "@/lib/doorCalculator/offer";

const VIEWPORTS = [
  { width: 390, height: 844, label: "390" },
  { width: 1386, height: 900, label: "1386" },
] as const;

const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");
const WIZARD_CSS = readFileSync(
  path.join(process.cwd(), "src/components/doorCalculator/door-wizard.css"),
  "utf8",
);
const OFFER_CSS = readFileSync(
  path.join(process.cwd(), "src/components/doorCalculator/door-offer.css"),
  "utf8",
);

function resolveArtifactDir(): string {
  const fromEnv = process.env.DOOR_CALC_Z4_SNAP_DIR?.trim();
  if (fromEnv) {
    mkdirSync(fromEnv, { recursive: true });
    return fromEnv;
  }
  return mkdtempSync(path.join(os.tmpdir(), "door-calc-z4-layout-"));
}

function cabinetOfferHtml(inner: string): string {
  const shellCss = `
.cabinet-shell{display:grid;grid-template-columns:var(--sidebar-width,14.875rem) minmax(0,1fr);min-width:0;min-height:100vh}
.cabinet-nav{background:var(--surface);border-right:1px solid var(--line);padding:1rem;font-weight:800}
.cabinet-main{min-width:0;position:relative;display:flex;flex-direction:column}
.cabinet-topbar{
  position:fixed;left:var(--sidebar-width,14.875rem);right:0;top:0;z-index:10;
  min-height:var(--topbar-height,4.75rem);box-sizing:border-box;
  display:flex;align-items:center;padding:0 1.625rem;font-weight:800;
  background:var(--surface);border-bottom:1px solid var(--line);
}`;
  return `<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${OFFER_CSS}</style><style>${shellCss}</style></head>
<body><div class="cabinet-shell"><aside class="cabinet-nav">Меню</aside>
<div class="cabinet-main"><header class="cabinet-topbar" data-testid="cabinet-topbar">Шапка</header>
<div class="cabinet-offer-host">${inner}</div></div></div></body></html>`;
}

function buyBarHtml(): string {
  return `<div class="door-wizard ctx-lk embedded-in-cabinet">
  <div id="bar">
    <div class="bar">
      <div class="bar__in bar__in--buy" data-testid="door-bar-buy">
        <button type="button" class="btn btn--ghost btn--lg bar__back" aria-label="Назад">
          <svg class="i" width="20" height="20" viewBox="0 0 24 24" aria-hidden><path d="m15 18-6-6 6-6" fill="none" stroke="currentColor" stroke-width="2"/></svg>
          <span>Назад</span>
        </button>
        <div class="bar__buy-sum" data-testid="door-purchase-bar-summary">
          <strong data-testid="door-purchase-total">Закупка итого: 12 340 ₽</strong>
          <span data-testid="door-purchase-pos-count">4 позиции</span>
        </div>
        <button type="button" class="btn btn--primary btn--lg bar__next bar__buy" data-testid="door-purchase-seller-open">
          <span>Заявка продавцу</span>
        </button>
      </div>
    </div>
  </div>
</div>`;
}

function rectsOverlap(
  a: { left: number; right: number; top: number; bottom: number },
  b: { left: number; right: number; top: number; bottom: number },
): boolean {
  return a.left < b.right - 0.5 && a.right > b.left + 0.5 && a.top < b.bottom - 0.5 && a.bottom > b.top + 0.5;
}

function sellerOfferInnerMarkup(): string {
  const payload = buildDoorSellerRequestOfferPayload({
    openings: [{ ...newOpening(1), w: "900", h: "2100", depth: "250", room: "Спальня" }],
    model: {
      id: "i1",
      name: "Скандинавия",
      maker: "Т",
      price: 9800,
      blades: [{ w: 800, from: 851, to: 940 }],
      section: "inter",
    },
    prices: { blade: 9800, box: 1200 },
    discount: 0,
    shareDobor: true,
    obj: { client: "Клиент", phone: "+7", address: "Москва" },
    accessoryPicks: {},
    doorsAndInstallGoods: true,
    installOnly: false,
    rateItems: [],
    servicesInput: null,
    seller: "Оптовик",
    hideMe: false,
    quoteId: "dq-layout",
    showCustomerInDoc: true,
    showPartnerInDoc: true,
    purchaseLines: [{ k: "box", name: "Короб", qty: 2, unit: "шт", est: 100 }],
  });
  const hash = encodeOfferPayload(payload);
  return `<div class="door-offer ctx-lk" data-testid="door-offer-page">
  <div class="screen screen--seller" data-testid="door-seller-request-doc">
    <div class="screen__bar">
      <a href="#" class="back">← К калькулятору</a>
      <button type="button" class="btn" id="print">Сохранить как PDF</button>
    </div>
  </div>
  <main>
    <div class="page-scale">
      <article class="page">
        <h1>Заявка продавцу</h1>
        <div class="meta">от 01.01.2026</div>
        <h3>Проёмы</h3>
        <table class="openings-table"><tbody><tr><td>1</td><td><b>Спальня</b></td><td>900×2100</td><td>короб</td></tr></tbody></table>
        <div class="openings-cards" aria-label="Проёмы"><article class="opening-card"><b>Спальня</b></article></div>
      </article>
    </div>
  </main>
  <script>window.location.hash=${JSON.stringify(hash)};</script>
</div>`;
}

describe("door calculator Z-4 seller layout (playwright)", () => {
  let browser: Browser;
  const artifactDir = resolveArtifactDir();

  beforeAll(async () => {
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser.close();
    if (!process.env.DOOR_CALC_Z4_SNAP_DIR?.trim()) {
      rmSync(artifactDir, { recursive: true, force: true });
    }
  });

  for (const vp of VIEWPORTS) {
    it(`seller request sheet visible at ${vp.label}px`, async () => {
      const file = path.join(artifactDir, `z4-seller-offer-${vp.label}.html`);
      writeFileSync(file, cabinetOfferHtml(sellerOfferInnerMarkup()));

      const page = await browser.newPage();
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto(`file://${file}`);

      const metrics = await page.evaluate(() => {
        const article = document.querySelector<HTMLElement>(".door-offer .page");
        const main = document.querySelector<HTMLElement>(".door-offer main");
        const table = document.querySelector<HTMLElement>(".door-offer .openings-table");
        const cards = document.querySelector<HTMLElement>(".door-offer .openings-cards");
        if (!article || !main) return null;
        const a = article.getBoundingClientRect();
        const tableVis =
          table && table.getBoundingClientRect().width > 0 && table.getBoundingClientRect().height > 0;
        const cardsVis =
          cards &&
          window.getComputedStyle(cards).display !== "none" &&
          cards.getBoundingClientRect().height > 0;
        return {
          articleW: a.width,
          articleH: a.height,
          mainOutsideScreen: !main.closest(".screen"),
          openingsVisible: Boolean(tableVis || cardsVis),
        };
      });

      expect(metrics).toBeTruthy();
      if (!metrics) throw new Error("layout metrics missing");
      expect(metrics.articleW).toBeGreaterThan(0);
      expect(metrics.articleH).toBeGreaterThan(0);
      expect(metrics.mainOutsideScreen).toBe(true);
      expect(metrics.openingsVisible).toBe(true);
      await page.close();
    });

    it(`buy bar back does not overlap total at ${vp.label}px`, async () => {
      const file = path.join(artifactDir, `z4-buy-bar-${vp.label}.html`);
      writeFileSync(
        file,
        `<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${WIZARD_CSS}</style></head>
<body style="margin:0">${buyBarHtml()}</body></html>`,
      );

      const page = await browser.newPage();
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto(`file://${file}`);

      const layout = await page.evaluate(() => {
        const back = document.querySelector<HTMLElement>(".bar__in--buy .bar__back");
        const sum = document.querySelector<HTMLElement>(".bar__buy-sum");
        if (!back || !sum) return null;
        const b = back.getBoundingClientRect();
        const s = sum.getBoundingClientRect();
        return { back: b, sum: s, inner: window.innerWidth };
      });
      expect(layout).toBeTruthy();
      if (!layout) throw new Error("buy bar missing");
      expect(rectsOverlap(layout.back, layout.sum)).toBe(false);
      expect(layout.sum.left).toBeGreaterThanOrEqual(layout.back.right - 2);
      expect(layout.sum.right).toBeLessThanOrEqual(layout.inner + 1);
      await page.close();
    });
  }
});