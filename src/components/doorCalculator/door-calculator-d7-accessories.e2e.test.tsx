/**
 * @vitest-environment jsdom
 * Playwright: приёмка Д-7 — комплектующие из каталога @ 390 / 1386, light/dark.
 */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { chromium, type Browser } from "playwright";
import { createElement, type ReactNode } from "react";
import type { DoorAccessoryCatalogItem, DoorCatalogModel } from "@/lib/doorCalculator";
import { newOpening } from "@/lib/doorCalculator/calc";
import { buildOfferPayload } from "@/lib/doorCalculator/offer";
import {
  clearDoorWizardSession,
  writeDoorWizardSession,
} from "@/lib/doorCalculator/wizardSession";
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

const THEMES = ["light", "dark"] as const;

const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");
const WIZARD_CSS = readFileSync(
  path.join(process.cwd(), "src/components/doorCalculator/door-wizard.css"),
  "utf8",
);

const model: DoorCatalogModel = {
  id: "m-d7",
  doorKey: "m-d7-key",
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
    name: "Наличник телескопический Снежно-белый ЭВО ПЭТ",
    price: 580,
    doorKeys: ["m-d7-key"],
    lengthMm: 2100,
  },
  {
    kind: "nal",
    name: "Наличник телескопический Снежно-белый ЭВО ПЭТ люкс",
    price: 810,
    doorKeys: ["m-d7-key"],
    lengthMm: 2300,
  },
  { kind: "hinge", name: "Петля универсальная U1", price: 175 },
  { kind: "hinge", name: "Петля врезная TD100", price: 210 },
  { kind: "handle", name: "Ручка дверная FLAT", price: 1610 },
  { kind: "lock", name: "Замок под цилиндр TDLB", price: 710 },
];

function resolveArtifactDir(): string {
  const fromEnv = process.env.DOOR_CALC_D7_SNAP_DIR?.trim();
  if (fromEnv) {
    mkdirSync(fromEnv, { recursive: true });
    return fromEnv;
  }
  return mkdtempSync(path.join(os.tmpdir(), "door-calc-d7-snap-"));
}

function pageHtml(inner: string, theme: "light" | "dark"): string {
  const themeAttr = theme === "dark" ? ' data-theme="dark"' : "";
  return `<!DOCTYPE html><html lang="ru"${themeAttr}><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${WIZARD_CSS}</style></head>
<body>${inner}</body></html>`;
}

async function mountStep4Html(): Promise<string> {
  cleanup();
  clearDoorWizardSession();
  writeDoorWizardSession({
    v: 1,
    openings: [{ ...newOpening(1), w: "900", h: "2050", depth: "120" }],
    step: 4,
    cur: 0,
    modelId: "m-d7",
    manual: { on: false, name: "", maker: "" },
    prices: {},
    pricesFor: null,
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
    expect(screen.getByRole("heading", { name: /Расчёт готов/i })).toBeTruthy();
  });

  await waitFor(() => {
    const nal = screen.getByDisplayValue("580");
    expect(nal).toBeTruthy();
  });

  const root = document.querySelector('[data-testid="door-calculator-wizard"]');
  if (!root) throw new Error("door-calculator-wizard missing");
  return root.outerHTML;
}

describe("door calculator D-7 accessories (Playwright)", () => {
  let browser: Browser;
  let artifactDir = "";
  let removeArtifactDir = false;

  beforeAll(async () => {
    artifactDir = resolveArtifactDir();
    removeArtifactDir = !process.env.DOOR_CALC_D7_SNAP_DIR?.trim();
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
      it(`каталог наличника и коробка без цены ${vp.label}px ${theme}`, async () => {
        const inner = await mountStep4Html();
        const file = path.join(artifactDir, `d7-step4-${vp.label}-${theme}.html`);
        writeFileSync(file, pageHtml(inner, theme));

        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto(`file://${file}`);

        const nalRow = page.locator('[data-rk="nal"]');
        const nalKind = await nalRow.locator(".srow__n b").innerText();
        expect(nalKind).toBe("Наличник");

        const nalInput = nalRow.locator('input[data-pr="nal"]');
        expect(await nalInput.inputValue()).toBe("580");

        const replaceLabel = await nalRow.locator(".srow__pick-act").innerText();
        expect(replaceLabel).toMatch(/Заменить/);

        const pickLine = nalRow.locator(".srow__pick");
        const rowBox = await nalRow.boundingBox();
        const pickBox = await pickLine.boundingBox();
        expect(rowBox && pickBox).toBeTruthy();
        if (rowBox && pickBox) {
          expect(Math.abs(pickBox.width - rowBox.width)).toBeLessThan(2);
        }

        const scrollWide = await page.evaluate(() => {
          const el = document.documentElement;
          return el.scrollWidth > el.clientWidth + 1;
        });
        expect(scrollWide).toBe(false);

        const pickName = await nalRow.locator(".srow__pick-name").innerText();
        expect(pickName.length).toBeGreaterThan(0);
        expect(pickName).not.toBe("Наличник");

        const boxWarn = await page.locator('[data-rk="box"] .pill--warn').innerText();
        expect(boxWarn).toMatch(/нет цены/);

        const totalText = await page.locator(".sumc__total").innerText();
        expect(totalText).not.toMatch(/^0/);

        await page.close();
      });
    }
  }

  it("vitest: цена наличника из каталога и замена в DOM", async () => {
    const user = userEvent.setup();
    await mountStep4Html();
    const nalRow = document.querySelector('[data-rk="nal"]') as HTMLElement;
    expect(within(nalRow).getByText("Наличник")).toBeTruthy();
    const nalInput = within(nalRow).getByDisplayValue("580");
    expect(nalInput).toBeTruthy();
    const select = within(nalRow).getByLabelText("Заменить позицию из каталога");
    await user.selectOptions(
      select,
      "nal\u001fНаличник телескопический Снежно-белый ЭВО ПЭТ люкс",
    );
    expect((screen.getByLabelText(/Цена за штуку: Наличник/) as HTMLInputElement).value).toBe(
      "810",
    );
    expect(nalRow.querySelector(".srow__pick-name")?.textContent).toMatch(/люкс/);

    const offer = buildOfferPayload(
      [{ ...newOpening(1), w: "900", h: "2050", depth: "120" }],
      model,
      { nal: 810 },
      "",
      true,
      { client: "", phone: "", address: "" },
      { nal: "Наличник телескопический Снежно-белый ЭВО ПЭТ люкс" },
    );
    const nalRowOffer = offer.rows.find((r) => r[0].includes("люкс"));
    expect(nalRowOffer?.[0]).toMatch(/люкс/);
    expect(nalRowOffer?.[2]).toBe(810);

    const boxRow = document.querySelector('[data-rk="box"]')!;
    expect(within(boxRow as HTMLElement).getByText("нет цены")).toBeTruthy();
  });
});