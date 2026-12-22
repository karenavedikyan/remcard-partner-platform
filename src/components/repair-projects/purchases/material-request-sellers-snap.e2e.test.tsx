// @vitest-environment node
/**
 * Блок «Продавцам RemCard» @ 390 / 1386, светлая и тёмная тема.
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser } from "playwright";
import { RepairProjectMaterialRequestRemcardSellers } from "@/components/repair-projects/purchases/RepairProjectMaterialRequestRemcardSellers";
import type { MaterialRequestDto, MaterialRequestSellerOption } from "@/lib/repair-projects/purchase-types";

const VIEWPORTS = [390, 1386] as const;
const THEMES = ["light", "dark"] as const;

const RT_CSS = readFileSync(
  path.join(process.cwd(), "src/components/repair-projects/repair-projects.global.css"),
  "utf8",
);
const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");

const sellers: MaterialRequestSellerOption[] = [
  {
    id: "sl1",
    name: "Стройбаза «Южная» с очень длинным названием для переноса",
    city: "Краснодар",
    about: "Черновые и отделочные материалы",
    logoUrl: null,
  },
  {
    id: "sl2",
    name: "ЭлектроСантех",
    city: "Краснодар",
    about: "Электрика, сантехника",
    logoUrl: null,
  },
];

const request: MaterialRequestDto = {
  id: "req1",
  number: "ЗМ-021",
  sender: { name: "ООО «Демо»", logoUrl: null },
  status: "sent",
  fulfillment: "delivery",
  needDate: "2026-12-15",
  comment: null,
  lines: [{ key: "k1" }],
  sentSellerIds: ["sl1"],
  eventLog: [],
  replies: [],
  chosenReplyId: null,
  brief: "",
  touched: true,
  sentAt: "2026-12-01T10:00:00.000Z",
  publicToken: null,
  linkRevoked: false,
};

function pageHtml(inner: string, theme: "light" | "dark"): string {
  return `<!DOCTYPE html><html lang="ru" data-theme="${theme}"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${RT_CSS}</style></head>
<body class="rt-scope"><section class="panel stack rt-offer-send"><div class="rt-send">${inner}</div></section></body></html>`;
}

describe("material request remcard sellers layout", () => {
  let browser: Browser;
  let artifactDir = "";
  let removeArtifactDir = false;

  beforeAll(async () => {
    const fromEnv = process.env.RT_MR_SELLERS_SNAP_DIR?.trim();
    artifactDir = fromEnv ?? mkdtempSync(path.join(os.tmpdir(), "rt-mr-sellers-snap-"));
    removeArtifactDir = !fromEnv;
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
    if (removeArtifactDir && artifactDir) {
      rmSync(artifactDir, { recursive: true, force: true });
    }
  });

  for (const variant of ["picked", "empty"] as const) {
    for (const theme of THEMES) {
      for (const width of VIEWPORTS) {
        it(`${variant} theme=${theme} width=${width}`, async () => {
          const inner = renderToStaticMarkup(
            createElement(RepairProjectMaterialRequestRemcardSellers, {
              sellers: variant === "empty" ? [] : sellers,
              sellersLoadState: "ready",
              request,
              pickedSellerIds: variant === "empty" ? new Set() : new Set(["sl1", "sl2"]),
              dispatchedSellerIds: new Set(["sl1"]),
              canEdit: true,
              busy: false,
              onToggleSeller: () => undefined,
              onSendSellers: () => undefined,
            }),
          );
          const file = path.join(artifactDir, `mr-sellers-${variant}-${theme}-${width}.html`);
          writeFileSync(file, pageHtml(inner, theme), "utf8");
          const page = await browser.newPage({ viewport: { width, height: 900 } });
          await page.goto(`file://${file}`);
          const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth,
          );
          expect(overflow).toBeLessThanOrEqual(2);
          if (variant === "picked") {
            expect(await page.locator('[data-testid="rt-req-sellers"]').count()).toBe(1);
            expect(await page.locator('[data-testid="rt-req-send-sellers"]').count()).toBe(1);
          } else {
            expect(await page.locator('[data-testid="rt-req-sellers-empty"]').count()).toBe(1);
          }
          await page.close();
        });
      }
    }
  }
});