// @vitest-environment node
/**
 * Playwright: сверка за период — вид по реальным CSS-модулям @ 390 / 1386, light/dark.
 */
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser } from "playwright";
import { SettlementOneCSummary } from "@/components/specialist-wallet/SettlementOneCSummary";
import { SettlementPeriodReconciliation } from "@/components/specialist-wallet/SettlementPeriodReconciliation";
import { oneCReconciliationSummary } from "@/lib/specialist-settlements/ledger";
import { settlementPeriodAcceptanceFixture } from "@/lib/specialist-settlements/period.fixture";
import type { SettlementsResponse } from "@/lib/settlements-types";
import walletCss from "@/components/specialist-wallet/specialist-wallet.module.css";
import hubCss from "@/components/settlements/settlements.module.css";

function localClassNamesFromModuleCss(source: string): string[] {
  const names = new Set<string>();
  for (const match of source.matchAll(/\.([A-Za-z][\w]*)/g)) {
    names.add(match[1]!);
  }
  return [...names];
}

function resolveCssModuleClassMap(
  source: string,
  mod: Record<string, string>,
): Record<string, string> {
  const map: Record<string, string> = {};
  for (const local of localClassNamesFromModuleCss(source)) {
    const hashed = mod[local];
    if (typeof hashed === "string") map[local] = hashed;
  }
  return map;
}

const WALLET_MODULE_CSS_PATH = path.join(
  process.cwd(),
  "src/components/specialist-wallet/specialist-wallet.module.css",
);
const HUB_MODULE_CSS_PATH = path.join(
  process.cwd(),
  "src/components/settlements/settlements.module.css",
);

function moduleCssWithHashes(fileCss: string, classMap: Record<string, string>): string {
  let out = fileCss;
  const keys = Object.keys(classMap).sort((a, b) => b.length - a.length);
  for (const key of keys) {
    const hashed = classMap[key];
    if (!hashed || key === "default") continue;
    out = out.replaceAll(`.${key}`, `.${hashed}`);
  }
  return out;
}

const walletCssSource = readFileSync(WALLET_MODULE_CSS_PATH, "utf8");
const hubCssSource = readFileSync(HUB_MODULE_CSS_PATH, "utf8");
const WALLET_CLASS_MAP = resolveCssModuleClassMap(
  walletCssSource,
  walletCss as Record<string, string>,
);
const HUB_CLASS_MAP = resolveCssModuleClassMap(hubCssSource, hubCss as Record<string, string>);

const SCOPE_CSS = moduleCssWithHashes(walletCssSource, WALLET_CLASS_MAP);
const HUB_SCOPE_CSS = moduleCssWithHashes(hubCssSource, HUB_CLASS_MAP);

const VIEWPORTS = [
  { width: 390, label: "390" },
  { width: 1386, label: "1386" },
] as const;

const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");

const WALLET_DATA: Pick<SettlementsResponse, "receivable" | "payable"> = {
  receivable: [
    {
      id: "b1",
      orderId: "o1",
      accrualType: "bonus",
      counterpartyId: "store-1",
      counterpartyName: "Alpha Shop",
      amount: 100,
      basis: "Сертификат RC-1",
      status: "CONFIRMED",
      createdAt: "2026-10-01T10:00:00.000Z",
      counterpartyInn: "7707083893",
    },
  ],
  payable: [
    {
      id: "b2",
      orderId: "o2",
      accrualType: "bonus",
      counterpartyId: "pro-1",
      counterpartyName: "Beta Pro",
      amount: 40,
      basis: "Сертификат RC-2",
      status: "CONFIRMED",
      createdAt: "2026-10-02T10:00:00.000Z",
    },
  ],
};

function buildHtml(body: string, theme: "light" | "dark"): string {
  const themeAttr = theme === "dark" ? ' data-theme="dark"' : "";
  return `<!DOCTYPE html><html lang="ru"${themeAttr} style="overflow-x:hidden;max-width:100vw"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${HUB_SCOPE_CSS}</style><style>${SCOPE_CSS}</style></head>
<body style="padding:16px;background:var(--bg);color:var(--ink);max-width:100vw;overflow-x:hidden;box-sizing:border-box">${body}</body></html>`;
}

function writeFixture(name: string, html: string): string {
  const dir = mkdtempSync(path.join(tmpdir(), "sett-rec-"));
  const file = path.join(dir, `${name}.html`);
  writeFileSync(file, html, "utf8");
  return file;
}

