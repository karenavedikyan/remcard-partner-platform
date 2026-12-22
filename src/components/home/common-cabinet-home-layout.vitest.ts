// @vitest-environment node
/**
 * Playwright: плитки общего кабинета — 390 / 1386, светлая и ночная тема.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser } from "playwright";
import { STORE_DESKTOP_NAV } from "@/lib/business-nav/sections";
import { buildLeadHomeSections } from "@/lib/business-home/lead-home-model";
import { BusinessLeadHomeSection } from "@/components/home/BusinessLeadHomeSection";
import leadCssModule from "@/components/home/BusinessLeadHome.module.css";

const VIEWPORTS = [
  { width: 390, label: "390" },
  { width: 1386, label: "1386" },
] as const;

const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");
const LEAD_CSS_PATH = path.join(process.cwd(), "src/components/home/BusinessLeadHome.module.css");

function moduleCssWithHashes(fileCss: string, mod: Record<string, string>): string {
  const map: Record<string, string> = {};
  for (const match of fileCss.matchAll(/\.([A-Za-z][\w]*)/g)) {
    const local = match[1]!;
    const hashed = mod[local];
    if (typeof hashed === "string") map[local] = hashed;
  }
  let out = fileCss;
  for (const key of Object.keys(map).sort((a, b) => b.length - a.length)) {
    out = out.replaceAll(`.${key}`, `.${map[key]}`);
  }
  return out;
}

const LEAD_SCOPE_CSS = moduleCssWithHashes(
  readFileSync(LEAD_CSS_PATH, "utf8"),
  leadCssModule as Record<string, string>,
);

function htmlShell(body: string, theme: "light" | "dark") {
  return `<!doctype html><html lang="ru" data-theme="${theme}"><head><meta charset="utf-8"><style>
${GLOBALS_CSS}
${LEAD_SCOPE_CSS}
html,body{margin:0;min-height:100%;background:var(--bg,#f6f5f3);padding:16px}
</style></head><body>${body}</body></html>`;
}

describe("common cabinet lead home layout", () => {
  let browser: Browser;

  beforeAll(async () => {
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
  });

  it("renders ld-home without horizontal overflow at 390/1386 light and dark", async () => {
    const { tiles, rest } = buildLeadHomeSections({
      partnerType: "STORE",
      visibleNav: STORE_DESKTOP_NAV,
      metricsPrimary: { state: "ok", value: 4 },
      tileMetrics: {
        activeProjects: null,
        catalogPositions: 120,
        appeals: [],
        appealsListComplete: true,
        materialRequestsNewCount: null,
        siteClientLeadsNewCount: null,
      },
    });
    const body = renderToStaticMarkup(
      createElement(BusinessLeadHomeSection, { tiles, rest }),
    );
    for (const theme of ["light", "dark"] as const) {
      for (const vp of VIEWPORTS) {
        const page = await browser.newPage({ viewport: { width: vp.width, height: 900 } });
        await page.setContent(htmlShell(body, theme));
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(overflow).toBeLessThanOrEqual(1);
        expect(await page.getByTestId("ld-home").count()).toBe(1);
        const calc = page.getByTestId("ld-mini-calc");
        expect(await calc.locator("span").textContent()).toContain("Калькулятор дверей");
        const calcLabelOverflow = await calc.locator("span").evaluate((el) => {
          return getComputedStyle(el).textOverflow;
        });
        expect(calcLabelOverflow).not.toBe("ellipsis");
        await page.close();
      }
    }
  });
});