// @vitest-environment node
/**
 * Playwright: знаки «кто делает этап» на карте @ 390 / 1386, light/dark.
 */
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser } from "playwright";
import { RepairProjectRouteMap } from "@/components/repair-projects/detail/RepairProjectRouteMap";
import {
  DETAIL_FIXTURE_OWN_SHARED,
  NAVIGATOR_FIXTURE_ROUTE_MAP,
} from "@/lib/repair-projects/detail-fixtures";

const VIEWPORTS = [
  { width: 390, label: "390" },
  { width: 1386, label: "1386" },
] as const;

const RT_CSS = readFileSync(
  path.join(process.cwd(), "src/components/repair-projects/repair-projects.global.css"),
  "utf8",
);
const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");

function buildHtml(body: string, theme: "light" | "dark"): string {
  const themeAttr = theme === "dark" ? ' data-theme="dark"' : "";
  return `<!DOCTYPE html><html lang="ru"${themeAttr}><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${RT_CSS}</style></head>
<body class="rt-scope"><div class="rt-section" style="padding:16px">${body}</div></body></html>`;
}

function writeFixture(name: string, html: string): string {
  const dir = mkdtempSync(path.join(tmpdir(), "rt-own-"));
  const file = path.join(dir, `${name}.html`);
  writeFileSync(file, html, "utf8");
  return file;
}

async function assertNoOverflow(page: import("playwright").Page) {
  const metrics = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    inner: window.innerWidth,
  }));
  expect(metrics.doc).toBeLessThanOrEqual(metrics.inner + 2);
}

describe("repair project ownership layout", () => {
  let browser: Browser;

  beforeAll(async () => {
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
  });

  const body = renderToStaticMarkup(
    createElement(RepairProjectRouteMap, {
      r: DETAIL_FIXTURE_OWN_SHARED.r,
      viewer: DETAIL_FIXTURE_OWN_SHARED.viewer,
      navigator: NAVIGATOR_FIXTURE_ROUTE_MAP,
    }),
  );

  for (const theme of ["light", "dark"] as const) {
    for (const vp of VIEWPORTS) {
      it(`route map own tags ${vp.label}px ${theme}`, async () => {
        const file = writeFixture(`own-${vp.label}-${theme}`, buildHtml(body, theme));
        const page = await browser.newPage({ viewport: { width: vp.width, height: 900 } });
        await page.goto(`file://${file}`);
        await assertNoOverflow(page);
        const teamPart = page.locator('[data-testid="rt-track-who"][data-own="mix"] i').first();
        expect(await teamPart.count()).toBe(1);
        const color = await teamPart.evaluate((el) => getComputedStyle(el).color);
        const teamRgb = await page.evaluate(() => {
          const section = document.querySelector(".rt-section");
          if (!section) return "";
          const probe = document.createElement("span");
          probe.style.color = "var(--team)";
          section.appendChild(probe);
          const rgb = getComputedStyle(probe).color;
          probe.remove();
          return rgb;
        });
        expect(color).toBe(teamRgb);
        await page.close();
      });
    }
  }
});