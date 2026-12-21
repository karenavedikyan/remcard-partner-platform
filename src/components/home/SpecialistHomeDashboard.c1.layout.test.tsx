// @vitest-environment node
/**
 * Playwright: блоки главной С-1 — 390 / 1386, светлая и ночная тема.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser } from "playwright";
import { CABINET_VARIANTS } from "@/lib/cabinet-variants";
import { CabinetVariantHomeHero } from "@/components/home/CabinetVariantHomeHero";

const VIEWPORTS = [
  { width: 390, label: "390" },
  { width: 1386, label: "1386" },
] as const;

const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");
const RT_CSS = readFileSync(
  path.join(process.cwd(), "src/components/repair-projects/repair-projects.global.css"),
  "utf8",
);

function htmlShell(body: string, theme: "light" | "dark") {
  return `<!doctype html><html lang="ru" data-theme="${theme}"><head><meta charset="utf-8"><style>
${GLOBALS_CSS}
${RT_CSS}
html,body{margin:0;min-height:100%}
body{background:var(--bg,#f6f5f3);padding:16px;max-width:1200px;margin-inline:auto}
</style></head><body>${body}</body></html>`;
}

/** Статичный снимок каркаса (без клиентской подгрузки). */
function staticC1FrameMarkup() {
  const variant = CABINET_VARIANTS.c1;
  return renderToStaticMarkup(
    createElement(
      "div",
      { className: "rt-section rt-home", "data-testid": "cabinet-variant-home-c1-static" },
      createElement(
        "section",
        {
          className: "panel stack rt-today",
          "data-testid": "cabinet-variant-home-today",
        },
        createElement("h2", null, "Сегодня"),
        createElement(
          "a",
          { className: "rt-action", href: "/projects/p1/stages/L1-0" },
          createElement("span", null, createElement("strong", null, "Согласовать этап")),
        ),
      ),
      createElement(
        "section",
        {
          className: "panel stack",
          "data-testid": "cabinet-variant-home-projects",
        },
        createElement("h2", null, variant.list),
        createElement(
          "a",
          { className: "rt-home-route", href: "/projects/p1" },
          createElement("strong", null, "Квартира · демо"),
        ),
      ),
    ),
  ).concat(renderToStaticMarkup(createElement(CabinetVariantHomeHero, { variant })));
}

describe("SpecialistHomeDashboard c1 layout", () => {
  let browser: Browser | null = null;

  beforeAll(async () => {
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
  });

  for (const theme of ["light", "dark"] as const) {
    for (const vp of VIEWPORTS) {
      it(`${vp.label}px · ${theme}`, async () => {
        const page = await browser!.newPage({ viewport: { width: vp.width, height: 900 } });
        await page.setContent(htmlShell(staticC1FrameMarkup(), theme), { waitUntil: "load" });
        expect(await page.locator('[data-testid="cabinet-variant-home-today"]').count()).toBe(1);
        expect(await page.locator('[data-testid="cabinet-variant-home-projects"]').count()).toBe(1);
        expect(await page.locator('[data-testid="cabinet-variant-home-main"]').count()).toBe(1);
        const overflow = await page.evaluate(() => {
          const doc = document.documentElement;
          return doc.scrollWidth > doc.clientWidth + 1;
        });
        expect(overflow).toBe(false);
        const outDir = path.join(process.cwd(), "artifacts/cabinet-home-c1-layout");
        mkdirSync(outDir, { recursive: true });
        const png = await page.screenshot({ fullPage: true });
        writeFileSync(path.join(outDir, `c1-${vp.label}-${theme}.png`), png);
        await page.close();
      });
    }
  }
});