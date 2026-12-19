/**
 * Playwright: экран «Для какого заказчика КП?» @ 390 / 1386.
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser } from "playwright";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { WizardStepOfferWho } from "@/components/repair-projects/wizard/WizardStepOfferWho";
import { wizardCliTestRow } from "@/components/repair-projects/wizard/wizard-cli-test-support";

const VIEWPORTS = [
  { width: 390, label: "390" },
  { width: 1386, label: "1386" },
] as const;

const RT_CSS = readFileSync(
  path.join(process.cwd(), "src/components/repair-projects/repair-projects.global.css"),
  "utf8",
);
const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");

function buildHtml(body: string): string {
  return `<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${RT_CSS}</style></head>
<body class="rt-scope"><div class="panel stack" style="padding:20px;max-width:720px">${body}</div></body></html>`;
}

describe("wizard offer-who layout e2e", () => {
  let browser: Browser;
  let fixturePath = "";

  beforeAll(async () => {
    browser = await chromium.launch();
    const body = renderToStaticMarkup(
      createElement(WizardStepOfferWho, {
        custMode: "existing",
        custKind: "person",
        clientAppealId: "",
        members: [{ name: "", main: true }],
        org: "",
        error: "",
        creating: false,
        onCustMode: () => {},
        onCustKind: () => {},
        onClientAppealId: () => {},
        onMembers: () => {},
        onOrg: () => {},
        onBackToPlan: () => {},
        onConfirmOffer: () => {},
        cliPreview: {
          rowsByBucket: {
            active: [wizardCliTestRow({ id: "c1", appealTitle: "Заказчик" })],
          },
        },
      }),
    );
    const dir = mkdtempSync(path.join(tmpdir(), "rt-offer-who-"));
    fixturePath = path.join(dir, "index.html");
    writeFileSync(fixturePath, buildHtml(body), "utf8");
  });

  afterAll(async () => {
    if (fixturePath) {
      rmSync(path.dirname(fixturePath), { recursive: true, force: true });
    }
    await browser.close();
  });

  it.each(VIEWPORTS)("no horizontal overflow at $label", async ({ width }) => {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    await page.goto(`file://${fixturePath}`);
    const hasHost = await page.evaluate(
      () =>
        Boolean(
          document.querySelector("[data-testid='rt-offer-who']") &&
            document.querySelector("[data-testid='rt-offer-who-go']"),
        ),
    );
    expect(hasHost).toBe(true);
    const overflow = await page.evaluate(() => {
      const doc = document.documentElement;
      return doc.scrollWidth > doc.clientWidth + 1;
    });
    expect(overflow).toBe(false);
    await page.close();
  });
});