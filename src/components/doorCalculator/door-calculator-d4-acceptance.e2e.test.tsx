/**
 * @vitest-environment jsdom
 * Playwright: приёмка Д-4 — шаг «Модель», смена типа проёма, предложение в кабинете @ 390 / 1386, light/dark.
 * Стили из файлов приложения (globals, door-wizard, door-offer, AppShell).
 */
import "./door-calculator-vitest-mocks";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { chromium, type Browser } from "playwright";
import { createElement, type ReactNode } from "react";
import type { DoorCatalogModel } from "@/lib/doorCalculator";
import { newOpening } from "@/lib/doorCalculator/calc";
import { buildOfferPayload, encodeOfferPayload } from "@/lib/doorCalculator/offer";
import {
  clearDoorWizardSession,
  writeDoorWizardSession,
} from "@/lib/doorCalculator/wizardSession";
import { DoorCalculatorWizard } from "./DoorCalculatorWizard";
import { DoorOfferPage } from "./DoorOfferPage";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: ReactNode;
    [key: string]: unknown;
  }) => createElement("a", { href, ...rest }, children),
}));

const VIEWPORTS = [
  { width: 390, height: 844, label: "390" },
  { width: 1386, height: 719, label: "1386" },
] as const;

const OFFER_SHEET_WIDTHS = [901, 1024, 1280, 1386] as const;

const THEMES = ["light", "dark"] as const;

const LONG_NAME_SPACES =
  "Скандинавия Премиум Северное стекло матовое с очень длинным названием для переноса";
const LONG_NAME_NO_SPACES =
  "СкандинавияПремиумСеверноеСтеклоМатовоеОченьДлинноеНазваниеБезПробеловДляПереносаКарточек";

const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");
const WIZARD_CSS = readFileSync(
  path.join(process.cwd(), "src/components/doorCalculator/door-wizard.css"),
  "utf8",
);
const OFFER_CSS = readFileSync(
  path.join(process.cwd(), "src/components/doorCalculator/door-offer.css"),
  "utf8",
);
const interModel: DoorCatalogModel = {
  id: "i1",
  name: LONG_NAME_SPACES,
  maker: "Тандор",
  color: "#e9e4da",
  photoUrl:
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='80'%3E%3Crect fill='%23ccc' width='40' height='80'/%3E%3C/svg%3E",
  price: 9800,
  blades: [{ w: 800, from: 851, to: 940 }],
  section: "inter",
};

const interModelNoSpaces: DoorCatalogModel = {
  ...interModel,
  id: "i2",
  name: LONG_NAME_NO_SPACES,
};

const entryModel: DoorCatalogModel = {
  id: "e1",
  name: "Входная модель",
  maker: "B",
  price: 2000,
  blades: null,
  section: "entry",
};

function resolveArtifactDir(): string {
  const fromEnv = process.env.DOOR_CALC_D4_SNAP_DIR?.trim();
  if (fromEnv) {
    mkdirSync(fromEnv, { recursive: true });
    return fromEnv;
  }
  return mkdtempSync(path.join(os.tmpdir(), "door-calc-d4-snap-"));
}

async function expectMcardsWithinViewport(page: import("playwright").Page): Promise<void> {
  const overflow = await page.evaluate(() => {
    const inner = window.innerWidth;
    const bad: number[] = [];
    document.querySelectorAll(".door-wizard .mcard").forEach((el, i) => {
      const right = el.getBoundingClientRect().right;
      if (right > inner + 1) bad.push(i);
    });
    return bad;
  });
  expect(overflow).toEqual([]);
}

function pageHtml(inner: string, theme: "light" | "dark", extraCss = ""): string {
  const themeAttr = theme === "dark" ? ' data-theme="dark"' : "";
  return `<!DOCTYPE html><html lang="ru"${themeAttr}><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style>${extraCss}</head>
<body>${inner}</body></html>`;
}

