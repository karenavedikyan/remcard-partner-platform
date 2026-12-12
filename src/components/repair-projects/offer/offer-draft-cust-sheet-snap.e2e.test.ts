/**
 * Снимки листа КП до/после появления строки «Для:» @ 390 / 1386.
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser } from "playwright";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { RepairProjectOfferSheetView } from "@/components/repair-projects/offer/RepairProjectOfferSheet";
import type { RepairProjectOfferSheet } from "@/lib/repair-projects/offer-types";
import { BACKEND_GET_OFFER_WIRE_DRAFT } from "@/lib/repair-projects/backend-draft-wire.fixtures";
import { DETAIL_FIXTURE_ACTIVE } from "@/lib/repair-projects/detail-fixtures";

const VIEWPORTS = [390, 1386] as const;

function resolveArtifactDir(): string {
  const fromEnv = process.env.RT_OFFER_SHEET_SNAP_DIR?.trim();
  if (fromEnv) return fromEnv;
  return mkdtempSync(path.join(os.tmpdir(), "rt-offer-sheet-snap-"));
}
const RT_CSS = readFileSync(
  path.join(process.cwd(), "src/components/repair-projects/repair-projects.global.css"),
  "utf8",
);
const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");

function sheetHtml(recipientName: string | null): string {
  const sheet: RepairProjectOfferSheet = {
    ...BACKEND_GET_OFFER_WIRE_DRAFT.sheet,
    recipientName,
  };
  const body = renderToStaticMarkup(
    createElement(
      "div",
      { className: "rt-offer", style: { padding: 12 } },
      createElement(
        "div",
        { className: "rt-offer-grid" },
        createElement(
          "div",
          { className: "panel rt-offer-sheet" },
          createElement(RepairProjectOfferSheetView, {
            sheet,
            partnerName: "Мастер",
            projectName: DETAIL_FIXTURE_ACTIVE.r.name,
            objectSummary: "Квартира, 64 м²",
            address: "Краснодар",
            partnerPageLabel: "remcard.ru/pro/partners",
          }),
        ),
      ),
    ),
  );
  return `<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${RT_CSS}</style></head>
<body class="rt-scope">${body}</body></html>`;
}

describe("offer sheet recipient snapshots", () => {
  let browser: Browser;
  let artifactDir = "";
  let removeArtifactDir = false;

  beforeAll(async () => {
    const fromEnv = process.env.RT_OFFER_SHEET_SNAP_DIR?.trim();
    artifactDir = resolveArtifactDir();
    removeArtifactDir = !fromEnv;
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
    if (removeArtifactDir && artifactDir) {
      rmSync(artifactDir, { recursive: true, force: true });
    }
  });

  for (const width of VIEWPORTS) {
    for (const [label, recipient] of [
      ["before", null],
      ["after", "Мария Новая"],
    ] as const) {
      it(`captures ${label} sheet at ${width}px`, async () => {
        const file = path.join(artifactDir, `sheet-${label}-${width}.html`);
        writeFileSync(file, sheetHtml(recipient), "utf8");
        const page = await browser.newPage({ viewport: { width, height: 900 } });
        await page.goto(`file://${file}`);
        const hasSheet = await page.evaluate(
          () => Boolean(document.querySelector("[data-testid='rt-kp-sheet']")),
        );
        expect(hasSheet).toBe(true);
        const toLine = await page.evaluate(() => {
          const el = document.querySelector("[data-rt-kp-to]");
          return el?.textContent?.trim() ?? "";
        });
        if (recipient) {
          expect(toLine).toContain(recipient);
        } else {
          expect(toLine).toBe("");
        }
        await page.locator("[data-testid='rt-kp-sheet']").screenshot({
          path: path.join(artifactDir, `sheet-${label}-${width}.png`),
        });
        await page.close();
      });
    }
  }
});