async function cssBgToken(page: import("playwright").Page, variable: "--offset" | "--soft") {
  return page.evaluate((token) => {
    const probe = document.createElement("span");
    document.body.appendChild(probe);
    probe.style.background = `var(${token})`;
    const color = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return color;
  }, variable);
}

async function cssColorToken(page: import("playwright").Page, variable: "--muted") {
  return page.evaluate((token) => {
    const probe = document.createElement("span");
    document.body.appendChild(probe);
    probe.style.color = `var(${token})`;
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  }, variable);
}

async function assertNoOverflow(page: import("playwright").Page) {
  const metrics = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    inner: window.innerWidth,
  }));
  expect(metrics.doc).toBeLessThanOrEqual(metrics.inner + 2);
}

describe("settlement reconciliation layout", () => {
  let browser: Browser;
  expect(walletCss.settlementReconciliationEvents).toBeTruthy();
  const periodData = settlementPeriodAcceptanceFixture();
  const oneC = oneCReconciliationSummary(WALLET_DATA.receivable, WALLET_DATA.payable);
  const obligationsIndex = new Map(
    [...WALLET_DATA.receivable, ...WALLET_DATA.payable].map((row) => [row.id, row]),
  );

  const body = renderToStaticMarkup(
    createElement(
      "div",
      { className: walletCss.scope },
      createElement(SettlementPeriodReconciliation, {
        period: { from: periodData.from, to: periodData.to },
        onPeriodChange: () => {},
        data: periodData,
        events: periodData.events,
        eventsTotal: periodData.events.length,
        obligationsIndex,
        afterBalance: createElement(SettlementOneCSummary, {
          summary: oneC,
          onPartnerClick: () => {},
        }),
        afterEvents: createElement(
          "div",
          { "data-testid": "reconciliation-pagination" },
          "Страница 1 из 1",
        ),
      }),
    ),
  );

  beforeAll(async () => {
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
  });

  for (const theme of ["light", "dark"] as const) {
    for (const vp of VIEWPORTS) {
      it(`reconciliation visual rules ${vp.label}px ${theme}`, async () => {
        const file = writeFixture(`rec-${vp.label}-${theme}`, buildHtml(body, theme));
        const page = await browser.newPage({ viewport: { width: vp.width, height: 1200 } });
        await page.goto(`file://${file}`);
        await page
          .locator('[data-testid="reconciliation-how"]')
          .evaluate((el) => {
            (el as HTMLDetailsElement).open = true;
          });

        const offsetBg = await cssBgToken(page, "--offset");
        const softBg = await cssBgToken(page, "--soft");
        const mutedColor = await cssColorToken(page, "--muted");

        const eventsList = page.locator('[data-testid="reconciliation-events"]');
        const eventsBox = await eventsList.evaluate((el) => {
          const style = getComputedStyle(el);
          return {
            display: style.display,
            gap: style.gap,
            rowGap: style.rowGap,
            borderTopWidth: style.borderTopWidth,
            borderRadius: style.borderRadius,
            backgroundColor: style.backgroundColor,
            className: el.className,
          };
        });
        expect(eventsBox.className).toContain(walletCss.settlementReconciliationEvents);
        expect(eventsBox.display).toBe("grid");
        expect(eventsBox.rowGap).toBe("0px");
        expect(eventsBox.borderTopWidth).toBe("1px");
        expect(Number.parseFloat(eventsBox.borderRadius)).toBeGreaterThan(0);
        const articleBorder = await eventsList
          .locator("article")
          .first()
          .evaluate((el) => getComputedStyle(el).borderTopWidth);
        expect(articleBorder).toBe("0px");

        const recOpMain = page.locator(`.${walletCss.recOpMain}`).first();
        const opMain = await recOpMain.evaluate((el) => {
          const style = getComputedStyle(el);
          const strong = el.querySelector("strong");
          const firstSmall = el.querySelector("small");
          return {
            display: style.display,
            gap: style.gap,
            strongDisplay: strong ? getComputedStyle(strong).display : "",
            strongWeight: strong ? Number(getComputedStyle(strong).fontWeight) : 0,
            smallDisplay: firstSmall ? getComputedStyle(firstSmall).display : "",
          };
        });
        expect(opMain.display).toBe("grid");
        expect(opMain.gap).toBe("8px");
        expect(opMain.strongDisplay).toBe("block");
        expect(opMain.smallDisplay).toBe("block");
        expect(opMain.strongWeight).toBeGreaterThanOrEqual(800);

        const how = page.locator('[data-testid="reconciliation-how"]');
        const howSummaryWeight = Number(
          await how.locator("summary").evaluate((el) => getComputedStyle(el).fontWeight),
        );
        expect(howSummaryWeight).toBeGreaterThanOrEqual(700);
        const recMoreBorder = await page
          .locator(`.${walletCss.recMore}`)
          .evaluate((el) => getComputedStyle(el).borderBottomWidth);
        expect(recMoreBorder).toBe("1px");

        const formulaBg = await page
          .locator('[data-testid="reconciliation-formula"]')
          .evaluate((el) => getComputedStyle(el).backgroundColor);
        expect(formulaBg).toBe(offsetBg);
        const formulaWeight = Number(
          await page
            .locator('[data-testid="reconciliation-formula"]')
            .evaluate((el) => getComputedStyle(el).fontWeight),
        );
        expect(formulaWeight).toBeGreaterThanOrEqual(600);

        const howNote = how.locator(`.${walletCss.recHowNote}`).first();
        const noteStyle = await howNote.evaluate((el) => {
          const style = getComputedStyle(el);
          return {
            backgroundColor: style.backgroundColor,
            color: style.color,
            fontWeight: Number(style.fontWeight),
            fontSize: style.fontSize,
            paddingTop: style.paddingTop,
            paddingBottom: style.paddingBottom,
            marginBottom: style.marginBottom,
            marginTop: style.marginTop,
            borderRadius: style.borderRadius,
          };
        });
        expect(noteStyle.backgroundColor).toBe("rgba(0, 0, 0, 0)");
        expect(noteStyle.color).toBe(mutedColor);
        expect(noteStyle.fontWeight).toBe(400);
        expect(Number.parseFloat(noteStyle.marginTop)).toBeGreaterThanOrEqual(16);
        expect(Number.parseFloat(noteStyle.marginBottom)).toBe(0);
        expect(Number.parseFloat(noteStyle.paddingTop)).toBe(0);
        expect(Number.parseFloat(noteStyle.borderRadius)).toBe(0);

        const netRowBg = await page
          .locator('[data-testid="reconciliation-net"] th, [data-testid="reconciliation-net"] td')
          .first()
          .evaluate((el) => getComputedStyle(el).backgroundColor);
        expect(netRowBg).toBe(offsetBg);
        expect(netRowBg).not.toBe(softBg);

        const eventsNode = await page.locator('[data-testid="reconciliation-events"]').evaluate(
          (events) => {
            const pagination = document.querySelector('[data-testid="reconciliation-pagination"]');
            const howBlock = document.querySelector('[data-testid="reconciliation-how"]');
            if (!pagination || !howBlock) return { eventsBeforePagination: false, paginationBeforeHow: false };
            const eventsBeforePagination =
              (events.compareDocumentPosition(pagination) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
            const paginationBeforeHow =
              (pagination.compareDocumentPosition(howBlock) & Node.DOCUMENT_POSITION_FOLLOWING) !==
              0;
            return { eventsBeforePagination, paginationBeforeHow };
          },
        );
        expect(eventsNode.eventsBeforePagination).toBe(true);
        expect(eventsNode.paginationBeforeHow).toBe(true);

        if (vp.width === 390) {
          const presetsWrap = page.locator(`.${walletCss.recPresets}`);
          expect(await presetsWrap.evaluate((el) => getComputedStyle(el).flexWrap)).toBe("wrap");
          expect(await presetsWrap.evaluate((el) => getComputedStyle(el).display)).toBe("flex");

          const netCell = page.locator('[data-testid="settlement-1c-net"]').first();
          const netMobile = await netCell.evaluate((el) => {
            const style = getComputedStyle(el);
            return {
              marginTop: style.marginTop,
              paddingTop: style.paddingTop,
              borderTopWidth: style.borderTopWidth,
            };
          });
          expect(Number.parseFloat(netMobile.marginTop)).toBeGreaterThanOrEqual(8);
          expect(Number.parseFloat(netMobile.paddingTop)).toBeGreaterThanOrEqual(8);
          expect(netMobile.borderTopWidth).toBe("1px");

          const partnerHeadBg = await page
            .locator('[data-testid="settlement-1c"] tbody th')
            .first()
            .evaluate((el) => getComputedStyle(el).backgroundColor);
          expect(partnerHeadBg).toBe(offsetBg);
          expect(partnerHeadBg).not.toBe(softBg);
        }

        await assertNoOverflow(page);
        await page.close();
      });
    }
  }
});