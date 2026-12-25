/**
 * @vitest-environment jsdom
 * У-2: режимы «Что считаем?», замер установки — Playwright @ 390 / 1386, light/dark.
 */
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

const model: DoorCatalogModel = {
  id: "i1",
  name: "Скандинавия",
  maker: "Тандор",
  price: 9800,
  blades: [{ w: 800, from: 851, to: 940 }],
  section: "inter",
};

function pageHtml(inner: string, theme: "light" | "dark"): string {
  const themeAttr = theme === "dark" ? ' data-theme="dark"' : "";
  return `<!DOCTYPE html><html lang="ru"${themeAttr}><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${WIZARD_CSS}</style></head>
<body>${inner}</body></html>`;
}

async function assertNoHorizontalOverflow(page: import("playwright").Page): Promise<void> {
  const overflow = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    inner: window.innerWidth,
  }));
  expect(overflow.doc).toBeLessThanOrEqual(overflow.inner + 2);
}

async function mountWizardHtml(): Promise<string> {
  clearDoorWizardSession();
  const opening = {
    ...newOpening(1),
    w: "900",
    h: "2085",
    depth: "250",
    interKind: "double" as const,
    leftLeafMm: "600",
    installWorks: ["widen" as const],
    note: "газоблок",
  };
  writeDoorWizardSession({
    v: 1,
    openings: [opening],
    step: 2,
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
    calcMode: "doors_and_install",
  });

  render(
    <DoorCalculatorWizard context="lk" catalog={[model]} catalogLoad={{ status: "ready" }} />,
  );
  await waitFor(() => expect(screen.getByTestId("door-opening-install")).toBeTruthy());
  const root = document.querySelector('[data-testid="door-calculator-wizard"]');
  if (!root) throw new Error("door-calculator-wizard missing");
  return root.outerHTML;
}

describe("door calculator U-2 measure modes (Playwright)", () => {
  let browser: Browser;
  let artifactDir = "";
  let removeArtifactDir = false;

  beforeAll(async () => {
    artifactDir = mkdtempSync(path.join(os.tmpdir(), "door-calc-u2-"));
    removeArtifactDir = true;
    mkdirSync(artifactDir, { recursive: true });
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
    if (removeArtifactDir && artifactDir) rmSync(artifactDir, { recursive: true, force: true });
  });

  afterEach(() => {
    cleanup();
    clearDoorWizardSession();
  });

  for (const theme of THEMES) {
    for (const vp of VIEWPORTS) {
      it(`doors_and_install measure step ${vp.label}px ${theme}`, async () => {
        const inner = await mountWizardHtml();
        const file = path.join(artifactDir, `u2-measure-${vp.label}-${theme}.html`);
        writeFileSync(file, pageHtml(inner, theme), "utf8");

        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto(`file://${file}`);
        await assertNoHorizontalOverflow(page);
        expect(await page.getByTestId("door-opening-install").count()).toBe(1);
        expect(await page.getByText("Для установки").count()).toBe(1);
        expect(await page.getByText(/надбавка 2 %/).count()).toBe(1);
        await page.close();
      });
    }
  }

  it("doors_only hides install UI and keeps classic next label", async () => {
    const user = userEvent.setup();
    render(<DoorCalculatorWizard context="lk" catalog={[model]} catalogLoad={{ status: "ready" }} />);
    expect(screen.getByTestId("door-calc-mode")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Только двери" }));
    expect(screen.getByRole("button", { name: /Далее: размеры/i })).toBeTruthy();
    expect(screen.queryByTestId("door-opening-install")).toBeNull();
    await user.click(screen.getByRole("button", { name: /Далее: размеры/i }));
    expect(screen.queryByTestId("door-opening-install")).toBeNull();
  });

  it("persists install fields via session", async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <DoorCalculatorWizard context="lk" catalog={[model]} catalogLoad={{ status: "ready" }} />,
    );
    await user.click(screen.getByRole("button", { name: "Двери и установка" }));
    await user.click(screen.getByRole("button", { name: /Далее: замер/i }));
    await user.click(screen.getByRole("checkbox", { name: "Расширение проёма" }));
    await user.type(screen.getByPlaceholderText("Например: стена из газоблока, проводка слева"), "проводка");
    unmount();
    render(<DoorCalculatorWizard context="lk" catalog={[model]} catalogLoad={{ status: "ready" }} />);
    expect(screen.getByPlaceholderText("Например: стена из газоблока, проводка слева")).toHaveValue(
      "проводка",
    );
    expect(screen.getByRole("checkbox", { name: "Расширение проёма" })).toBeChecked();
  });

  it("install_only skips model and hides totals", async () => {
    const user = userEvent.setup();
    render(<DoorCalculatorWizard context="lk" catalog={[model]} catalogLoad={{ status: "ready" }} />);
    await user.click(screen.getByRole("button", { name: "Только установка" }));
    await user.click(screen.getByRole("button", { name: /Далее: замер/i }));
    await user.click(screen.getByRole("button", { name: /Далее: расчёт/i }));
    expect(screen.getByRole("heading", { name: /Расчёт готов/i })).toBeTruthy();
    expect(screen.queryByText("Спецификация")).toBeNull();
    expect(screen.queryByText("Итого")).toBeNull();
    expect(screen.getByText(/Услуги и цены появятся следующей задачей/i)).toBeTruthy();
  });

  it("site context has no calc mode switch", () => {
    render(<DoorCalculatorWizard context="site" catalog={[model]} />);
    expect(screen.queryByTestId("door-calc-mode")).toBeNull();
    expect(screen.getByRole("button", { name: /Далее: размеры/i })).toBeTruthy();
  });
});