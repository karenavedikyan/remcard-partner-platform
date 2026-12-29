/**
 * @vitest-environment jsdom
 * Playwright: Д-10 — поиск и фильтры на шаге «Модель» @ 390 / 1386, light/dark.
 */
import "./door-calculator-vitest-mocks";
import { queryDoorCalcStep4Ready, waitForDoorCalcStep4 } from './door-calculator-test-helpers';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { chromium, type Browser, type Page } from "playwright";
import { createElement, type ReactNode } from "react";
import type { DoorCatalogModel } from "@/lib/doorCalculator";
import { newOpening } from "@/lib/doorCalculator/calc";
import { clearDoorWizardSession, writeDoorWizardSession } from "@/lib/doorCalculator/wizardSession";
import { DoorCalculatorWizard } from "./DoorCalculatorWizard";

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

const THEMES = ["light", "dark"] as const;

const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");
const WIZARD_CSS = readFileSync(
  path.join(process.cwd(), "src/components/doorCalculator/door-wizard.css"),
  "utf8",
);

const catalog: DoorCatalogModel[] = [
  {
    id: "i1",
    name: "Скандинавия Престиж",
    maker: "Тандор",
    colors: ["Белый снежный"],
    coat: "Эмаль",
    price: 9800,
    blades: [{ w: 800, from: 851, to: 940 }],
    section: "inter",
  },
  {
    id: "i2",
    name: "Графит Лайт",
    maker: "Волховец",
    colors: ["Графитовый"],
    coat: "ПЭТ",
    price: 12500,
    blades: null,
    section: "inter",
  },
  {
    id: "i3",
    name: "Классика Дуб",
    maker: "Тандор",
    colors: ["Дуб натуральный"],
    coat: "Эмаль",
    price: 11200,
    blades: null,
    section: "inter",
  },
];

function pageHtml(inner: string, theme: "light" | "dark"): string {
  const themeAttr = theme === "dark" ? ' data-theme="dark"' : "";
  return `<!DOCTYPE html><html lang="ru"${themeAttr}><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${WIZARD_CSS}</style></head>
<body>${inner}</body></html>`;
}

function seedStep3Session() {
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
}

function renderWizard() {
  seedStep3Session();
  render(
    <DoorCalculatorWizard context="lk" catalog={catalog} catalogLoad={{ status: "ready" }} />,
  );
}

async function wizardOuterHtml(): Promise<string> {
  await waitFor(() => expect(screen.getByTestId("door-search")).toBeTruthy());
  const root = document.querySelector('[data-testid="door-calculator-wizard"]');
  if (!root) throw new Error("door-calculator-wizard missing");
  return root.outerHTML;
}

async function expectPkBarStyled(page: Page): Promise<void> {
  const flex = await page
    .locator(".door-wizard .pc-pickfind")
    .evaluate((el) => getComputedStyle(el).display);
  expect(flex).toBe("flex");
}

describe("door calculator step 3 search and filters", () => {
  let browser: Browser;
  let artifactDir = "";
  let removeArtifactDir = false;

  beforeAll(async () => {
    artifactDir = mkdtempSync(path.join(os.tmpdir(), "door-calc-search-"));
    removeArtifactDir = true;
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
      it(`layout filtered grid ${vp.label}px ${theme}`, async () => {
        cleanup();
        const user = userEvent.setup();
        renderWizard();
        await user.type(screen.getByTestId("door-search"), "прест");
        await waitFor(() =>
          expect(screen.queryByRole("button", { name: /Графит Лайт/i })).toBeNull(),
        );
        const inner = await wizardOuterHtml();
        const file = path.join(artifactDir, `door-search-${vp.label}-${theme}.html`);
        writeFileSync(file, pageHtml(inner, theme), "utf8");

        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto(`file://${file}`);
        await expectPkBarStyled(page);
        expect(await page.getByTestId("door-search").inputValue()).toContain("прест");
        expect(await page.locator(".door-wizard .pc-card").count()).toBe(1);
        expect(
          await page.getByRole("button", { name: /Подтвердить выбор: Скандинавия Престиж/i }).count(),
        ).toBe(1);
        const overflow = await page.evaluate(() => ({
          doc: document.documentElement.scrollWidth,
          inner: window.innerWidth,
        }));
        expect(overflow.doc).toBeLessThanOrEqual(overflow.inner + 2);
        await page.close();
      });
    }
  }

  it("jsdom: search, filters, reset, model and calculate", async () => {
    const user = userEvent.setup();
    cleanup();
    renderWizard();

    await user.type(screen.getByTestId("door-search"), "прест");
    await waitFor(() =>
      expect(screen.getByTestId("pc-pick-i1")).toBeTruthy(),
    );
    expect(screen.queryByRole("button", { name: /Графит Лайт/i })).toBeNull();

    await user.clear(screen.getByTestId("door-search"));
    await user.type(screen.getByTestId("door-search"), "графитов");
    await waitFor(() => expect(screen.getByTestId("pc-pick-i2")).toBeTruthy());

    await user.clear(screen.getByTestId("door-search"));
    await user.click(screen.getByTestId("door-filters"));
    expect(screen.getByTestId("door-filter-panel").hidden).toBe(false);
    await user.click(screen.getByRole("button", { name: "Тандор", exact: true }));
    await user.click(screen.getByRole("button", { name: "Эмаль", exact: true }));
    const panel = screen.getByTestId("door-filter-panel");
    await user.type(panel.querySelector('input[placeholder="0"]') as HTMLInputElement, "10000");
    await user.type(panel.querySelector('input[placeholder="∞"]') as HTMLInputElement, "11300");
    await waitFor(() => expect(screen.getByTestId("pc-pick-i3")).toBeTruthy());
    expect(screen.queryByRole("button", { name: /Графит/i })).toBeNull();
    expect(screen.getAllByTestId("door-chip").length).toBe(4);

    await user.click(screen.getAllByTestId("door-reset")[0]);
    await waitFor(() => expect(screen.queryAllByTestId("door-chip").length).toBe(0));

    await user.type(screen.getByTestId("door-search"), "zzz");
    await waitFor(() => expect(screen.getByTestId("door-none")).toBeTruthy());
    await user.click(screen.getAllByTestId("door-reset")[0]);
    await waitFor(() => expect(screen.queryByTestId("door-none")).toBeNull());

    await user.clear(screen.getByTestId("door-search"));
    await user.type(screen.getByTestId("door-search"), "сканд");
    await user.click(screen.getByTestId("pc-pick-i1"));
    await waitFor(() => expect(screen.queryByTestId("door-picker")).toBeNull());
    await user.click(screen.getByTestId("door-wizard-bar-next"));
    await waitFor(() =>
      expect(queryDoorCalcStep4Ready()).toBeTruthy(),
    );
  });
});