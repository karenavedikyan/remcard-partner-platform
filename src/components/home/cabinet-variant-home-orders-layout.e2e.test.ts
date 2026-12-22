// @vitest-environment node
/**
 * Playwright: главная заказов — 390 / 1386, светлая и ночная тема.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser } from "playwright";
import { CABINET_VARIANTS } from "@/lib/cabinet-variants/variants";
import {
  partnerOrderFixtureC2,
  partnerOrderFixtureC5,
  partnerOrderFixtureK3,
  partnerOrderFixtureM3,
} from "@/lib/partner-orders/fixtures";
import { CabinetVariantHomeOrders } from "@/components/home/CabinetVariantHomeOrders";
import poCssModule from "@/components/partner-orders/partner-orders.module.css";
import homeCssModule from "@/components/home/SpecialistHomeDashboard.module.css";

const VIEWPORTS = [
  { width: 390, label: "390" },
  { width: 1386, label: "1386" },
] as const;

const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");
const PO_MODULE_CSS_PATH = path.join(process.cwd(), "src/components/partner-orders/partner-orders.module.css");
const HOME_MODULE_CSS_PATH = path.join(process.cwd(), "src/components/home/SpecialistHomeDashboard.module.css");

function localClassNamesFromModuleCss(source: string): string[] {
  const names = new Set<string>();
  for (const match of source.matchAll(/\.([A-Za-z][\w]*)/g)) {
    names.add(match[1]!);
  }
  return [...names];
}

function moduleCssWithHashes(fileCss: string, mod: Record<string, string>): string {
  const map: Record<string, string> = {};
  for (const local of localClassNamesFromModuleCss(fileCss)) {
    const hashed = mod[local];
    if (typeof hashed === "string") map[local] = hashed;
  }
  let out = fileCss;
  const keys = Object.keys(map).sort((a, b) => b.length - a.length);
  for (const key of keys) {
    out = out.replaceAll(`.${key}`, `.${map[key]}`);
  }
  return out;
}

const PO_SCOPE_CSS = moduleCssWithHashes(
  readFileSync(PO_MODULE_CSS_PATH, "utf8"),
  poCssModule as Record<string, string>,
);
const HOME_SCOPE_CSS = moduleCssWithHashes(
  readFileSync(HOME_MODULE_CSS_PATH, "utf8"),
  homeCssModule as Record<string, string>,
);

function htmlShell(body: string, theme: "light" | "dark") {
  return `<!doctype html><html lang="ru" data-theme="${theme}"><head><meta charset="utf-8"><style>
${GLOBALS_CSS}
${PO_SCOPE_CSS}
${HOME_SCOPE_CSS}
html,body{margin:0;min-height:100%}
body{background:var(--bg,#f6f5f3);padding:16px;max-width:var(--content-max,81.875rem)}
</style></head><body><div class="${(homeCssModule as Record<string, string>).grid ?? "grid"}">${body}</div></body></html>`;
}

type LayoutVariantId = "c2" | "c5" | "m3" | "k3";

function previewItemsFor(variantId: LayoutVariantId) {
  const todayVisit = "2026-12-22T10:00:00.000Z";
  switch (variantId) {
    case "c2":
      return [partnerOrderFixtureC2({ visitAt: todayVisit })];
    case "c5":
      return [partnerOrderFixtureC5({ visitAt: todayVisit })];
    case "m3":
      return [partnerOrderFixtureM3({ visitAt: todayVisit })];
    case "k3":
      return [partnerOrderFixtureK3({ visitAt: todayVisit })];
  }
}

function renderVariantHome(variantId: LayoutVariantId) {
  const variant = CABINET_VARIANTS[variantId];
  const items = previewItemsFor(variantId);
  return renderToStaticMarkup(
    createElement(CabinetVariantHomeOrders, {
      variant,
      variantId,
      previewItems: items,
    }),
  );
}

describe("cabinet variant home orders layout", () => {
  let browser: Browser | null = null;

  beforeAll(async () => {
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
  });

  async function shotHome(
    body: string,
  theme: "light" | "dark",
    vp: (typeof VIEWPORTS)[number],
    fileName: string,
  ) {
    const html = htmlShell(body, theme);
    const page = await browser!.newPage({ viewport: { width: vp.width, height: 900 } });
    await page.setContent(html, { waitUntil: "load" });
    const outDir = path.join(process.cwd(), "artifacts/cabinet-home-orders-layout");
    mkdirSync(outDir, { recursive: true });
    const file = path.join(outDir, fileName);
    await page.screenshot({ path: file, fullPage: true });
    await page.close();
    expect(readFileSync(file).byteLength).toBeGreaterThan(1000);
  }

  for (const theme of ["light", "dark"] as const) {
    for (const vp of VIEWPORTS) {
      for (const variantId of ["c2", "c5", "m3", "k3"] as const) {
        it(`${variantId} · ${vp.label}px · ${theme}`, async () => {
          await shotHome(renderVariantHome(variantId), theme, vp, `${variantId}-${vp.label}-${theme}.png`);
        });
      }
    }
  }

  for (const theme of ["light", "dark"] as const) {
    for (const vp of VIEWPORTS) {
      it(`c2 empty · ${vp.label}px · ${theme}`, async () => {
        const variant = CABINET_VARIANTS.c2;
        const body = renderToStaticMarkup(
          createElement(CabinetVariantHomeOrders, {
            variant,
            variantId: "c2",
            previewItems: [],
          }),
        );
        await shotHome(body, theme, vp, `c2-empty-${vp.label}-${theme}.png`);
      });
    }
  }
});