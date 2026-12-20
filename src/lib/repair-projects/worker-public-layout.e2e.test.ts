// @vitest-environment node
/**
 * Playwright layout: страница мастера /w — wait и work+opened @ 390 / 1386, light/dark.
 */
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser } from "playwright";
import {
  WorkerCabClaimCard,
  WorkerMovedClaimCard,
} from "@/components/repair-projects/worker/WorkerPublicNoticeCard";
import {
  WorkerOpenedCard,
  WorkerSummaryHero,
  WorkerWaitCard,
  WORKER_PUBLIC_FOOT,
} from "@/components/repair-projects/worker/RepairProjectWorkerPublicView";
import type { PublicWorkerSheet } from "@/lib/repair-projects/worker-types";

const workSummarySheet = JSON.parse(
  readFileSync(
    path.join(import.meta.dirname, "fixtures/worker-sheet.snapshot.json"),
    "utf8",
  ),
).sheet as PublicWorkerSheet;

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
<body class="rt-scope"><div class="rt-worker-public rt-scope">${body}
<footer class="rt-public-foot">${WORKER_PUBLIC_FOOT}</footer></div></body></html>`;
}

function writeFixture(name: string, html: string): string {
  const dir = mkdtempSync(path.join(tmpdir(), "rt-mw-"));
  const file = path.join(dir, `${name}.html`);
  writeFileSync(file, html, "utf8");
  return file;
}

const waitBody = `<div class="pj-head"><h1>Мои задачи</h1></div>${renderToStaticMarkup(
  createElement(WorkerWaitCard, { leadName: "Игорь Волков" }),
)}`;

const cabBody = `<div class="pj-head"><h1>Мои задачи</h1><p class="muted">intro</p></div>
${renderToStaticMarkup(
  createElement(WorkerCabClaimCard, {
    displayName: "Сергей Власов",
    busy: false,
    error: "",
    onClaim: () => {},
  }),
)}
<section class="pj-card" data-testid="pj-summary"><div class="pj-hero"><h2>Тест</h2></div></section>`;

const movedBody = `<div class="pj-head"><h1>Мои задачи</h1></div>
${renderToStaticMarkup(createElement(WorkerMovedClaimCard, { onStay: () => {} }))}`;

const cabErrorBody = `<div class="pj-head"><h1>Мои задачи</h1></div>
${renderToStaticMarkup(
  createElement(WorkerCabClaimCard, {
    displayName: "Сергей Власов",
    busy: false,
    error: "Ссылка уже привязана другому исполнителю",
    onClaim: () => {},
  }),
)}
<section class="pj-card" data-testid="pj-summary"><div class="pj-hero"><h2>Тест</h2></div></section>`;

const workSummaryAddressBody = `<div class="pj-head"><h1>Мои задачи</h1><p class="muted">intro</p></div>
<section class="pj-card" data-testid="pj-summary">${renderToStaticMarkup(
  createElement(WorkerSummaryHero, { sheet: workSummarySheet, percent: 40 }),
)}</section>
<section class="pj-card" data-testid="mw-tasks"><h2>Задачи</h2></section>`;

const workOpenedBody = `<div class="pj-head"><h1>Мои задачи</h1><p class="muted">intro</p></div>
<section class="pj-card" data-testid="pj-summary"><div class="pj-hero"><h2>Тест</h2></div></section>
${renderToStaticMarkup(
  createElement(WorkerOpenedCard, {
    opened: {
      customer: {
        title: "Семён Рогов",
        phone: "79182001122",
      },
      amount: { assigned: 58000, by: "Игорь Волков" },
    },
  }),
)}
<section class="pj-card" data-testid="mw-tasks"><h2>Задачи</h2></section>`;

async function assertNoHorizontalScroll(page: import("playwright").Page) {
  const metrics = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    inner: window.innerWidth,
    delta: document.documentElement.scrollWidth - window.innerWidth,
  }));
  expect(metrics.delta).toBe(0);
  return metrics;
}

describe("repair projects worker public layout", () => {
  let browser: Browser;

  beforeAll(async () => {
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
  });

  for (const theme of ["light", "dark"] as const) {
    for (const vp of VIEWPORTS) {
      it(`wait ${vp.label}px ${theme}`, async () => {
        const file = writeFixture(`wait-${theme}-${vp.label}`, buildHtml(waitBody, theme));
        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: 900 });
        await page.goto(`file://${file}`);
        expect(await page.getByTestId("mw-wait").count()).toBe(1);
        await assertNoHorizontalScroll(page);
        await page.close();
      });

      it(`cab claim ${vp.label}px ${theme}`, async () => {
        const file = writeFixture(`cab-${theme}-${vp.label}`, buildHtml(cabBody, theme));
        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: 900 });
        await page.goto(`file://${file}`);
        expect(await page.getByTestId("mw-cab").count()).toBe(1);
        const metrics = await assertNoHorizontalScroll(page);
        expect(metrics.delta).toBe(0);
        await page.close();
      });

      it(`moved claim ${vp.label}px ${theme}`, async () => {
        const file = writeFixture(`moved-${theme}-${vp.label}`, buildHtml(movedBody, theme));
        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: 900 });
        await page.goto(`file://${file}`);
        expect(await page.getByTestId("mw-moved").count()).toBe(1);
        await assertNoHorizontalScroll(page);
        await page.close();
      });

      it(`claim error ${vp.label}px ${theme}`, async () => {
        const file = writeFixture(`cab-err-${theme}-${vp.label}`, buildHtml(cabErrorBody, theme));
        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: 900 });
        await page.goto(`file://${file}`);
        expect(await page.getByTestId("mw-claim-err").count()).toBe(1);
        await assertNoHorizontalScroll(page);
        await page.close();
      });

      it(`work summary address ${vp.label}px ${theme}`, async () => {
        const file = writeFixture(`addr-${theme}-${vp.label}`, buildHtml(workSummaryAddressBody, theme));
        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: 900 });
        await page.goto(`file://${file}`);
        expect(await page.getByTestId("pj-summary").count()).toBe(1);
        expect(await page.getByTestId("mw-addr").count()).toBe(1);
        expect(await page.getByText(/Адрес: Краснодар, ЖК «Аврора»/).count()).toBe(1);
        const stage = await page.locator('[data-testid="pj-summary"] .pj-hero > div > small').first();
        const addr = page.getByTestId("mw-addr");
        const stageBox = await stage.boundingBox();
        const addrBox = await addr.boundingBox();
        expect(stageBox).toBeTruthy();
        expect(addrBox).toBeTruthy();
        expect((stageBox!.y ?? 0) + (stageBox!.height ?? 0)).toBeLessThanOrEqual((addrBox!.y ?? 0) + 2);
        await assertNoHorizontalScroll(page);
        await page.close();
      });

      it(`work opened ${vp.label}px ${theme}`, async () => {
        const file = writeFixture(`open-${theme}-${vp.label}`, buildHtml(workOpenedBody, theme));
        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: 900 });
        await page.goto(`file://${file}`);
        expect(await page.getByTestId("mw-open").count()).toBe(1);
        expect(await page.getByTestId("mw-cust").count()).toBe(1);
        expect(await page.getByTestId("mw-sum").count()).toBe(1);
        await assertNoHorizontalScroll(page);
        const custBox = await page.getByTestId("mw-cust").boundingBox();
        const sumBox = await page.getByTestId("mw-sum").boundingBox();
        expect(custBox).toBeTruthy();
        expect(sumBox).toBeTruthy();
        expect((custBox!.y ?? 0) + (custBox!.height ?? 0)).toBeLessThanOrEqual(
          (sumBox!.y ?? 0) + 2,
        );
        await page.close();
      });
    }
  }
});