// @vitest-environment node
/**
 * Playwright: шаг 3 «Модель» — каталог есть, пуст, ошибка @ 390 / 1386, light/dark.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser } from "playwright";

const VIEWPORTS = [
  { width: 390, height: 844, label: "390" },
  { width: 1386, height: 719, label: "1386" },
] as const;

const THEMES = ["light", "dark"] as const;

const wizardCss = readFileSync(
  path.join(process.cwd(), "src/components/doorCalculator/door-wizard.css"),
  "utf8",
);
const globalsCss = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");

const outDir = path.join(process.cwd(), "artifacts/door-calculator-partner-catalog/out");

type Scenario = "models" | "empty" | "error";

function buildHtml(scenario: Scenario, theme: "light" | "dark"): string {
  const themeAttr = theme === "dark" ? ' data-theme="dark"' : "";
  const grid =
    scenario === "models"
      ? `<motion-grid>
    <button type="button" class="mcard"><span class="mcard__pic"><img class="mdoor-photo" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='80'%3E%3Crect fill='%23ccc' width='40' height='80'/%3E%3C/svg%3E" alt=""></span><b>Скандинавия</b><small>Тандор</small><span class="mcard__p">от 9 800 ₽</span></button>
  </motion-grid>`.replace(/motion-grid/g, "div class=\"mgrid\"")
      : "";
  const flash =
    scenario === "error"
      ? '<div class="flash flash--warn" role="alert"><span>Сбой сети</span><button type="button" class="btn btn--ghost btn--sm">Повторить</button></div>'
      : "";
  const lead =
    scenario === "empty"
      ? "Каталог пока пуст — введите модель и цены вручную."
      : scenario === "error"
        ? "Каталог пока пуст — введите модель и цены вручную."
        : "Выберите дверь из каталога или внесите свою модель и цены вручную.";

  return `<!DOCTYPE html><html lang="ru"${themeAttr}><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${globalsCss}</style><style>${wizardCss}</style></head>
<body><div class="door-wizard ctx-lk embedded-in-cabinet" data-testid="door-calculator-wizard">
<div class="page"><div class="page__in">
<section class="scr">
<span class="eyebrow">Шаг 3 из 4 · Модель</span>
<h1>Какая модель?</h1>
<p class="lead">${lead}</p>
${flash}
<div class="mgrid">
<button type="button" class="mcard mcard--own"><span class="mcard__pic"></span><b>Вне каталога</b><small>Своя модель и цены вручную</small></button>
${grid}
</div>
</section>
</div></div></div></body></html>`;
}

describe("door calculator step 3 catalog layout", () => {
  let browser: Browser;

  beforeAll(async () => {
    mkdirSync(outDir, { recursive: true });
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
  });

  for (const scenario of ["models", "empty", "error"] as const) {
    for (const theme of THEMES) {
      for (const vp of VIEWPORTS) {
        it(`${scenario} ${vp.label}px ${theme}`, async () => {
          const file = path.join(outDir, `step3-${scenario}-${vp.label}-${theme}.html`);
          writeFileSync(file, buildHtml(scenario, theme), "utf8");
          const page = await browser.newPage();
          await page.setViewportSize({ width: vp.width, height: vp.height });
          await page.goto(`file://${file}`);
          const shot = path.join(outDir, `step3-${scenario}-${vp.label}-${theme}.png`);
          await page.screenshot({ path: shot, fullPage: false });
          const overflow = await page.evaluate(() => ({
            doc: document.documentElement.scrollWidth,
            inner: window.innerWidth,
          }));
          expect(overflow.doc).toBeLessThanOrEqual(overflow.inner + 2);
          if (scenario === "error") {
            expect(await page.getByRole("button", { name: "Повторить" }).count()).toBe(1);
          }
          if (scenario === "models") {
            expect(await page.locator(".mdoor-photo").count()).toBe(1);
          }
          await page.close();
        });
      }
    }
  }
});