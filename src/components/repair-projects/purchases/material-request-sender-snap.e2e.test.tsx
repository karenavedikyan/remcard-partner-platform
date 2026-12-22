/**
 * @vitest-environment jsdom
 * Снимки блока отправителя в шапке листа заявки @ 390 / 1386, светлая и тёмная тема.
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { cleanup, render } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser } from "playwright";
import { RepairProjectMaterialRequestSheet } from "@/components/repair-projects/purchases/RepairProjectMaterialRequestSheet";
import { MaterialRequestSheetHeader } from "@/components/repair-projects/purchases/MaterialRequestSheetHeader";
import { OFFER_BRAND_SNAP_LOGO_DATA_URL } from "@/components/repair-projects/offer/offer-brand-snap-harness";
import type { MaterialRequestDto, PurchaseRow } from "@/lib/repair-projects/purchase-types";
import "@/components/repair-projects/repair-projects.global.css";

const VIEWPORTS = [390, 900, 1386] as const;
const THEMES = ["light", "dark"] as const;

const RT_CSS = readFileSync(
  path.join(process.cwd(), "src/components/repair-projects/repair-projects.global.css"),
  "utf8",
);
const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");

function pageHtml(inner: string, theme: "light" | "dark"): string {
  return `<!DOCTYPE html><html lang="ru" data-theme="${theme}"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${RT_CSS}</style></head>
<body class="rt-scope">${inner}</body></html>`;
}

function resolveArtifactDir(): string {
  const fromEnv = process.env.RT_MR_SENDER_SNAP_DIR?.trim();
  if (fromEnv) return fromEnv;
  return mkdtempSync(path.join(os.tmpdir(), "rt-mr-sender-snap-"));
}

const itemsByKey = new Map<string, PurchaseRow>([
  [
    "row-cable",
    {
      key: "row-cable",
      id: null,
      source: "calc",
      calcId: null,
      calcTitle: "Электрика",
      lineKey: null,
      memoMaterialId: null,
      title: "Кабель ВВГнг-LS 3×2,5",
      unit: "м",
      qty: "290 м",
      qtyNumber: 290,
      priceHint: null,
      bought: false,
      boughtAt: null,
      editable: true,
    },
  ],
]);

function cabinetSheetHtml(logoUrl: string | null): string {
  const request: MaterialRequestDto = {
    id: "req1",
    number: "ЗМ-021",
    sender: {
      name: "Очень длинное название отправителя для переноса строки в шапке",
      logoUrl,
    },
    status: "sent",
    fulfillment: "delivery",
    touched: true,
    brief: "",
    needDate: "2026-12-15",
    comment: null,
    lines: [{ key: "row-cable" }],
    sentSellerIds: [],
    eventLog: [],
    replies: [],
    chosenReplyId: null,
    sentAt: "2026-12-01T10:00:00.000Z",
    publicToken: null,
    linkRevoked: false,
  };
  render(
    <RepairProjectMaterialRequestSheet
      request={request}
      projectName="Квартира 60 м² · Краснодар"
      stageName="Электрика"
      itemsByKey={itemsByKey}
      specialistName="Игорь Волков"
    />,
  );
  const sheet = document.querySelector('[data-testid="rt-req-sheet"]');
  if (!sheet) throw new Error("rt-req-sheet missing");
  return sheet.outerHTML;
}

function publicSheetHtml(logoUrl: string | null): string {
  render(
    <section className="panel stack rt-mr-sheet" data-testid="rt-mr-sheet">
      <MaterialRequestSheetHeader
        sender={{
          name: "Очень длинное название отправителя для переноса строки в шапке",
          logoUrl,
        }}
        number="ЗМ-021"
        documentDate="2026-12-01"
        projectName="Квартира 60 м² · Краснодар"
        stageName="Электрика"
        fulfillment="delivery"
        needDate="2026-12-15"
      />
    </section>,
  );
  const sheet = document.querySelector('[data-testid="rt-mr-sheet"]');
  if (!sheet) throw new Error("rt-mr-sheet missing");
  return sheet.outerHTML;
}

describe("material request sender header snapshots", () => {
  let browser: Browser;
  let artifactDir = "";
  let removeArtifactDir = false;

  beforeAll(async () => {
    const fromEnv = process.env.RT_MR_SENDER_SNAP_DIR?.trim();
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

  afterEach(() => {
    cleanup();
  });

  for (const variant of [
    { id: "logo", logoUrl: OFFER_BRAND_SNAP_LOGO_DATA_URL },
    { id: "initials", logoUrl: null },
  ] as const) {
    for (const surface of ["cabinet", "public"] as const) {
      for (const theme of THEMES) {
        for (const width of VIEWPORTS) {
          it(`${surface} ${variant.id} theme=${theme} width=${width}`, async () => {
            const inner =
              surface === "cabinet"
                ? cabinetSheetHtml(variant.logoUrl)
                : publicSheetHtml(variant.logoUrl);
            const file = path.join(
              artifactDir,
              `mr-sender-${surface}-${variant.id}-${theme}-${width}.html`,
            );
            writeFileSync(file, pageHtml(inner, theme), "utf8");
            const page = await browser.newPage({ viewport: { width, height: 900 } });
            await page.goto(`file://${file}`);
            const layout = await page.evaluate(() => {
              const brand = document.querySelector("[data-testid='rt-kp-brand']");
              const meta = document.querySelector(".rt-kp-meta");
              const logo = document.querySelector(".rt-kp-logo:not(.is-file)") as HTMLElement | null;
              const overlap = (a: DOMRect, b: DOMRect) =>
                a.left < b.right - 1 &&
                b.left < a.right - 1 &&
                a.top < b.bottom - 1 &&
                b.top < a.bottom - 1;
              let brandMetaOverlap = false;
              if (brand && meta) {
                brandMetaOverlap = overlap(
                  brand.getBoundingClientRect(),
                  meta.getBoundingClientRect(),
                );
              }
              let logoOpaque = true;
              if (logo) {
                const bg = getComputedStyle(logo).backgroundColor;
                logoOpaque = bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent";
              }
              return {
                overflow: document.documentElement.scrollWidth - window.innerWidth,
                brandMetaOverlap,
                logoOpaque,
              };
            });
            expect(layout.overflow).toBe(0);
            expect(layout.brandMetaOverlap).toBe(false);
            if (variant.id === "initials") {
              expect(layout.logoOpaque).toBe(true);
            }
            const brand = page.locator("[data-testid='rt-kp-brand']");
            await brand.screenshot({
              path: path.join(
                artifactDir,
                `mr-sender-${surface}-${variant.id}-${theme}-${width}.png`,
              ),
            });
            await page.close();
          });
        }
      }
    }
  }
});