function cabinetOfferHtml(inner: string, theme: "light" | "dark"): string {
  const themeAttr = theme === "dark" ? ' data-theme="dark"' : "";
  const shellCss = `
.cabinet-shell{display:grid;grid-template-columns:var(--sidebar-width,14.875rem) minmax(0,1fr);min-width:0;min-height:100vh}
.cabinet-nav{background:var(--surface);border-right:1px solid var(--line);padding:1rem;font-weight:800}
.cabinet-main{min-width:0;position:relative;display:flex;flex-direction:column}
.cabinet-topbar{
  position:fixed;left:var(--sidebar-width,14.875rem);right:0;top:0;z-index:10;
  min-height:var(--topbar-height,4.75rem);box-sizing:border-box;
  display:flex;align-items:center;padding:0 1.625rem;font-weight:800;
  background:var(--surface);border-bottom:1px solid var(--line);
}`;
  return `<!DOCTYPE html><html lang="ru"${themeAttr}><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${OFFER_CSS}</style><style>${shellCss}</style></head>
<body><div class="cabinet-shell"><aside class="cabinet-nav" data-testid="cabinet-nav">Меню кабинета</aside>
<div class="cabinet-main"><header class="cabinet-topbar" data-cabinet-sticky-topbar data-testid="cabinet-topbar">Шапка кабинета</header>
<div class="cabinet-offer-host">${inner}</div></div></div></body></html>`;
}

async function expectOfferSheetBesidePanel(page: import("playwright").Page): Promise<void> {
  expect(await page.locator(".door-offer .openings-table").count()).toBeGreaterThan(0);
  const layout = await page.evaluate(() => {
    const panel = document.querySelector<HTMLElement>(".door-offer .screen");
    const sheet = document.querySelector<HTMLElement>(".door-offer .page");
    const table = document.querySelector<HTMLElement>(".door-offer .openings-table");
    if (!panel || !sheet || !table) return null;
    const p = panel.getBoundingClientRect();
    const s = sheet.getBoundingClientRect();
    const t = table.getBoundingClientRect();
    const inner = window.innerWidth;
    return {
      panelRight: p.right,
      sheetLeft: s.left,
      sheetRight: s.right,
      tableRight: t.right,
      inner,
    };
  });
  expect(layout).toBeTruthy();
  if (!layout) throw new Error("offer layout missing");
  expect(layout.sheetLeft).toBeGreaterThanOrEqual(layout.panelRight - 2);
  expect(layout.sheetRight).toBeLessThanOrEqual(layout.inner + 1);
  expect(layout.tableRight).toBeLessThanOrEqual(layout.inner + 1);
  expect(layout.tableRight).toBeLessThanOrEqual(layout.sheetRight + 1);
}

async function expectPdfButtonNotUnderTopbar(page: import("playwright").Page): Promise<void> {
  const pdf = page.getByRole("button", { name: /Сохранить как PDF/i });
  const hitOwn = await pdf.evaluate((btn) => {
    const r = btn.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const top = document.elementFromPoint(x, y);
    return top === btn || (top instanceof Node && btn.contains(top));
  });
  expect(hitOwn).toBe(true);

  const topbar = page.getByTestId("cabinet-topbar");
  const overlaps = await page.evaluate(() => {
    const btn = document.querySelector<HTMLButtonElement>("#print");
    const bar = document.querySelector("[data-testid='cabinet-topbar']");
    if (!btn || !bar) return true;
    const b = btn.getBoundingClientRect();
    const cx = b.left + b.width / 2;
    const cy = b.top + b.height / 2;
    const hit = document.elementFromPoint(cx, cy);
    return hit === bar || (hit instanceof Node && bar.contains(hit));
  });
  expect(overlaps).toBe(false);

  const topbarBox = await topbar.boundingBox();
  const btnBox = await pdf.boundingBox();
  expect(topbarBox).toBeTruthy();
  expect(btnBox).toBeTruthy();
  if (!topbarBox || !btnBox) throw new Error("bounding box missing");
  expect(btnBox.y).toBeGreaterThanOrEqual(topbarBox.y + topbarBox.height - 2);
}

