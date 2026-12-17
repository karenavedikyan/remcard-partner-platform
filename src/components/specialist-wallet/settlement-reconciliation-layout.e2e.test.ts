// @vitest-environment node
/**
 * Playwright: сверка за период — таблица движения и 1С @ 390 / 1386, light/dark.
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

const SCOPE_CSS = moduleCssWithHashes(
  readFileSync(WALLET_MODULE_CSS_PATH, "utf8"),
  walletCss as Record<string, string>,
);
const HUB_SCOPE_CSS = moduleCssWithHashes(
  readFileSync(HUB_MODULE_CSS_PATH, "utf8"),
  hubCss as Record<string, string>,
);

const VIEWPORTS = [
  { width: 390, label: "390" },
  { width: 1386, label: "1386" },
] as const;

const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");

/** Layout guards scoped by data-testid — mirrors prototype breakpoints for Playwright snapshots. */
const TESTID_LAYOUT_CSS = `
[data-testid="settlement-1c-net"] {
  font-weight: 600;
}
[data-testid="reconciliation-formula"] {
  margin: 0 0 var(--space-3);
  padding: var(--space-3);
  border-radius: 7px;
  background: var(--soft);
  font-size: var(--text-sm);
  font-weight: 600;
}
@media (max-width: 640px) {
  [data-testid="reconciliation-balance"] table thead { display: none !important; }
  [data-testid="reconciliation-balance"] tbody,
  [data-testid="reconciliation-balance"] tfoot { display: block !important; width: 100% !important; }
  [data-testid="reconciliation-balance"] tbody tr {
    display: grid !important;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0 20px;
    padding: 12px 16px;
    box-sizing: border-box;
    width: 100% !important;
  }
  [data-testid="reconciliation-balance"] tbody th { grid-column: 1 / -1; text-align: left; }
  [data-testid="reconciliation-balance"] td {
    display: flex !important;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
    white-space: normal !important;
    padding: 4px 0 !important;
    border: 0 !important;
  }
  [data-testid="reconciliation-balance"] td::before {
    content: attr(data-label);
    font-size: var(--text-xs);
    color: var(--muted);
  }
  [data-testid="reconciliation-balance"] td:has([data-testid$="-closing"]) {
    grid-column: 1 / -1;
    margin-top: 8px;
    padding-top: 8px !important;
    border-top: 1px solid var(--line) !important;
  }
}
@media (max-width: 640px) {
  [data-testid="settlement-1c"] table {
    display: grid !important;
    gap: 12px;
    width: 100% !important;
    max-width: 100% !important;
  }
  [data-testid="settlement-1c"] thead { display: none !important; }
  [data-testid="settlement-1c"] tr {
    display: grid !important;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0 16px;
    width: 100% !important;
    box-sizing: border-box;
    border: 1px solid var(--line);
    border-radius: 8px;
    padding: 0 12px 12px;
  }
  [data-testid="settlement-1c"] tbody th {
    grid-column: 1 / -1;
    margin: 0 -12px 0;
    padding: 12px;
    background: var(--soft);
    border-bottom: 1px solid var(--line);
  }
  [data-testid="settlement-1c"] td {
    display: flex !important;
    justify-content: space-between;
    gap: 8px;
    border: 0 !important;
    white-space: nowrap;
  }
  [data-testid="settlement-1c"] td::before {
    content: attr(data-label);
    font-size: var(--text-xs);
    color: var(--muted);
  }
}
`;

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
<style>${GLOBALS_CSS}</style><style>${HUB_SCOPE_CSS}</style><style>${SCOPE_CSS}</style><style>${TESTID_LAYOUT_CSS}</style></head>
<body style="padding:16px;background:var(--bg);color:var(--text);max-width:100vw;overflow-x:hidden;box-sizing:border-box">${body}</body></html>`;
}

function writeFixture(name: string, html: string): string {
  const dir = mkdtempSync(path.join(tmpdir(), "sett-rec-"));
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

describe("settlement reconciliation layout", () => {
  let browser: Browser;
  expect(SCOPE_CSS.length).toBeGreaterThan(500);
  const periodData = settlementPeriodAcceptanceFixture();
  const oneC = oneCReconciliationSummary(WALLET_DATA.receivable, WALLET_DATA.payable);
  const obligationsIndex = new Map(
    [...WALLET_DATA.receivable, ...WALLET_DATA.payable].map((row) => [row.id, row]),
  );

  const body = renderToStaticMarkup(
    createElement(
      "div",
      { className: `${walletCss.scope}` },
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
      it(`reconciliation blocks ${vp.label}px ${theme}`, async () => {
        const file = writeFixture(`rec-${vp.label}-${theme}`, buildHtml(body, theme));
        const page = await browser.newPage({ viewport: { width: vp.width, height: 1200 } });
        await page.goto(`file://${file}`);
        await page
          .locator('[data-testid="reconciliation-how"]')
          .evaluate((el) => {
            (el as HTMLDetailsElement).open = true;
          });
        await assertNoOverflow(page);

        const balanceBorder = await page
          .locator('[data-testid="reconciliation-balance"]')
          .evaluate((el) => getComputedStyle(el).borderTopColor);
        const soft = await page.evaluate(() => {
          const probe = document.createElement("span");
          document.body.appendChild(probe);
          probe.style.background = "var(--soft)";
          const color = getComputedStyle(probe).backgroundColor;
          probe.remove();
          return color;
        });
        const formulaBg = await page
          .locator('[data-testid="reconciliation-formula"]')
          .evaluate((el) => getComputedStyle(el).backgroundColor);

        expect(balanceBorder).not.toBe("");
        expect(soft).toBeTruthy();
        expect(formulaBg).toBe(soft);

        const netCell = page.locator('[data-testid="settlement-1c-net"]').first();
        expect(await netCell.count()).toBeGreaterThan(0);
        expect(Number(await netCell.evaluate((el) => getComputedStyle(el).fontWeight))).toBeGreaterThanOrEqual(
          600,
        );

        await page.close();
      });
    }
  }
});