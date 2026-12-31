/**
 * @vitest-environment jsdom
 * kc2: строка вкладок раздела @ 390 / 1386, светлая и тёмная тема.
 */
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser } from "playwright";

const VIEWPORTS = [
  { width: 390, height: 844, label: "390" },
  { width: 430, height: 932, label: "430" },
  { width: 440, height: 956, label: "440" },
  { width: 1386, height: 900, label: "1386" },
] as const;

const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");
const WIZARD_CSS = readFileSync(
  path.join(process.cwd(), "src/components/doorCalculator/door-wizard.css"),
  "utf8",
);

function hubTabsHtml(): string {
  return `<div class="door-wizard ctx-lk embedded-in-cabinet" data-testid="door-calculator-wizard">
  <div class="page"><div class="page__in">
    <div class="or-tabs or-tabs--hub ch-tabs" role="tablist" aria-label="Калькулятор дверей">
      <button type="button" class="or-tab is-on" data-testid="ch-tab-calc">Расчёт</button>
      <button type="button" class="or-tab" data-testid="ch-tab-quotes">Просчёты<em class="cd-n">2</em></button>
      <button type="button" class="or-tab" data-testid="ch-tab-orders">Заказы<em class="cd-n">1</em></button>
      <button type="button" class="or-tab" data-testid="ch-tab-buys">Закупки<em class="cd-n">3</em></button>
      <button type="button" class="or-tab" data-testid="ch-tab-tasks">Задания<em class="cd-n">1</em></button>
      <button type="button" class="or-tab" data-testid="ch-tab-stats">Сводка</button>
    </div>
  </div></div></div>`;
}

function pageHtml(theme: "light" | "dark"): string {
  return `<!DOCTYPE html><html lang="ru" data-theme="${theme}"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${WIZARD_CSS}</style>
<style>body{margin:0;padding:12px;box-sizing:border-box}</style></head>
<body>${hubTabsHtml()}</body></html>`;
}

function artifactDir(): string {
  const fromEnv = process.env.DOOR_CALC_HUB_TABS_SNAP_DIR?.trim();
  if (fromEnv) {
    mkdirSync(fromEnv, { recursive: true });
    return fromEnv;
  }
  return mkdtempSync(path.join(os.tmpdir(), "door-calc-hub-tabs-"));
}

describe("door calculator hub tabs layout (kc2)", () => {
  let browser: Browser;
  const outDir = artifactDir();

  beforeAll(async () => {
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
    if (!process.env.DOOR_CALC_HUB_TABS_SNAP_DIR?.trim()) {
      rmSync(outDir, { recursive: true, force: true });
    }
  });

  for (const theme of ["light", "dark"] as const) {
    for (const vp of VIEWPORTS) {
      it(`${vp.label}px ${theme}: no horizontal scroll on hub tabs`, async () => {
        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.setContent(pageHtml(theme));
        const metrics = await page.evaluate(() => {
          const list = document.querySelector<HTMLElement>(".or-tabs--hub");
          const tabs = list ? [...list.querySelectorAll<HTMLElement>(".or-tab")] : [];
          const tops = tabs.map((t) => t.offsetTop);
          return {
            docWidth: document.documentElement.scrollWidth,
            viewWidth: document.documentElement.clientWidth,
            tablistWidth: list?.scrollWidth ?? 0,
            singleRow: tops.length > 0 && new Set(tops).size === 1,
          };
        });
        expect(metrics.singleRow).toBe(true);
        expect(metrics.docWidth).toBeLessThanOrEqual(metrics.viewWidth + 1);
        if (vp.width >= 1386) {
          expect(metrics.tablistWidth).toBeLessThanOrEqual(metrics.viewWidth + 1);
        }
        await page.screenshot({
          path: path.join(outDir, `hub-tabs-${vp.label}-${theme}.png`),
          fullPage: true,
        });
        await page.close();
      });
    }
  }
});