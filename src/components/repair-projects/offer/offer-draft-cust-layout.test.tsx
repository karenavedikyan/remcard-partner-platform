/**
 * Playwright: блок «Кому» на КП черновика не шире панели rt-offer-set; мастер «Заказчик» без регрессии.
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser, type Page } from "playwright";
import { WizardCustomerPicker } from "@/components/repair-projects/wizard/WizardCustomerPicker";
import { wizardCliTestRow } from "@/components/repair-projects/wizard/wizard-cli-test-support";
import type { WizardCustomerKind, WizardCustomerMode } from "@/lib/repair-projects/wizard-types";

const VIEWPORTS = [1386, 1024, 390] as const;

const RT_CSS = readFileSync(
  path.join(process.cwd(), "src/components/repair-projects/repair-projects.global.css"),
  "utf8",
);
const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");

const noop = () => {};

function pickerProps(
  custMode: WizardCustomerMode,
  custKind: WizardCustomerKind = "person",
) {
  return {
    custMode,
    custKind,
    clientAppealId: custMode === "existing" ? "a1" : "",
    members: [{ name: custMode === "new" ? "Пётр" : "", main: true }],
    org: custKind === "org" ? "ООО Тест" : "",
    laterModeLabel: "Без имени",
    hideMasterHints: true,
    requireExplicitClient: true,
    onCustMode: noop,
    onCustKind: noop,
    onClientAppealId: noop,
    onMembers: noop,
    onOrg: noop,
    cliPreview: {
      rowsByBucket: {
        active: [
          wizardCliTestRow({
            id: "a1",
            appealTitle: "Иван · в RemCard",
            requestText: "Межкомнатные двери",
          }),
        ],
      },
    },
  };
}

function offerSetHtml(custMode: WizardCustomerMode, custKind?: WizardCustomerKind): string {
  const body = renderToStaticMarkup(
    createElement(
      "div",
      { className: "rt-offer", "data-testid": "rt-offer-page" },
      createElement(
        "div",
        { className: "rt-offer-grid" },
        createElement("div", {
          className: "panel rt-offer-sheet",
          style: { minHeight: "480px" },
        }),
        createElement(
          "section",
          { className: "panel stack rt-offer-set", "data-testid": "rt-offer-set" },
          createElement("h3", null, "Что в предложении"),
          createElement(
            "div",
            { className: "stack rt-offer-draft-cust", "data-testid": "rt-offer-draft-cust" },
            createElement("p", { className: "rt-label" }, "Кому"),
            createElement(WizardCustomerPicker, pickerProps(custMode, custKind)),
          ),
          createElement(
            "label",
            { className: "field" },
            "Имя на листе",
            createElement("input", { defaultValue: "" }),
          ),
        ),
      ),
    ),
  );
  return buildHtml(body);
}

function wizardCustomerHtml(): string {
  const body = renderToStaticMarkup(
    createElement(
      "div",
      { className: "rt-section rt-wizard", "data-testid": "rt-wizard-customer" },
      createElement(WizardCustomerPicker, {
        ...pickerProps("new", "person"),
        hideMasterHints: false,
      }),
    ),
  );
  return buildHtml(body);
}

function buildHtml(body: string): string {
  return `<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${RT_CSS}</style></head>
<body class="rt-scope"><div style="padding:12px;max-width:100%;box-sizing:border-box">${body}</div></body></html>`;
}

async function assertNoPageOverflow(page: Page) {
  const metrics = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    inner: window.innerWidth,
  }));
  expect(metrics.doc).toBeLessThanOrEqual(metrics.inner + 2);
}

async function assertCustBlockWithinPanel(page: Page) {
  const ok = await page.evaluate(() => {
    const panel = document.querySelector('[data-testid="rt-offer-set"]');
    const cust = document.querySelector('[data-testid="rt-offer-draft-cust"]');
    if (!panel || !cust) return false;
    const maxRight = panel.getBoundingClientRect().right;
    const nodes = [cust, ...cust.querySelectorAll("*")];
    for (const el of nodes) {
      if (!(el instanceof HTMLElement)) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 1 && r.height < 1) continue;
      if (r.right > maxRight + 1) return false;
    }
    return true;
  });
  expect(ok).toBe(true);
}

describe("offer draft cust layout (playwright)", () => {
  let browser: Browser;
  let fixtureDir = "";

  beforeAll(async () => {
    browser = await chromium.launch();
    fixtureDir = mkdtempSync(path.join(tmpdir(), "rt-offer-cust-"));
  });

  afterAll(async () => {
    await browser?.close();
    if (fixtureDir) rmSync(fixtureDir, { recursive: true, force: true });
  });

  function writeFixture(name: string, html: string): string {
    const file = path.join(fixtureDir, `${name}.html`);
    writeFileSync(file, html, "utf8");
    return file;
  }

  const modes: Array<{
    id: string;
    mode: WizardCustomerMode;
    kind?: WizardCustomerKind;
  }> = [
    { id: "existing", mode: "existing" },
    { id: "new-person", mode: "new", kind: "person" },
    { id: "new-group", mode: "new", kind: "group" },
    { id: "new-org", mode: "new", kind: "org" },
    { id: "later", mode: "later" },
  ];

  for (const width of VIEWPORTS) {
    for (const { id, mode, kind } of modes) {
      it(`cust ${id} fits rt-offer-set at ${width}px`, async () => {
        const file = writeFixture(`${width}-${id}`, offerSetHtml(mode, kind));
        const page = await browser.newPage({ viewport: { width, height: 900 } });
        await page.goto(`file://${file}`);
        await assertNoPageOverflow(page);
        await assertCustBlockWithinPanel(page);
        await page.close();
      });
    }
  }

  it("wizard customer step keeps three customer-kind options in one row at 1386px", async () => {
    const file = writeFixture("wizard-1386", wizardCustomerHtml());
    const page = await browser.newPage({ viewport: { width: 1386, height: 900 } });
    await page.goto(`file://${file}`);
    const cols = await page.evaluate(() => {
      const el = document.querySelector(".rt-wizard .rt-choice--3");
      if (!el) return "";
      return getComputedStyle(el).gridTemplateColumns;
    });
    expect(cols).toMatch(/repeat\(3|minmax/);
    const boxes = await page.locator(".rt-wizard .rt-choice--3 .rt-radio").evaluateAll((nodes) =>
      nodes.map((n) => n.getBoundingClientRect().top),
    );
    expect(boxes.length).toBe(3);
    expect(Math.max(...boxes) - Math.min(...boxes)).toBeLessThan(8);
    await page.close();
  });
});