async function mountStep3Html(catalog: DoorCatalogModel[]): Promise<string> {
  cleanup();
  clearDoorWizardSession();
  writeDoorWizardSession({
    v: 1,
    openings: [newOpening(1)],
    step: 3,
    cur: 0,
    modelId: null,
    manual: { on: false, name: "", maker: "" },
    prices: {},
    pricesFor: null,
    disc: "",
    share: true,
    obj: { client: "", phone: "", address: "" },
    variants: [],
    vi: 0,
  });

  render(
    <DoorCalculatorWizard
      context="lk"
      catalog={catalog}
      catalogLoad={{ status: "ready" }}
    />,
  );

  await waitFor(() => {
    expect(screen.getByRole("heading", { name: /Какая модель/i })).toBeTruthy();
  });

  const root = document.querySelector('[data-testid="door-calculator-wizard"]');
  if (!root) throw new Error("door-calculator-wizard missing");
  return root.outerHTML;
}

async function mountOfferHtml(theme: "light" | "dark"): Promise<string> {
  cleanup();
  const model = {
    id: "i1",
    name: "Модель",
    maker: "A",
    price: 0,
    blades: null,
    section: "inter" as const,
  };
  const payload = buildOfferPayload(
    [newOpening(1)],
    model,
    { blade: 1 },
    0,
    true,
    { client: "", phone: "", address: "" },
  );
  window.location.hash = encodeOfferPayload(payload);

  render(
    <DoorOfferPage
      context="lk"
      initialPartner={{
        company: "Компания",
        manager: "",
        phone: "",
        messenger: "",
        email: "",
        site: "",
        address: "",
        note: "",
        logo: "",
      }}
    />,
  );

  await waitFor(() =>
    expect(screen.getByRole("heading", { name: /Профиль партнёра/i })).toBeTruthy(),
  );

  const root = document.querySelector('[data-testid="door-offer-page"]');
  if (!root) throw new Error("door-offer-page missing");
  return root.outerHTML;
}

