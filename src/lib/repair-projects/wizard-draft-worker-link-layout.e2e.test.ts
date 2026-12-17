// @vitest-environment node
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser } from "playwright";
import { RepairProjectDraftDeleteDialog } from "@/components/repair-projects/lifecycle/RepairProjectDraftDeleteDialog";
import { RepairProjectDraftRow } from "@/components/repair-projects/lifecycle/RepairProjectDraftRow";
import { WizardTeamLinkPreviewDialog } from "@/components/repair-projects/wizard/WizardTeamLinkPreviewDialog";
import { repairProjectWorkerPublicUrl } from "@/lib/repair-projects/worker-public-ui";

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

const linkDialogBody = renderToStaticMarkup(
  createElement(WizardTeamLinkPreviewDialog, {
    open: true,
    name: "Сергей",
    partsLine: "Инженерия · Электрика",
    publicUrl: repairProjectWorkerPublicUrl("layout-tok"),
    justAssigned: true,
    layoutInline: true,
    onClose: () => {},
  }),
);

const draftRowBody = renderToStaticMarkup(
  createElement(RepairProjectDraftRow, {
    draft: {
      id: "dr-1",
      title: "Квартира 64 м² на ул. Красной, д. 12",
      offerId: null,
      wizard: { step: 3 },
      updatedAt: "",
      workerLinks: 2,
    },
    onResume: () => {},
    onDelete: () => {},
  }),
);

const draftDelBody = renderToStaticMarkup(
  createElement(RepairProjectDraftDeleteDialog, {
    open: true,
    linkCount: 2,
    layoutInline: true,
    onClose: () => {},
    onConfirm: () => {},
  }),
);

describe("wizard draft worker link layout", () => {
  let browser: Browser;

  beforeAll(async () => {
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
  });

  for (const theme of ["light", "dark"] as const) {
    for (const vp of VIEWPORTS) {
      it(`link dialog ${vp.label}px ${theme}`, async () => {
        const dir = mkdtempSync(path.join(tmpdir(), "rt-wiz-link-"));
        const file = path.join(dir, `link-${vp.label}-${theme}.html`);
        writeFileSync(file, buildHtml(linkDialogBody, theme), "utf8");
        const page = await browser.newPage({ viewport: { width: vp.width, height: 900 } });
        await page.goto(`file://${file}`);
        const metrics = await page.evaluate(() => ({
          doc: document.documentElement.scrollWidth,
          inner: window.innerWidth,
        }));
        expect(metrics.doc).toBeLessThanOrEqual(metrics.inner + 2);
        const dialog = await page.locator('[data-testid="rt-wiz-link-dialog"]').boundingBox();
        const share = await page.locator('[data-testid="rt-share-url"]').boundingBox();
        expect(dialog).toBeTruthy();
        expect(share).toBeTruthy();
        expect(share!.x + share!.width).toBeLessThanOrEqual(dialog!.x + dialog!.width + 2);
        await page.close();
      });

      it(`draft row with links ${vp.label}px ${theme}`, async () => {
        const dir = mkdtempSync(path.join(tmpdir(), "rt-draft-links-"));
        const file = path.join(dir, `row-${vp.label}-${theme}.html`);
        writeFileSync(file, buildHtml(draftRowBody, theme), "utf8");
        const page = await browser.newPage({ viewport: { width: vp.width, height: 900 } });
        await page.goto(`file://${file}`);
        const metrics = await page.evaluate(() => ({
          doc: document.documentElement.scrollWidth,
          inner: window.innerWidth,
        }));
        expect(metrics.doc).toBeLessThanOrEqual(metrics.inner + 2);
        await page.close();
      });

      it(`draft delete dialog ${vp.label}px ${theme}`, async () => {
        const dir = mkdtempSync(path.join(tmpdir(), "rt-draft-del-"));
        const file = path.join(dir, `del-${vp.label}-${theme}.html`);
        writeFileSync(file, buildHtml(draftDelBody, theme), "utf8");
        const page = await browser.newPage({ viewport: { width: vp.width, height: 900 } });
        await page.goto(`file://${file}`);
        const metrics = await page.evaluate(() => ({
          doc: document.documentElement.scrollWidth,
          inner: window.innerWidth,
        }));
        expect(metrics.doc).toBeLessThanOrEqual(metrics.inner + 2);
        await page.close();
      });
    }
  }
});