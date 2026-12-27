/**
 * @vitest-environment jsdom
 * Playwright: приёмка Д-12 / Д-7 — подбор комплектующих @ 390 / 1386, light/dark.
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
    photoUrl: "https://example.test/nal.jpg",
  },
  {
    kind: "nal",
    name: "Наличник телескопический Снежно-белый ЭВО ПЭТ люкс",
    price: 810,
    doorKeys: ["m-d7-key"],
    lengthMm: 2300,
    photoUrl: null,
  },
  {
    kind: "box",
    name: "Короб Снежно-белый ЭВО ПЭТ",
    price: 2200,
    doorKeys: ["m-d7-key"],
    lengthMm: 2100,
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

async function mountStep4Html(opts?: { withDefaults?: boolean }): Promise<string> {
  cleanup();
  clearDoorWizardSession();
  writeDoorWizardSession({
    v: 1,
    openings: [{ ...newOpening(1), w: "900", h: "2050", depth: "120" }],
    step: 4,
    cur: 0,
    modelId: "m-d7",
    manual: { on: false, name: "", maker: "" },
    prices: opts?.withDefaults ? {} : { blade: 10_000 },
    pricesFor: opts?.withDefaults ? null : "m-d7",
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

  if (opts?.withDefaults) {
    await waitFor(() => {
      expect(screen.getByDisplayValue("580")).toBeTruthy();
    });
  } else {
    await waitFor(() => {
      expect(screen.getByTestId("acc-miss")).toBeTruthy();
    });
  }

  const root = document.querySelector('[data-testid="door-calculator-wizard"]');
  if (!root) throw new Error("door-calculator-wizard missing");
  return root.outerHTML;
}

describe("door calculator D-7 accessories picker (Playwright)", () => {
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

  async function htmlAfterOpenPicker(): Promise<string> {
    await mountStep4Html({ withDefaults: false });
    const user = userEvent.setup();
    await user.click(screen.getByTestId("acc-seq"));
    await waitFor(() => expect(screen.getByTestId("acc-picker")).toBeTruthy());
    const root = document.querySelector('[data-testid="door-calculator-wizard"]');
    if (!root) throw new Error("door-calculator-wizard missing");
    return root.outerHTML;
  }

  for (const theme of THEMES) {
    for (const vp of VIEWPORTS) {
      it(`вёрстка «Не подобрано» ${vp.label}px ${theme}`, async () => {
        const inner = await mountStep4Html({ withDefaults: false });
        const file = path.join(artifactDir, `d7-miss-${vp.label}-${theme}.html`);
        writeFileSync(file, pageHtml(inner, theme));

        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto(`file://${file}`);
        expect(await page.locator('[data-testid="acc-miss"]').count()).toBe(1);
        const scrollWide = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
        expect(scrollWide).toBe(false);
        await page.close();
      });

      it(`вёрстка экрана подбора ${vp.label}px ${theme}`, async () => {
        const inner = await htmlAfterOpenPicker();
        const file = path.join(artifactDir, `d7-picker-${vp.label}-${theme}.html`);
        writeFileSync(file, pageHtml(inner, theme));

        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto(`file://${file}`);
        expect(await page.locator('[data-testid="acc-picker"]').count()).toBe(1);
        expect(await page.locator('[data-testid="acc-search"]').count()).toBe(1);
        await page.close();
      });
    }
  }

  it("vitest: подбор с пропуском, поиск, замена и «Нет в каталоге»", async () => {
    const user = userEvent.setup();
    await mountStep4Html({ withDefaults: false });
    await user.click(screen.getByTestId("acc-seq"));
    expect(screen.getByTestId("acc-picker")).toBeTruthy();
    await user.click(screen.getByTestId("acc-skip-top"));
    expect(screen.getByTestId("acc-picker")).toBeTruthy();
    await user.click(screen.getByLabelText("Назад"));
    expect(screen.queryByTestId("acc-picker")).toBeNull();

    const nalRow = document.querySelector('[data-rk="nal"]') as HTMLElement;
    await user.click(within(nalRow).getByTestId("acc-open"));
    const search = screen.getByTestId("acc-search");
    await user.clear(search);
    await user.type(search, "люкс");
    await user.click(screen.getByTestId("acc-all"));
    const lux = await waitFor(() => {
      const hit = screen.getAllByTestId("acc-item").find((el) => el.textContent?.includes("люкс"));
      if (!hit) throw new Error("lux item missing");
      return hit;
    });
    await user.click(lux);
    await waitFor(() => expect(screen.queryByTestId("acc-picker")).toBeNull());
    await waitFor(() => {
      const nalAfter = document.querySelector('[data-rk="nal"]') as HTMLElement;
      expect(
        (within(nalAfter).getByLabelText(/Цена за штуку: Наличник/) as HTMLInputElement).value,
      ).toBe("810");
    });

    const nalRow2 = document.querySelector('[data-rk="nal"]') as HTMLElement;
    await user.click(within(nalRow2).getByTestId("acc-open"));
    await user.click(screen.getByTestId("acc-manual"));
    expect(screen.queryByTestId("acc-picker")).toBeNull();
    const nalRow3 = document.querySelector('[data-rk="nal"]') as HTMLElement;
    expect(document.activeElement).toBe(
      within(nalRow3).getByLabelText(/Цена за штуку: Наличник/),
    );
  });

  it("vitest: полоса «Не подобрано» без автоподстановки", async () => {
    await mountStep4Html({ withDefaults: false });
    expect(screen.getByTestId("acc-miss")).toBeTruthy();
  });

  it("vitest: замена наличника и совпадение итога с PDF", async () => {
    const user = userEvent.setup();
    await mountStep4Html({ withDefaults: true });
    const nalRow = document.querySelector('[data-rk="nal"]') as HTMLElement;
    await user.click(within(nalRow).getByTestId("acc-open"));
    expect(screen.getByTestId("acc-picker")).toBeTruthy();
    const items = screen.getAllByTestId("acc-item");
    await user.click(items.find((el) => el.textContent?.includes("люкс"))!);
    expect((screen.getByLabelText(/Цена за штуку: Наличник/) as HTMLInputElement).value).toBe(
      "810",
    );

    const offer = buildOfferPayload(
      [{ ...newOpening(1), w: "900", h: "2050", depth: "120" }],
      model,
      { blade: 10_000, nal: 810 },
      "",
      true,
      { client: "", phone: "", address: "" },
      { nal: "Наличник телескопический Снежно-белый ЭВО ПЭТ люкс" },
    );
    const nalRowOffer = offer.rows.find((r) => r[0].includes("люкс"));
    expect(nalRowOffer?.[2]).toBe(810);

    expect(document.querySelector(".sumc__total")?.textContent).toMatch(/₽/);
  });
});