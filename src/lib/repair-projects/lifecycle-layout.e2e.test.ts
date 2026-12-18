/**
 * Playwright layout: список с выбором, корзина, диалог выгрузки, права, журнал @ 390 / 1386, light/dark.
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { tmpdir } from "node:os";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { chromium, type Browser } from "playwright";
import { RepairProjectCard } from "@/components/repair-projects/RepairProjectCard";
import { RepairProjectListSelectionBar } from "@/components/repair-projects/lifecycle/RepairProjectListSelectionBar";
import { RepairProjectLifecycleRightsPanel } from "@/components/repair-projects/lifecycle/RepairProjectLifecycleRightsPanel";
import { RepairProjectDetailLifecycleControls } from "@/components/repair-projects/lifecycle/RepairProjectDetailLifecycleControls";
import {
  RepairProjectCopyDialog,
  RepairProjectImportDialog,
  RepairProjectTransferDialog,
  RepairProjectTransferIncomingDialog,
  RepairProjectTransferInvalidDialog,
  RepairProjectTransferLinkDialog,
} from "@/components/repair-projects/lifecycle/RepairProjectM9Dialogs";
import {
  RepairProjectIncomingTransfersList,
  RepairProjectListImportButton,
} from "@/components/repair-projects/lifecycle/RepairProjectsListM9";
import { DETAIL_FIXTURE_ACTIVE } from "@/lib/repair-projects/detail-fixtures";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: () => {} }),
}));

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
              teamRights: { view: true, edit: false },
              onToggleDownload: () => {},
              onToggleTeamView: () => {},
              onToggleTeamEdit: () => {},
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

  const xferMate = {
    id: "mem-1",
    name: "Пётр Орлов",
    roleLabel: "Электрик",
    role: "executor" as const,
    status: "active" as const,
    access: "in_remcard" as const,
    accessLabel: "В RemCard",
    scopeLabel: "Электрика",
    scopeStageL1Ids: ["st-1"],
    userId: "u2",
  };

  for (const theme of ["light", "dark"] as const) {
    for (const vp of VIEWPORTS) {
      it(`M9 head acts ${vp.label}px ${theme}`, async () => {
        const body = renderToStaticMarkup(
          createElement(
            "section",
            { className: "panel rt-head rt-hero" },
            createElement(RepairProjectDetailLifecycleControls, {
              projectId: "p1",
              detail: DETAIL_FIXTURE_ACTIVE,
              onDetailChange: () => {},
              onSay: () => {},
              initialHeadMoreOpen: true,
            }),
          ),
        );
        const file = writeFixture(`m9-head-${theme}-${vp.label}`, buildHtml(body, theme));
        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: 900 });
        await page.goto(`file://${file}`);
        const exportBtn = page.getByTestId("rt-export");
        const moreBtn = page.getByTestId("rt-head-more").locator(".rt-more-trigger");
        const exportBox = await exportBtn.boundingBox();
        const moreBox = await moreBtn.boundingBox();
        expect(exportBox?.height).toBeTruthy();
        expect(moreBox?.height).toBeTruthy();
        if (exportBox && moreBox) {
          expect(Math.abs(exportBox.height - moreBox.height)).toBeLessThanOrEqual(2);
        }
        const triggerBorder = await moreBtn.evaluate((el) => getComputedStyle(el).borderColor);
        const accent = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--accent").trim());
        expect(triggerBorder.length).toBeGreaterThan(0);
        if (accent) {
          expect(triggerBorder).not.toBe("rgba(0, 0, 0, 0)");
        }
        const menuBox = await page.locator(".rt-more-menu").boundingBox();
        expect(menuBox).toBeTruthy();
        if (menuBox) {
          expect(menuBox.x + menuBox.width).toBeLessThanOrEqual(vp.width + 2);
        }
        await assertNoOverflow(page);
        await page.close();
      });

      it(`M9 copy dialog ${vp.label}px ${theme}`, async () => {
        const body = renderToStaticMarkup(
          createElement(RepairProjectCopyDialog, {
            open: true,
            projectName: "Квартира",
            onClose: () => {},
            onConfirm: () => {},
            layoutInline: true,
          }),
        );
        const file = writeFixture(`m9-copy-${theme}-${vp.label}`, buildHtml(body, theme));
        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: 700 });
        await page.goto(`file://${file}`);
        expect(await page.getByTestId("rt-copy-dialog").count()).toBe(1);
        await assertNoOverflow(page);
        await page.close();
      });

      it(`M9 import dialog empty ${vp.label}px ${theme}`, async () => {
        const body = renderToStaticMarkup(
          createElement(RepairProjectImportDialog, {
            open: true,
            onClose: () => {},
            onImport: () => {},
            layoutInline: true,
          }),
        );
        const file = writeFixture(`m9-import-${theme}-${vp.label}`, buildHtml(body, theme));
        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: 700 });
        await page.goto(`file://${file}`);
        expect(await page.getByTestId("rt-import-dialog").count()).toBe(1);
        await assertNoOverflow(page);
        await page.close();
      });

      it(`M9 import dialog with file ${vp.label}px ${theme}`, async () => {
        const body = renderToStaticMarkup(
          createElement(RepairProjectImportDialog, {
            open: true,
            layoutPreviewImportLabel: "full-project.zip · 12 МБ",
            onClose: () => {},
            onImport: () => {},
            layoutInline: true,
          }),
        );
        const file = writeFixture(`m9-import-file-${theme}-${vp.label}`, buildHtml(body, theme));
        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: 700 });
        await page.goto(`file://${file}`);
        const importName = await page.locator("[data-rt-import-name]").textContent();
        expect(importName).toMatch(/full-project\.zip/);
        await assertNoOverflow(page);
        await page.close();
      });

      it(`M9 transfer dialog member ${vp.label}px ${theme}`, async () => {
        const body = renderToStaticMarkup(
          createElement(RepairProjectTransferDialog, {
            open: true,
            mates: [xferMate],
            onClose: () => {},
            onSubmit: () => {},
            layoutInline: true,
          }),
        );
        const file = writeFixture(`m9-xfer-member-${theme}-${vp.label}`, buildHtml(body, theme));
        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: 800 });
        await page.goto(`file://${file}`);
        expect(await page.getByTestId("rt-xfer-mate").count()).toBe(1);
        await assertNoOverflow(page);
        await page.close();
      });

      it(`M9 transfer dialog link ${vp.label}px ${theme}`, async () => {
        const body = renderToStaticMarkup(
          createElement(RepairProjectTransferDialog, {
            open: true,
            mates: [],
            onClose: () => {},
            onSubmit: () => {},
            layoutInline: true,
          }),
        );
        const file = writeFixture(`m9-xfer-linkmode-${theme}-${vp.label}`, buildHtml(body, theme));
        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: 800 });
        await page.goto(`file://${file}`);
        expect(await page.getByTestId("rt-xfer-link").count()).toBe(1);
        await assertNoOverflow(page);
        await page.close();
      });

      it(`M9 transfer link dialog ${vp.label}px ${theme}`, async () => {
        const body = renderToStaticMarkup(
          createElement(RepairProjectTransferLinkDialog, {
            open: true,
            projectName: "Дом",
            transferUrl: "https://cabinet.example/projects?transfer=tok",
            onClose: () => {},
            layoutInline: true,
          }),
        );
        const file = writeFixture(`m9-xfer-link-${theme}-${vp.label}`, buildHtml(body, theme));
        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: 700 });
        await page.goto(`file://${file}`);
        const share = page.locator(".rt-linkshare");
        expect(await share.getByRole("button").count()).toBe(2);
        const first = await share.getByRole("button").nth(0).boundingBox();
        const second = await share.getByRole("button").nth(1).boundingBox();
        expect(first).toBeTruthy();
        expect(second).toBeTruthy();
        if (first && second) {
          if (vp.width >= 1386) {
            expect(second.x).toBeGreaterThanOrEqual(first.x + first.width - 2);
            expect(Math.abs(first.height - second.height)).toBeLessThanOrEqual(1);
            const buttons = share.getByRole("button");
            for (let i = 0; i < 2; i++) {
              const box = await buttons.nth(i).boundingBox();
              expect(box?.height).toBeGreaterThanOrEqual(47);
              expect(box?.height).toBeLessThanOrEqual(49);
              const singleLine = await buttons.nth(i).evaluate(
                (el) => el.scrollWidth <= el.clientWidth + 1,
              );
              expect(singleLine).toBe(true);
            }
          } else {
            const shareBox = await share.boundingBox();
            const overlapX = first.x < second.x + second.width && second.x < first.x + first.width;
            const overlapY = first.y < second.y + second.height && second.y < first.y + first.height;
            expect(overlapX && overlapY).toBe(false);
            if (shareBox) {
              expect(first.width).toBeLessThanOrEqual(shareBox.width + 1);
              expect(second.width).toBeLessThanOrEqual(shareBox.width + 1);
              expect(first.width).toBeLessThan(shareBox.width - 4);
              expect(second.width).toBeLessThan(shareBox.width - 4);
            }
            if (second.y >= first.y + first.height - 1) {
              expect(second.y - (first.y + first.height)).toBeGreaterThanOrEqual(8);
            }
          }
        }
        await assertNoOverflow(page);
        await page.close();
      });

      it(`M9 incoming list ${vp.label}px ${theme}`, async () => {
        const body = renderToStaticMarkup(
          createElement(RepairProjectIncomingTransfersList, {
            hidden: false,
            items: [
              {
                id: "x1",
                fromName: "Анна",
                projectName: "Дом",
                projectId: "p1",
                createdAt: "2026-12-01T00:00:00Z",
              },
            ],
            onOpen: () => {},
          }),
        );
        const file = writeFixture(`m9-incoming-${theme}-${vp.label}`, buildHtml(body, theme));
        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: 400 });
        await page.goto(`file://${file}`);
        const block = page.getByTestId("rt-incoming-x1");
        const text = block.locator("span");
        const btn = block.getByTestId("rt-incoming-open");
        const textBox = await text.boundingBox();
        const btnBox = await btn.boundingBox();
        expect(textBox).toBeTruthy();
        expect(btnBox).toBeTruthy();
        if (textBox && btnBox && vp.width <= 390) {
          expect(textBox.width).toBeGreaterThan(vp.width * 0.55);
          expect(btnBox.y).toBeGreaterThanOrEqual(textBox.y + textBox.height - 4);
          const blockBox = await block.boundingBox();
          const iconBox = await block.locator("svg").boundingBox();
          expect(blockBox).toBeTruthy();
          expect(iconBox).toBeTruthy();
          if (blockBox && iconBox && textBox && btnBox) {
            expect(textBox.height).toBeLessThan(80);
            const slackBelowBtn =
              blockBox.y + blockBox.height - (btnBox.y + btnBox.height);
            expect(slackBelowBtn).toBeLessThan(24);
            const gapAfterText = btnBox.y - (textBox.y + textBox.height);
            expect(gapAfterText).toBeGreaterThanOrEqual(0);
            expect(gapAfterText).toBeLessThan(40);
            const contentSpan = btnBox.y + btnBox.height - iconBox.y;
            const pad = await block.evaluate((el) => {
              const st = getComputedStyle(el);
              return (
                parseFloat(st.paddingTop) +
                parseFloat(st.paddingBottom) +
                parseFloat(st.borderTopWidth) +
                parseFloat(st.borderBottomWidth)
              );
            });
            expect(blockBox.height).toBeLessThanOrEqual(contentSpan + pad + 12);
          }
        }
        const weight = await text.evaluate((el) => getComputedStyle(el).fontWeight);
        const boldWeight = await text.locator("b").evaluate((el) => getComputedStyle(el).fontWeight);
        expect(Number(boldWeight)).toBeGreaterThan(Number(weight));
        await assertNoOverflow(page);
        await page.close();
      });

      it(`M9 incoming and invalid dialogs ${vp.label}px ${theme}`, async () => {
        const body =
          renderToStaticMarkup(
            createElement(RepairProjectTransferIncomingDialog, {
              open: true,
              fromName: "Анна",
              projectName: "Дом",
              onClose: () => {},
              onDecline: () => {},
              onAccept: () => {},
              layoutInline: true,
            }),
          ) +
          renderToStaticMarkup(
            createElement(RepairProjectTransferInvalidDialog, {
              open: true,
              message: "Срок ссылки истёк. Попросите ведущего отправить проект снова.",
              onClose: () => {},
              layoutInline: true,
            }),
          );
        const file = writeFixture(`m9-xfer-in-${theme}-${vp.label}`, buildHtml(body, theme));
        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: 900 });
        await page.goto(`file://${file}`);
        expect(await page.getByTestId("rt-xfer-in-dialog").count()).toBe(1);
        expect(await page.getByTestId("rt-xfer-invalid-dialog").count()).toBe(1);
        await assertNoOverflow(page);
        await page.close();
      });

      it(`M9 list toolbar ${vp.label}px ${theme}`, async () => {
        const body = renderToStaticMarkup(
          createElement(
            "div",
            { className: "rt-toolbar rt-listbar row" },
            createElement("button", {
              type: "button",
              className: "btn sel-mode icon",
              "data-testid": "rt-sel-mode",
            }),
            createElement(RepairProjectListImportButton, {
              hidden: false,
              onOpenImport: () => {},
            }),
          ),
        );
        const file = writeFixture(`m9-listbar-${theme}-${vp.label}`, buildHtml(body, theme));
        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: 400 });
        await page.goto(`file://${file}`);
        const sel = await page.getByTestId("rt-sel-mode").boundingBox();
        const imp = await page.getByTestId("rt-import").boundingBox();
        expect(sel?.width).toBe(48);
        expect(sel?.height).toBe(48);
        expect(imp?.width).toBe(48);
        expect(imp?.height).toBe(48);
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