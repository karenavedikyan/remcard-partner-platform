// @vitest-environment node
/**
 * Playwright: экран заказов — 390 / 1386, светлая и ночная тема.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser } from "playwright";
import { CABINET_VARIANTS } from "@/lib/cabinet-variants/variants";
import { partnerOrderFixtureC2, partnerOrderFixtureM3 } from "@/lib/partner-orders/fixtures";
import { PartnerOrdersWorkspace } from "@/components/partner-orders/PartnerOrdersWorkspace";
import cssModule from "@/components/partner-orders/partner-orders.module.css";

const VIEWPORTS = [
  { width: 390, label: "390" },
  { width: 1386, label: "1386" },
] as const;

const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");
const MODULE_CSS_PATH = path.join(process.cwd(), "src/components/partner-orders/partner-orders.module.css");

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

const SCOPE_CSS = moduleCssWithHashes(
  readFileSync(MODULE_CSS_PATH, "utf8"),
  cssModule as Record<string, string>,
);

function htmlShell(body: string, theme: "light" | "dark") {
  return `<!doctype html><html lang="ru" data-theme="${theme}"><head><meta charset="utf-8"><style>
${GLOBALS_CSS}
${SCOPE_CSS}
html,body{margin:0;min-height:100%}
body{background:var(--bg,#f6f5f3);padding:16px}
</style></head><body>${body}</body></html>`;
}

describe("partner orders layout", () => {
  let browser: Browser | null = null;

  beforeAll(async () => {
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
  });

  for (const theme of ["light", "dark"] as const) {
    for (const vp of VIEWPORTS) {
      it(`${vp.label}px · ${theme}`, async () => {
        const variant = CABINET_VARIANTS.c2;
        const body = renderToStaticMarkup(
          createElement(PartnerOrdersWorkspace, {
            variant,
            variantId: "c2",
            previewItems: [partnerOrderFixtureC2()],
          }),
        );
        const page = await browser!.newPage({ viewport: { width: vp.width, height: 900 } });
        await page.setContent(htmlShell(body, theme), { waitUntil: "load" });
        const rootCount = await page.locator('[data-testid="partner-orders-root"]').count();
        expect(rootCount).toBe(1);
        const cardCount = await page.locator('[data-testid="partner-order-card"]').count();
        expect(cardCount).toBeGreaterThan(0);
        const overflow = await page.evaluate(() => {
          const doc = document.documentElement;
          return doc.scrollWidth > doc.clientWidth + 1;
        });
        expect(overflow).toBe(false);
        const outDir = path.join(process.cwd(), "artifacts/partner-orders-layout");
        mkdirSync(outDir, { recursive: true });
        const png = await page.screenshot({ fullPage: true });
        writeFileSync(path.join(outDir, `list-${vp.label}-${theme}.png`), png);
        await page.close();
      });
    }
  }

  it("360px · m3 путь без разрыва слов", async () => {
    const variant = CABINET_VARIANTS.m3;
    const body = renderToStaticMarkup(
      createElement(PartnerOrdersWorkspace, {
        variant,
        variantId: "m3",
        previewItems: [partnerOrderFixtureM3()],
      }),
    );
    const page = await browser!.newPage({ viewport: { width: 360, height: 900 } });
    await page.setContent(htmlShell(body, "light"), { waitUntil: "load" });
    const labels = await page.locator('[data-testid="partner-order-card-path"] span').allTextContents();
    expect(labels).toEqual(["Замер", "КП", "Заказ поставщику", "Доставка", "Установка"]);
    const overflow = await page.evaluate(() => {
      const doc = document.documentElement;
      const path = document.querySelector('[data-testid="partner-order-card-path"]');
      const pathOk = path ? path.scrollWidth <= path.clientWidth + 1 : false;
      return pathOk && doc.scrollWidth <= doc.clientWidth + 1;
    });
    expect(overflow).toBe(true);
    const broken = await page.evaluate(() => {
      const spans = [...document.querySelectorAll('[data-testid="partner-order-card-path"] span')];
      return spans.some((span) => {
        const cs = getComputedStyle(span);
        return cs.overflowWrap === "anywhere" || cs.wordBreak === "break-all";
      });
    });
    expect(broken).toBe(false);
    const outDir = path.join(process.cwd(), "artifacts/partner-orders-layout");
    mkdirSync(outDir, { recursive: true });
    const png = await page.screenshot({ fullPage: true });
    writeFileSync(path.join(outDir, "list-360-m3-light.png"), png);
    await page.close();
  });
});