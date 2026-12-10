/**
 * Playwright layout: список с выбором, корзина, диалог выгрузки, права, журнал @ 390 / 1386, light/dark.
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser } from "playwright";
import { RepairProjectCard } from "@/components/repair-projects/RepairProjectCard";
import { RepairProjectListSelectionBar } from "@/components/repair-projects/lifecycle/RepairProjectListSelectionBar";
import { RepairProjectLifecycleRightsPanel } from "@/components/repair-projects/lifecycle/RepairProjectLifecycleRightsPanel";

const VIEWPORTS = [
  { width: 390, label: "390" },
  { width: 1386, label: "1386" },
] as const;

const RT_CSS = readFileSync(
  path.join(process.cwd(), "src/components/repair-projects/repair-projects.global.css"),
  "utf8",
);
const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");

const demoProject = {
  id: "pr-life",
  name: "Квартира · тест жизненного цикла",
  state: "active" as const,
  scope: "whole" as const,
  viewerRole: "lead" as const,
  roleLabel: "Веду весь проект",
  leadName: null,
  customerTitle: "Тест",
  currentStage: { id: "s1", name: "Инженерия", index: 2, total: 8 },
  progress: 30,
  total: 500_000,
  totalKind: "calcs" as const,
  estimateRange: null,
  finishDate: "2027-01-01",
  finishLabel: null,
  doneAt: null,
  myMoves: 1,
  plan: 500_000,
  spent: 100_000,
  daysLeft: 5,
  deletedAt: "2026-12-03T00:00:00Z",
  archivedAt: null,
  canManage: true,
};

function buildHtml(body: string, theme: "light" | "dark"): string {
  const themeAttr = theme === "dark" ? ' data-theme="dark"' : "";
  return `<!DOCTYPE html><html lang="ru"${themeAttr}><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${RT_CSS}</style></head>
<body class="rt-scope"><div style="padding:16px">${body}</div></body></html>`;
}

function writeFixture(name: string, html: string): string {
  const dir = mkdtempSync(path.join(tmpdir(), "rt-life-"));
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

describe("repair projects lifecycle layout", () => {
  let browser: Browser;
  const files: string[] = [];

  beforeAll(async () => {
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
  });

  for (const theme of ["light", "dark"] as const) {
    for (const vp of VIEWPORTS) {
      it(`list selection ${vp.label}px ${theme}`, async () => {
        const body = renderToStaticMarkup(
          createElement(
            "div",
            { className: "rt-section" },
            createElement(RepairProjectListSelectionBar, {
              filter: "all",
              selectedCount: 1,
              shownCount: 2,
              allSelected: false,
              onToggleAll: () => {},
              onArchive: () => {},
              onTrash: () => {},
            }),
            createElement(RepairProjectCard, {
              project: demoProject,
              selectionMode: true,
              selected: true,
            }),
          ),
        );
        const file = writeFixture(`sel-${theme}-${vp.label}`, buildHtml(body, theme));
        files.push(path.dirname(file));
        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: 900 });
        await page.goto(`file://${file}`);
        expect(await page.getByTestId("rt-selbar").count()).toBe(1);
        expect(await page.getByTestId("rt-sel-pr-life").count()).toBe(1);
        await assertNoOverflow(page);
        await page.close();
      });

      it(`trash bar ${vp.label}px ${theme}`, async () => {
        const body = renderToStaticMarkup(
          createElement(
            "div",
            { className: "rt-section" },
            createElement(RepairProjectListSelectionBar, {
              filter: "trash",
              selectedCount: 1,
              shownCount: 1,
              allSelected: true,
              onToggleAll: () => {},
              onRestore: () => {},
              onPurge: () => {},
            }),
            createElement(RepairProjectCard, {
              project: demoProject,
              selectionMode: true,
              selected: true,
            }),
          ),
        );
        const file = writeFixture(`trash-${theme}-${vp.label}`, buildHtml(body, theme));
        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: 900 });
        await page.goto(`file://${file}`);
        expect(await page.getByTestId("rt-bulk-undelete").count()).toBe(1);
        expect(await page.getByTestId("rt-bulk-purge").count()).toBe(1);
        await assertNoOverflow(page);
        await page.close();
      });

      it(`export dialog ${vp.label}px ${theme}`, async () => {
        const exportBody = `<div class="rt-dialog rt-dialog-sheet" data-testid="rt-export-dialog" role="dialog">
          <header class="rt-dialog-head"><h2>Скачать проект</h2></header>
          <div class="rt-dialog-body stack rt-dialog">
            <div class="rt-picks rt-picks--2">
              <button type="button" class="rt-pick is-on" data-testid="rt-exp-ver-client"><strong>Для заказчика</strong><small>только «Показать заказчику»</small></button>
              <button type="button" class="rt-pick" data-testid="rt-exp-ver-full"><strong>Полная</strong><small>расходы и закупки</small></button>
            </div>
            <div class="rt-picks rt-picks--2">
              <button type="button" class="rt-pick is-on" data-testid="rt-exp-fmt-pdf"><strong>PDF</strong></button>
              <button type="button" class="rt-pick" data-testid="rt-exp-fmt-zip"><strong>ZIP</strong></button>
            </div>
            <div class="rt-dialog-foot"><button type="button" class="btn primary" data-testid="rt-export-go">Скачать PDF</button></div>
          </div>
        </div>`;
        const file = writeFixture(`export-${theme}-${vp.label}`, buildHtml(exportBody, theme));
        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: 900 });
        await page.goto(`file://${file}`);
        expect(await page.getByTestId("rt-export-dialog").count()).toBe(1);
        expect(await page.getByTestId("rt-exp-ver-client").count()).toBe(1);
        await assertNoOverflow(page);
        await page.close();
      });

      it(`rights and journal ${vp.label}px ${theme}`, async () => {
        const body =
          renderToStaticMarkup(
            createElement(RepairProjectLifecycleRightsPanel, {
              downloadForWorkers: true,
              onToggleDownload: () => {},
            }),
          ) +
          `<section class="panel stack" data-testid="rt-journal"><h3>Журнал действий</h3>
          <div class="rt-row"><div class="rt-row-main"><strong>Отправил проект в архив</strong><small>Вы</small></div><small>10.12</small></div></section>`;
        const file = writeFixture(`rights-${theme}-${vp.label}`, buildHtml(body, theme));
        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: 900 });
        await page.goto(`file://${file}`);
        expect(await page.getByTestId("rt-rights").count()).toBe(1);
        expect(await page.getByTestId("rt-dl-allow").count()).toBe(1);
        expect(await page.getByTestId("rt-journal").count()).toBe(1);
        await assertNoOverflow(page);
        await page.close();
      });
    }
  }

  afterAll(() => {
    for (const dir of new Set(files)) {
      try {
        rmSync(dir, { recursive: true, force: true });
      } catch {
        /* ignore */
      }
    }
  });
});