// @vitest-environment node
/**
 * Playwright: просмотр акта (оверлей + лист А4) — 390 / 1386, light/dark.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser } from "playwright";
import { SettlementActSheet } from "@/components/specialist-wallet/SettlementActSheet";
import {
  settlementActMissingOurFixture,
  settlementActWithRequisitesFixture,
} from "@/lib/specialist-settlements/settlement-act.fixture";
import type { SettlementActPayload } from "@/lib/specialist-settlements/settlement-act-types";
import sheetCssModule from "@/components/specialist-wallet/settlement-act-sheet.module.css";
import overlayCssModule from "@/components/specialist-wallet/settlement-act-doc-overlay.module.css";

const VIEWPORTS = [
  { width: 390, label: "390" },
  { width: 1386, label: "1386" },
] as const;

const MISSING_REQ_WARN =
  "Ваши реквизиты не внесены, поэтому в акте их нет. Внесите их в разделе «Реквизиты» кошелька, и они появятся в акте.";

const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");
const SHEET_CSS_PATH = path.join(
  process.cwd(),
  "src/components/specialist-wallet/settlement-act-sheet.module.css",
);
const OVERLAY_CSS_PATH = path.join(
  process.cwd(),
  "src/components/specialist-wallet/settlement-act-doc-overlay.module.css",
);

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

const SHEET_SCOPE_CSS = moduleCssWithHashes(
  readFileSync(SHEET_CSS_PATH, "utf8"),
  sheetCssModule as Record<string, string>,
);
const OVERLAY_SCOPE_CSS = moduleCssWithHashes(
  readFileSync(OVERLAY_CSS_PATH, "utf8"),
  overlayCssModule as Record<string, string>,
);

const o = overlayCssModule as Record<string, string>;

function snapMarkup(
  data: SettlementActPayload,
  showWarn: boolean,
  theme: "light" | "dark",
): string {
  const sheet = renderToStaticMarkup(createElement(SettlementActSheet, { data }));
  const warn = showWarn
    ? `<p class="${o.warn}" data-pdf-skip data-testid="settlement-act-warn">${MISSING_REQ_WARN}</p>`
    : "";
  const dark = theme === "dark";
  return `<div class="${o.root}${dark ? ` ${o.rootDark}` : ""}" data-testid="settlement-act-doc-view">
    <div class="${o.bar}">
      <p class="${o.title}">Акт сверки: ${data.partnerName}</p>
      <button type="button" class="${o.btn} ${o.btnPdf}">Скачать PDF</button>
      <button type="button" class="${o.btn} ${o.btnExcel}">Скачать Excel</button>
    </div>
    <div class="${o.main}${dark ? ` ${o.mainDark}` : ""}" data-testid="settlement-act-doc-main">${warn}${sheet}</div>
  </div>`;
}

function htmlShell(body: string, theme: "light" | "dark") {
  return `<!doctype html><html lang="ru" data-theme="${theme}"><head><meta charset="utf-8"><style>
${GLOBALS_CSS}
${OVERLAY_SCOPE_CSS}
${SHEET_SCOPE_CSS}
html,body{margin:0;height:100%}
body{background:var(--bg,#f6f5f2)}
</style></head><body>${body}</body></html>`;
}

async function fitActPages(page: import("playwright").Page) {
  await page.evaluate(() => {
    const k = Math.min(1, (document.documentElement.clientWidth - 16) / 794);
    document.querySelectorAll('[data-testid="settlement-act-page"]').forEach((node) => {
      (node as HTMLElement).style.setProperty("--act-fit", k.toFixed(3));
    });
  });
}

async function assertNoOverflow(page: import("playwright").Page) {
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    return doc.scrollWidth > doc.clientWidth + 1;
  });
  expect(overflow).toBe(false);
}

describe("SettlementActSheet layout", () => {
  let browser: Browser;
  const artifactDir = path.join(process.cwd(), "artifacts/settlement-act-k20/snapshots");
  mkdirSync(artifactDir, { recursive: true });

  beforeAll(async () => {
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
  });

  it("тёмная и светлая темы дают разный фон окна просмотра", async () => {
    const data = settlementActWithRequisitesFixture();
    const page = await browser.newPage({ viewport: { width: 1386, height: 900 } });
    await page.setContent(htmlShell(snapMarkup(data, false, "light"), "light"), {
      waitUntil: "load",
    });
    const lightMain = await page
      .locator('[data-testid="settlement-act-doc-main"]')
      .evaluate((el) => getComputedStyle(el).backgroundColor);
    const lightRoot = await page
      .locator('[data-testid="settlement-act-doc-view"]')
      .evaluate((el) => getComputedStyle(el).backgroundColor);
    await page.setContent(htmlShell(snapMarkup(data, false, "dark"), "dark"), {
      waitUntil: "load",
    });
    const darkMain = await page
      .locator('[data-testid="settlement-act-doc-main"]')
      .evaluate((el) => getComputedStyle(el).backgroundColor);
    const darkRoot = await page
      .locator('[data-testid="settlement-act-doc-view"]')
      .evaluate((el) => getComputedStyle(el).backgroundColor);
    const lightPage = await page
      .locator('[data-testid="settlement-act-page"]')
      .evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(lightMain).not.toBe(darkMain);
    expect(lightRoot).not.toBe(darkRoot);
    expect(lightPage).toBe("rgb(255, 255, 255)");
    await page.close();
  });

  for (const fixture of [
    { id: "with-requisites", data: settlementActWithRequisitesFixture(), warn: false },
    { id: "missing-our", data: settlementActMissingOurFixture(), warn: true },
  ]) {
    for (const theme of ["light", "dark"] as const) {
      for (const vp of VIEWPORTS) {
        it(`${fixture.id} @ ${vp.label}px ${theme}`, async () => {
          const html = htmlShell(snapMarkup(fixture.data, fixture.warn, theme), theme);
          const page = await browser.newPage({ viewport: { width: vp.width, height: 900 } });
          await page.setContent(html, { waitUntil: "load" });

          const pageWidth = await page
            .locator('[data-testid="settlement-act-page"]')
            .evaluate((el) => getComputedStyle(el).width);
          expect(pageWidth).toMatch(/mm|px/);

          await fitActPages(page);
          await assertNoOverflow(page);

          const shot = await page.screenshot({ fullPage: true });
          const file = path.join(
            artifactDir,
            `settlement-act-${fixture.id}-${vp.label}-${theme}.png`,
          );
          writeFileSync(file, shot);

          await page.close();
        });
      }
    }
  }
});