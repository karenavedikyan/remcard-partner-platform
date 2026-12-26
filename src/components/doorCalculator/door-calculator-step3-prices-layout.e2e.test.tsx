/**
 * @vitest-environment jsdom
 * Playwright: шаг 3 «Цены за штуку» — ширина строки позиции, полотно без каталога @ 390 / 1386.
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { chromium, type Browser } from "playwright";
import { createElement, type ReactNode } from "react";
import type { DoorAccessoryCatalogItem, DoorCatalogModel } from "@/lib/doorCalculator";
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
  { width: 1386, height: 900, label: "1386" },
] as const;

const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");
const WIZARD_CSS = readFileSync(
  path.join(process.cwd(), "src/components/doorCalculator/door-wizard.css"),
  "utf8",
);

const model: DoorCatalogModel = {
  id: "m-prg",
  doorKey: "m-prg-key",
  name: "М-36",
  maker: "Тандор",
  colors: ["Снежно-белый"],
  coat: "ЭВО ПЭТ",
  price: 10_000,
  blades: [{ w: 800, from: 851, to: 940 }],
  section: "inter",
};

const accessories: DoorAccessoryCatalogItem[] = [
  {
    kind: "nal",
    name: "Наличник телескопический Снежно-белый ЭВО ПЭТ очень длинное название для проверки переноса",
    price: 580,
    doorKeys: ["m-prg-key"],
    lengthMm: 2100,
  },
  { kind: "hinge", name: "Петля универсальная U1", price: 175 },
];

function pageHtml(inner: string): string {
  return `<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${WIZARD_CSS}</style></head>
<body>${inner}</body></html>`;
}

async function mountStep3PricesHtml(): Promise<string> {
  cleanup();
  clearDoorWizardSession();
  writeDoorWizardSession({
    v: 1,
    openings: [{ ...newOpening(1), w: "900", h: "2050", depth: "120" }],
    step: 3,
    cur: 0,
    modelId: "m-prg",
    manual: { on: false, name: "", maker: "" },
    prices: { blade: 10_000 },
    pricesFor: "m-prg",
    accessoryPicks: {},
    disc: "",
    share: true,
    obj: { client: "", phone: "", address: "" },
    variants: [],
    vi: 0,
  });

  render(
    <DoorCalculatorWizard
      context="lk"
      catalog={[model]}
      catalogLoad={{ status: "ready" }}
      accessories={accessories}
      accessoriesLoad={{ status: "ready" }}
    />,
  );

  await waitFor(() => {
    expect(screen.getByText(/Цены за штуку/i)).toBeTruthy();
  });

  const root = document.querySelector('[data-testid="door-calculator-wizard"]');
  if (!root) throw new Error("door-calculator-wizard missing");
  return root.outerHTML;
}

describe("door calculator step 3 prices layout (Playwright)", () => {
  let browser: Browser;
  let artifactDir = "";

  beforeAll(async () => {
    artifactDir = mkdtempSync(path.join(os.tmpdir(), "door-calc-step3-prg-"));
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
    rmSync(artifactDir, { recursive: true, force: true });
  });

  afterEach(() => {
    cleanup();
    clearDoorWizardSession();
  });

  for (const vp of VIEWPORTS) {
    it(`строка позиции на ширину ячейки, полотно без подсказки ${vp.label}px`, async () => {
      const inner = await mountStep3PricesHtml();
      const file = path.join(artifactDir, `step3-prg-${vp.label}.html`);
      writeFileSync(file, pageHtml(inner));

      const page = await browser.newPage();
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto(`file://${file}`);
      // Блок «Цены за штуку» свёрнут: без раскрытия размеры ячеек не измеряются.
      await page.locator("details.pl summary").first().click();

      const blade = page.locator(".accrow--prg", {
        has: page.locator(".accrow__kind", { hasText: "Полотно" }),
      });
      expect(await blade.locator(".srow__pick").count()).toBe(0);
      expect(await blade.getByText(/Нет в каталоге/i).count()).toBe(0);

      const nal = page.locator(".accrow--prg", {
        has: page.locator(".accrow__kind", { hasText: "Наличник" }),
      });
      const pickName = nal.locator(".srow__pick-name");
      const cellBox = await nal.boundingBox();
      const nameBox = await pickName.boundingBox();
      expect(cellBox && nameBox).toBeTruthy();
      if (cellBox && nameBox) {
        expect(Math.abs(nameBox.width - cellBox.width)).toBeLessThan(2);
      }

      const actBelow = await page.evaluate(() => {
        const cells = Array.from(document.querySelectorAll(".accrow--prg"));
        const nalCell = cells.find((el) => {
          const kind = el.querySelector(".accrow__kind");
          return kind?.textContent?.trim() === "Наличник";
        });
        const pick = nalCell?.querySelector(".srow__pick--stack");
        const name = pick?.querySelector(".srow__pick-name");
        const act = pick?.querySelector(".srow__pick-act");
        if (!name || !act) return false;
        return act.getBoundingClientRect().top >= name.getBoundingClientRect().bottom - 1;
      });
      expect(actBelow).toBe(true);

      const sticksOut = await page.evaluate(() => {
        const grid = document.querySelector(".prg")!;
        const right = grid.getBoundingClientRect().right;
        return Array.from(grid.children).some((c) => c.getBoundingClientRect().right > right + 1);
      });
      expect(sticksOut).toBe(false);

      const scrollWide = await page.evaluate(() => {
        const el = document.documentElement;
        return el.scrollWidth > el.clientWidth + 1;
      });
      expect(scrollWide).toBe(false);

      await page.close();
    });
  }
});