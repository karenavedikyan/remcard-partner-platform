// @vitest-environment node
/**
 * Playwright layout: блок «Что видит», окно «Доступ», закрытые панели @ 390 / 1386, light/dark.
 */
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { tmpdir } from "node:os";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { chromium, type Browser } from "playwright";
import { RepairProjectSeesFieldset } from "@/components/repair-projects/team/RepairProjectSeesFieldset";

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
<body class="rt-scope"><div style="padding:16px;max-width:640px">${body}</div></body></html>`;
}

function writeFixture(name: string, html: string): string {
  const dir = mkdtempSync(path.join(tmpdir(), "rt-sees-"));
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

const assignFormBody = () => {
  const sees = renderToStaticMarkup(
    createElement(RepairProjectSeesFieldset, {
      value: { customer: true, amount: false },
      onChange: () => {},
    }),
  );
  return `<form class="stack rt-dialog rt-assign" data-testid="rt-assign-form">
    <fieldset class="rt-assign-block"><legend>Кому</legend><div class="rt-who-list"></div></fieldset>
    ${sees}
    <p class="rt-assign-note">Заметка</p>
  </form>`;
};

const seesDialogBody = () => {
  const sees = renderToStaticMarkup(
    createElement(RepairProjectSeesFieldset, {
      value: { customer: false, amount: true },
      onChange: () => {},
    }),
  );
  return `<form class="stack rt-dialog rt-assign" data-testid="rt-sees-form">
    ${sees}
    <p class="rt-assign-note">Действует только в этом проекте.</p>
  </form>`;
};

const closedPanels = `<section class="panel stack" data-testid="rt-cust-closed"><h3>Заказчик</h3><p class="muted">Данные заказчика ведущий вам не открыл.</p></section>
<section class="panel stack" data-testid="rt-pay-closed"><h3>Моя оплата</h3><p class="muted">Сумму за работу ведущий вам не открыл.</p></section>`;

describe("repair projects member sees layout", () => {
  let browser: Browser;

  beforeAll(async () => {
    const dom = new JSDOM("<!doctype html><html><body></body></html>");
    vi.stubGlobal("document", dom.window.document);
    vi.stubGlobal("window", dom.window);
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
  });

  for (const theme of ["light", "dark"] as const) {
    for (const vp of VIEWPORTS) {
      it(`assign sees block ${vp.label}px ${theme}`, async () => {
        const file = writeFixture(`assign-${theme}-${vp.label}`, buildHtml(assignFormBody(), theme));
        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: 900 });
        await page.goto(`file://${file}`);
        expect(await page.getByTestId("rt-sees").count()).toBe(1);
        const box = await page.getByTestId("rt-sees").boundingBox();
        expect(box).toBeTruthy();
        expect((box!.width ?? 0) + (box!.x ?? 0)).toBeLessThanOrEqual(vp.width + 2);
        await assertNoOverflow(page);
        await page.close();
      });

      it(`access dialog ${vp.label}px ${theme}`, async () => {
        const file = writeFixture(`sees-${theme}-${vp.label}`, buildHtml(seesDialogBody(), theme));
        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: 900 });
        await page.goto(`file://${file}`);
        expect(await page.getByTestId("rt-sees-form").count()).toBe(1);
        await assertNoOverflow(page);
        await page.close();
      });

      it(`closed panels ${vp.label}px ${theme}`, async () => {
        const file = writeFixture(`closed-${theme}-${vp.label}`, buildHtml(closedPanels, theme));
        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: 900 });
        await page.goto(`file://${file}`);
        expect(await page.getByTestId("rt-cust-closed").count()).toBe(1);
        expect(await page.getByTestId("rt-pay-closed").count()).toBe(1);
        await assertNoOverflow(page);
        await page.close();
      });
    }
  }
});