describe("door calculator D-4 acceptance (Playwright)", () => {
  let browser: Browser;
  let artifactDir = "";
  let removeArtifactDir = false;

  beforeAll(async () => {
    artifactDir = resolveArtifactDir();
    removeArtifactDir = !process.env.DOOR_CALC_D4_SNAP_DIR?.trim();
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
    clearDoorWizardSession();
  });

  for (const theme of THEMES) {
    for (const vp of VIEWPORTS) {
      it(`long-name with spaces ${vp.label}px ${theme}`, async () => {
        const inner = await mountStep3Html([interModel, interModelNoSpaces, entryModel]);
        const file = path.join(artifactDir, `d4-step3-spaces-${vp.label}-${theme}.html`);
        writeFileSync(file, pageHtml(inner, theme, `<style>${WIZARD_CSS}</style>`));

        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto(`file://${file}`);
        await expectMcardsWithinViewport(page);
        await page.screenshot({
          path: path.join(artifactDir, `d4-step3-spaces-${vp.label}-${theme}.png`),
          fullPage: false,
        });
        await page.close();
      });

      it(`long-name without spaces ${vp.label}px ${theme}`, async () => {
        const inner = await mountStep3Html([interModelNoSpaces, interModel]);
        const file = path.join(artifactDir, `d4-step3-nospace-${vp.label}-${theme}.html`);
        writeFileSync(file, pageHtml(inner, theme, `<style>${WIZARD_CSS}</style>`));

        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto(`file://${file}`);
        await expectMcardsWithinViewport(page);
        await page.screenshot({
          path: path.join(artifactDir, `d4-step3-nospace-${vp.label}-${theme}.png`),
          fullPage: false,
        });
        await page.close();
      });
    }

    for (const width of OFFER_SHEET_WIDTHS) {
      it(`offer sheet beside panel at ${width}px ${theme}`, async () => {
        const inner = await mountOfferHtml(theme);
        const file = path.join(artifactDir, `d4-offer-sheet-${width}-${theme}.html`);
        writeFileSync(file, cabinetOfferHtml(inner, theme));

        const page = await browser.newPage({ viewport: { width, height: 900 } });
        await page.goto(`file://${file}`);
        await expectOfferSheetBesidePanel(page);
        await expectPdfButtonNotUnderTopbar(page);
        await page.screenshot({
          path: path.join(artifactDir, `d4-offer-sheet-${width}-${theme}.png`),
          fullPage: false,
        });
        await page.close();
      });
    }

    it(`offer partner panel clear of cabinet nav ${theme}`, async () => {
      const inner = await mountOfferHtml(theme);
      const file = path.join(artifactDir, `d4-offer-panel-${theme}.html`);
      writeFileSync(file, cabinetOfferHtml(inner, theme));

      const page = await browser.newPage({ viewport: { width: 1386, height: 719 } });
      await page.goto(`file://${file}`);
      const panel = page.locator(".door-offer .edit h2");
      const nav = page.getByTestId("cabinet-nav");
      const boxPanel = await panel.boundingBox();
      const boxNav = await nav.boundingBox();
      expect(boxPanel).toBeTruthy();
      expect(boxNav).toBeTruthy();
      if (!boxPanel || !boxNav) throw new Error("bounding box missing");
      expect(boxPanel.x).toBeGreaterThanOrEqual(boxNav.x + boxNav.width - 2);
      const left = await page.locator(".door-offer.ctx-lk .screen").evaluate((el) =>
        getComputedStyle(el).left,
      );
      expect(parseFloat(left)).toBeGreaterThan(100);
      await expectPdfButtonNotUnderTopbar(page);
      await page.screenshot({
        path: path.join(artifactDir, `d4-offer-panel-${theme}.png`),
        fullPage: false,
      });
      await page.close();
    });
  }

  it("inter model cleared after switching opening type to entry (step 3)", async () => {
    cleanup();
    clearDoorWizardSession();
    writeDoorWizardSession({
      v: 1,
      openings: [{ ...newOpening(1), type: "inter" }],
      step: 2,
      cur: 0,
      modelId: "i1",
      manual: { on: false, name: "", maker: "" },
      prices: { blade: 100 },
      pricesFor: "i1",
      disc: "",
      share: true,
      obj: { client: "", phone: "", address: "" },
      variants: [],
      vi: 0,
    });

    render(
      <DoorCalculatorWizard
        context="lk"
        catalog={[interModel, entryModel]}
        catalogLoad={{ status: "ready" }}
      />,
    );

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /Входная/i }));
    await user.click(screen.getByRole("button", { name: /Далее: модель/i }));
    await waitFor(() => screen.getByRole("heading", { name: /Какая модель/i }));
    expect(screen.getByRole("button", { name: /Рассчитать/i })).toBeDisabled();
    expect(document.querySelector(".door-wizard .mcard.is-on")).toBeNull();

    const root = document.querySelector('[data-testid="door-calculator-wizard"]');
    expect(root).toBeTruthy();
    const file = path.join(artifactDir, "d4-opening-type-cleared.html");
    writeFileSync(file, pageHtml(root!.outerHTML, "light", `<style>${WIZARD_CSS}</style>`));

    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.goto(`file://${file}`);
    expect(await page.getByRole("button", { name: /Рассчитать/i }).isDisabled()).toBe(true);
    await page.screenshot({
      path: path.join(artifactDir, "d4-opening-type-cleared-390-light.png"),
      fullPage: false,
    });
    await page.close();
  });
});