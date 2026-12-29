/**
 * @vitest-environment jsdom
 * Д-16: шаг «Расчёт готов» на 360 px в кабинете.
 */
import "./door-calculator-vitest-mocks";
import { queryDoorCalcStep4Ready, waitForDoorCalcStep4 } from './door-calculator-test-helpers';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser, type Page } from "playwright";
import { newOpening } from "@/lib/doorCalculator/calc";
import type { DoorCatalogModel } from "@/lib/doorCalculator";
import {
  clearDoorWizardSession,
  writeDoorWizardSession,
  type DoorWizardSessionPayload,
} from "@/lib/doorCalculator/wizardSession";
import { DoorCalculatorWizard } from "./DoorCalculatorWizard";

const VIEWPORTS = [
  { width: 360, height: 800, label: "360" },
  { width: 390, height: 844, label: "390" },
  { width: 768, height: 900, label: "768" },
  { width: 1386, height: 719, label: "1386" },
] as const;

const THEMES = ["light", "dark"] as const;

const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");
const WIZARD_CSS = readFileSync(
  path.join(process.cwd(), "src/components/doorCalculator/door-wizard.css"),
  "utf8",
);

const MOCK_RATES = [
  { code: "inst_swing", name: "Установка распашной", unit: "шт", price: 10_000 },
  { code: "measure", name: "Замер", unit: "выезд", price: 2_000 },
] as const;

const model: DoorCatalogModel = {
  id: "i1",
  name: "Скандинавия",
  maker: "Тандор",
  price: 9800,
  blades: [{ w: 800, from: 851, to: 940 }],
  section: "inter",
};

const prices = {
  blade: 9800,
  box: 1200,
  d100: 890,
  nal: 580,
  hinge: 210,
  handle: 1500,
  lock: 900,
  coupe: 3500,
};

function baseSession(calcMode: DoorWizardSessionPayload["calcMode"]): DoorWizardSessionPayload {
  return {
    v: 1,
    openings: [{ ...newOpening(1), w: "900", h: "2100", depth: "250" }],
    step: 4,
    cur: 0,
    modelId: "i1",
    manual: { on: false, name: "", maker: "" },
    prices,
    pricesFor: "i1",
    disc: "",
    share: true,
    obj: { client: "Клиент", phone: "", address: "" },
    variants: [],
    vi: 0,
    calcMode,
  };
}

function pageHtml(inner: string, theme: "light" | "dark"): string {
  const themeAttr = theme === "dark" ? ' data-theme="dark"' : "";
  return `<!DOCTYPE html><html lang="ru"${themeAttr}><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${WIZARD_CSS}</style></head>
<body>${inner}</body></html>`;
}

async function assertNoPageOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    inner: window.innerWidth,
  }));
  expect(overflow.doc).toBeLessThanOrEqual(overflow.inner + 2);
}

async function assertEditButtonsFit(page: Page, viewportWidth: number): Promise<void> {
  const side = page.locator(".res__side");
  expect(await side.count()).toBe(1);
  const sideBox = await side.boundingBox();
  expect(sideBox?.width ?? 0).toBeLessThanOrEqual(viewportWidth + 2);
  expect((sideBox?.x ?? 0) + (sideBox?.width ?? 0)).toBeLessThanOrEqual(viewportWidth + 2);

  const sumc = page.locator(".sumc");
  const sumcBox = await sumc.boundingBox();
  expect(sumcBox?.width ?? 0).toBeLessThanOrEqual(viewportWidth + 2);
  expect((sumcBox?.x ?? 0) + (sumcBox?.width ?? 0)).toBeLessThanOrEqual(viewportWidth + 2);

  const buttons = page.locator(".res__edit .btn");
  const n = await buttons.count();
  expect(n).toBeGreaterThanOrEqual(2);
  for (let i = 0; i < n; i++) {
    const btn = buttons.nth(i);
    const fit = await btn.evaluate((el) => ({
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
      right: el.getBoundingClientRect().right,
      left: el.getBoundingClientRect().left,
    }));
    expect(fit.scrollWidth, `button ${i} internal overflow`).toBeLessThanOrEqual(fit.clientWidth + 1);
    expect(fit.left).toBeGreaterThanOrEqual(-2);
    expect(fit.right).toBeLessThanOrEqual(viewportWidth + 2);
  }
}

async function mountStep4Html(
  calcMode: "doors_only" | "doors_and_install",
  withRates: boolean,
): Promise<string> {
  clearDoorWizardSession();
  writeDoorWizardSession(baseSession(calcMode));
  render(
    <DoorCalculatorWizard
      context="lk"
      catalog={[model]}
      catalogLoad={{ status: "ready" }}
      doorRates={withRates ? [...MOCK_RATES] : undefined}
      doorRatesLoad={withRates ? { status: "ready" } : undefined}
    />,
  );
  await waitForDoorCalcStep4();
  const root = document.querySelector('[data-testid="door-calculator-wizard"]');
  if (!root) throw new Error("door-calculator-wizard missing");
  return root.outerHTML;
}

describe("door calculator D-16 result step 360px", () => {
  let browser: Browser;
  let artifactDir = "";

  beforeAll(async () => {
    artifactDir = mkdtempSync(path.join(os.tmpdir(), "door-calc-d16-"));
    mkdirSync(artifactDir, { recursive: true });
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
    if (artifactDir) rmSync(artifactDir, { recursive: true, force: true });
  });

  afterEach(() => {
    cleanup();
    clearDoorWizardSession();
  });

  const scenarios = [
    { id: "doors-only", calcMode: "doors_only" as const, withRates: false },
    { id: "with-services", calcMode: "doors_and_install" as const, withRates: true },
  ];

  for (const scenario of scenarios) {
    for (const theme of THEMES) {
      for (const vp of VIEWPORTS) {
        it(`${scenario.id} ${vp.label}px ${theme}`, async () => {
          const inner = await mountStep4Html(scenario.calcMode, scenario.withRates);
          const file = path.join(artifactDir, `d16-${scenario.id}-${vp.label}-${theme}.html`);
          writeFileSync(file, pageHtml(inner, theme));

          const page = await browser.newPage();
          await page.setViewportSize({ width: vp.width, height: vp.height });
          await page.goto(`file://${file}`);
          await assertNoPageOverflow(page);
          await assertEditButtonsFit(page, vp.width);
          await page.close();
        });
      }
    }
  }
});