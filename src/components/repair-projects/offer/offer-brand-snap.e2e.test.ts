/**
 * Снимки блока «От кого предложение» и шапки листа @ 390 / 1386, три logoSource.
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser } from "playwright";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { RepairProjectOfferSheetView } from "@/components/repair-projects/offer/RepairProjectOfferSheet";
import type { RepairOfferLogoSource, RepairProjectOfferSheet } from "@/lib/repair-projects/offer-types";
import { BACKEND_GET_OFFER_WIRE_DRAFT } from "@/lib/repair-projects/backend-draft-wire.fixtures";
import { offerBrandSourceLabel } from "@/lib/repair-projects/offer-ui";

const VIEWPORTS = [390, 1386] as const;
const THEMES = ["light", "dark"] as const;

function resolveArtifactDir(): string {
  const fromEnv = process.env.RT_OFFER_BRAND_SNAP_DIR?.trim();
  if (fromEnv) return fromEnv;
  return mkdtempSync(path.join(os.tmpdir(), "rt-offer-brand-snap-"));
}

const RT_CSS = readFileSync(
  path.join(process.cwd(), "src/components/repair-projects/repair-projects.global.css"),
  "utf8",
);
const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");

function brandBlockHtml(logoSource: RepairOfferLogoSource): string {
  const sheet = BACKEND_GET_OFFER_WIRE_DRAFT.sheet;
  const executorName = "ООО «Демо Ремонт»";
  const logoUrl =
    logoSource === null
      ? null
      : logoSource === "profile"
        ? "https://placehold.co/96x96/png?text=PR"
        : "https://placehold.co/96x96/png?text=KP";
  const prev = logoUrl
    ? `<img src="${logoUrl}" alt="">`
    : executorName.slice(0, 2).toUpperCase();
  return `<div class="rt-offer-logo" data-testid="rt-offer-brand">
    <strong class="rt-offer-from">От кого предложение</strong>
    <div class="rt-offer-logo-top">
      <span class="rt-offer-logo-prev">${prev}</span>
      <div>
        <strong data-testid="rt-offer-brand-name">${executorName}</strong>
        <small data-testid="rt-offer-brand-src">${offerBrandSourceLabel(logoSource)}</small>
      </div>
    </div>
  </div>`;
}

function pageHtml(inner: string, theme: "light" | "dark"): string {
  return `<!DOCTYPE html><html lang="ru" data-theme="${theme}"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${RT_CSS}</style></head>
<body class="rt-scope">${inner}</body></html>`;
}

function sheetInner(logoSource: RepairOfferLogoSource): string {
  const sheet: RepairProjectOfferSheet = {
    ...BACKEND_GET_OFFER_WIRE_DRAFT.sheet,
    executorName: "ООО «Демо Ремонт»",
    logoSource,
    logoUrl:
      logoSource === null
        ? null
        : logoSource === "profile"
          ? "https://placehold.co/96x96/png?text=PR"
          : "https://placehold.co/96x96/png?text=KP",
  };
  return renderToStaticMarkup(
    createElement(
      "div",
      { className: "panel rt-offer-sheet", style: { padding: 12 } },
      createElement(RepairProjectOfferSheetView, {
        sheet,
        projectName: "Квартира на Ленина",
        objectSummary: "Квартира, 64 м²",
        address: "Краснодар",
        partnerPageLabel: "remcard.ru/pro/partners/demo",
      }),
    ),
  );
}

describe("offer brand snapshots", () => {
  let browser: Browser;
  let artifactDir = "";
  let removeArtifactDir = false;

  beforeAll(async () => {
    const fromEnv = process.env.RT_OFFER_BRAND_SNAP_DIR?.trim();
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

  for (const logoSource of ["profile", "offer", null] as const) {
    for (const theme of THEMES) {
      for (const width of VIEWPORTS) {
        it(`brand block logoSource=${String(logoSource)} theme=${theme} width=${width}`, async () => {
          const file = path.join(
            artifactDir,
            `brand-${String(logoSource)}-${theme}-${width}.html`,
          );
          writeFileSync(file, pageHtml(brandBlockHtml(logoSource), theme), "utf8");
          const page = await browser.newPage({ viewport: { width, height: 900 } });
          await page.goto(`file://${file}`);
          const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth,
          );
          expect(overflow).toBe(0);
          await page.locator("[data-testid='rt-offer-brand']").screenshot({
            path: path.join(artifactDir, `brand-${String(logoSource)}-${theme}-${width}.png`),
          });
          await page.close();
        });

        it(`sheet head logoSource=${String(logoSource)} theme=${theme} width=${width}`, async () => {
          const file = path.join(
            artifactDir,
            `sheet-${String(logoSource)}-${theme}-${width}.html`,
          );
          writeFileSync(file, pageHtml(sheetInner(logoSource), theme), "utf8");
          const page = await browser.newPage({ viewport: { width, height: 1200 } });
          await page.goto(`file://${file}`);
          const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth,
          );
          expect(overflow).toBe(0);
          await page.locator(".rt-kp-head").screenshot({
            path: path.join(artifactDir, `sheet-${String(logoSource)}-${theme}-${width}.png`),
          });
          await page.close();
        });
      }
    }
  }
});