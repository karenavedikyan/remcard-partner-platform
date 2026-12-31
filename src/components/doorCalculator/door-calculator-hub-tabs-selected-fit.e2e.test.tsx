/**
 * @vitest-environment jsdom
 * tp: выбранная вкладка калькулятора на телефоне — видна целиком после счётчиков.
 */
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser } from "playwright";
import { DOOR_CALCULATOR_HUB_TABS_EDGE_GAP_PX } from "./doorCalculatorHubTabsFit";

const ACTIVE_TABS = ["buys", "tasks", "stats"] as const;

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

function hubTabsHtml(active: string, withCounts: boolean): string {
  const count = (n: number) => (withCounts ? `<em class="cd-n">${n}</em>` : "");
  const on = (id: string) => (id === active ? " is-on" : "");
  return `<div class="door-wizard ctx-lk embedded-in-cabinet"><div class="page"><div class="page__in">
  <div class="or-tabs or-tabs--hub ch-tabs" role="tablist" aria-label="Калькулятор дверей">
    <button type="button" class="or-tab${on("calc")}" data-testid="ch-tab-calc">Расчёт</button>
    <button type="button" class="or-tab${on("quotes")}" data-testid="ch-tab-quotes">Просчёты${count(2)}</button>
    <button type="button" class="or-tab${on("orders")}" data-testid="ch-tab-orders">Заказы${count(1)}</button>
    <button type="button" class="or-tab${on("buys")}" data-testid="ch-tab-buys">Закупки${count(3)}</button>
    <button type="button" class="or-tab${on("tasks")}" data-testid="ch-tab-tasks">Задания${count(1)}</button>
    <button type="button" class="or-tab${on("stats")}" data-testid="ch-tab-stats">Сводка</button>
  </div>
</div></div></div>`;
}

function pageHtml(theme: "light" | "dark", active: string): string {
  return `<!DOCTYPE html><html lang="ru" data-theme="${theme}"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${WIZARD_CSS}</style>
<style>body{margin:0;padding:12px;box-sizing:border-box}</style></head>
<body>${hubTabsHtml(active, false)}</body></html>`;
}

function artifactDir(): string {
  const fromEnv = process.env.DOOR_CALC_HUB_TABS_SNAP_DIR?.trim();
  if (fromEnv) {
    mkdirSync(fromEnv, { recursive: true });
    return fromEnv;
  }
  return mkdtempSync(path.join(os.tmpdir(), "door-calc-hub-tabs-fit-"));
}

describe("door calculator hub tabs selected fit (tp)", () => {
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
    for (const active of ACTIVE_TABS) {
      for (const vp of VIEWPORTS) {
        it(`${vp.label}px ${theme} ?tab=${active}: selected tab visible after delayed counts`, async () => {
          const page = await browser.newPage();
          await page.setViewportSize({ width: vp.width, height: vp.height });
          await page.setContent(pageHtml(theme, active));

          await page.evaluate((gap) => {
            const edge = (el: HTMLElement) => {
              const rest = el.scrollWidth - el.clientWidth - el.scrollLeft;
              el.dataset.more = rest > 4 ? "1" : "0";
              el.dataset.less = el.scrollLeft > 4 ? "1" : "0";
            };
            const fit = (el: HTMLElement) => {
              const on = el.querySelector<HTMLElement>(".or-tab.is-on");
              if (on && el.scrollWidth > el.clientWidth) {
                const a = on.getBoundingClientRect();
                const b = el.getBoundingClientRect();
                if (a.left < b.left + gap) el.scrollLeft += a.left - b.left - gap;
                else if (a.right > b.right - gap) el.scrollLeft += a.right - b.right + gap;
              }
              edge(el);
            };

            const list = document.querySelector<HTMLElement>(".or-tabs--hub");
            if (!list) return;
            fit(list);

            window.setTimeout(() => {
              const specs: Array<[string, number]> = [
                ["ch-tab-quotes", 2],
                ["ch-tab-orders", 1],
                ["ch-tab-buys", 3],
                ["ch-tab-tasks", 1],
              ];
              for (const [testId, n] of specs) {
                const btn = list.querySelector<HTMLElement>(`[data-testid="${testId}"]`);
                if (!btn) continue;
                const label = btn.childNodes[0]?.textContent?.trim() ?? "";
                btn.innerHTML = `${label}<em class="cd-n">${n}</em>`;
              }
              fit(list);
            }, 80);
          }, DOOR_CALCULATOR_HUB_TABS_EDGE_GAP_PX);

          await page.waitForTimeout(200);

          const metrics = await page.evaluate(() => {
            const list = document.querySelector<HTMLElement>(".or-tabs--hub");
            const on = list?.querySelector<HTMLElement>(".or-tab.is-on");
            const tabs = list ? [...list.querySelectorAll<HTMLElement>(".or-tab")] : [];
            const tops = tabs.map((t) => t.offsetTop);
            if (!list || !on) {
              return { ok: false, singleRow: false, docWidth: 0, viewWidth: 0, tablistWidth: 0 };
            }
            const a = on.getBoundingClientRect();
            const b = list.getBoundingClientRect();
            return {
              ok: a.left >= b.left - 0.5 && a.right <= b.right + 0.5,
              singleRow: tops.length > 0 && new Set(tops).size === 1,
              docWidth: document.documentElement.scrollWidth,
              viewWidth: document.documentElement.clientWidth,
              tablistWidth: list.scrollWidth,
            };
          });

          expect(metrics.singleRow).toBe(true);
          expect(metrics.ok).toBe(true);
          expect(metrics.docWidth).toBeLessThanOrEqual(metrics.viewWidth + 1);
          if (vp.width >= 1386) {
            expect(metrics.tablistWidth).toBeLessThanOrEqual(metrics.viewWidth + 1);
          }
          await page.screenshot({
            path: path.join(outDir, `hub-tabs-fit-${active}-${vp.label}-${theme}.png`),
            fullPage: true,
          });
          await page.close();
        });
      }
    }
  }
});