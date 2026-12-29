/**
 * @vitest-environment jsdom
 * У-2: режимы «Что считаем?», замер установки — Playwright @ 390 / 1386, light/dark.
 */
import "./door-calculator-vitest-mocks";
import { queryDoorCalcStep4Ready, waitForDoorCalcStep4 } from './door-calculator-test-helpers';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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

async function assertNoHorizontalOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    inner: window.innerWidth,
  }));
  expect(overflow.doc).toBeLessThanOrEqual(overflow.inner + 2);
}

type TileReport = { ok: boolean; reason?: string; count?: number };

async function assertTilesInParent(
  page: Page,
  tileSelector: string,
  parentSelector: string,
  expectedCount: number,
): Promise<void> {
  const report = await page.evaluate(
    ({ tiles, parent }) => {
      const root = document.querySelector(parent);
      if (!root) return { ok: false, reason: `parent missing: ${parent}` };
      const pr = root.getBoundingClientRect();
      const els = [...root.querySelectorAll(tiles)];
      const rects = els.map((el) => el.getBoundingClientRect());
      for (const r of rects) {
        if (r.width < 4 || r.height < 4) return { ok: false, reason: "zero-size tile" };
        if (r.left < pr.left - 1 || r.right > pr.right + 1) {
          return { ok: false, reason: "tile overflows parent horizontally" };
        }
        if (r.top < pr.top - 1 || r.bottom > pr.bottom + 1) {
          return { ok: false, reason: "tile overflows parent vertically" };
        }
      }
      for (let i = 0; i < rects.length; i++) {
        for (let j = i + 1; j < rects.length; j++) {
          const a = rects[i];
          const b = rects[j];
          const overlap = !(
            a.right <= b.left + 0.5 ||
            b.right <= a.left + 0.5 ||
            a.bottom <= b.top + 0.5 ||
            b.bottom <= a.top + 0.5
          );
          if (overlap) return { ok: false, reason: `tiles overlap ${i} and ${j}` };
        }
      }
      return { ok: true, count: els.length };
    },
    { tiles: tileSelector, parent: parentSelector },
  );
  expect(report.ok, report.reason).toBe(true);
  expect((report as TileReport).count).toBe(expectedCount);

  const loc = page.locator(`${parentSelector} ${tileSelector}`);
  expect(await loc.count()).toBe(expectedCount);
  for (let i = 0; i < expectedCount; i++) {
    await loc.nth(i).click({ force: false });
  }
}

async function mountMeasureStepHtml(): Promise<string> {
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

async function mountStep1Html(): Promise<string> {
  clearDoorWizardSession();
  render(
    <DoorCalculatorWizard context="lk" catalog={[model]} catalogLoad={{ status: "ready" }} />,
  );
  await waitFor(() => expect(screen.getByTestId("door-calc-mode")).toBeTruthy());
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
      it(`calc mode tiles ${vp.label}px ${theme}`, async () => {
        const inner = await mountStep1Html();
        const file = path.join(artifactDir, `u2-mode-${vp.label}-${theme}.html`);
        writeFileSync(file, pageHtml(inner, theme), "utf8");

        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto(`file://${file}`);
        await assertNoHorizontalOverflow(page);
        await assertTilesInParent(
          page,
          "button",
          '[data-testid="door-calc-mode"] .seg--calc-mode',
          3,
        );
        await page.close();
      });

      it(`install work picks ${vp.label}px ${theme}`, async () => {
        const inner = await mountMeasureStepHtml();
        const file = path.join(artifactDir, `u2-works-${vp.label}-${theme}.html`);
        writeFileSync(file, pageHtml(inner, theme), "utf8");

        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto(`file://${file}`);
        await assertNoHorizontalOverflow(page);
        await assertTilesInParent(
          page,
          ".work-pick",
          '[data-testid="door-opening-install"] .install-works',
          4,
        );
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
    await user.click(screen.getByRole("button", { name: "Расширение проёма" }));
    await user.type(screen.getByPlaceholderText("Например: стена из газоблока, проводка слева"), "проводка");
    unmount();
    render(<DoorCalculatorWizard context="lk" catalog={[model]} catalogLoad={{ status: "ready" }} />);
    expect(screen.getByPlaceholderText("Например: стена из газоблока, проводка слева")).toHaveValue(
      "проводка",
    );
    expect(screen.getByRole("button", { name: "Расширение проёма" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("купе: сдвиг полотна над установкой, без петель на рисунке", async () => {
    const user = userEvent.setup();
    render(<DoorCalculatorWizard context="lk" catalog={[model]} catalogLoad={{ status: "ready" }} />);
    await user.click(screen.getByRole("button", { name: "Двери и установка" }));
    await user.click(screen.getByRole("button", { name: /Далее: замер/i }));
    await user.click(screen.getByRole("button", { name: "Купе" }));
    expect(screen.getByText("Сдвиг полотна")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Влево" })).toBeTruthy();
    expect(screen.queryByText("Вид")).toBeNull();
    const install = screen.getByTestId("door-opening-install");
    const side = screen.getByTestId("door-opening-side");
    expect(side.compareDocumentPosition(install) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(document.querySelectorAll(".stage .chip").length).toBeGreaterThan(0);
    const hingeOnScene = [...document.querySelectorAll(".stage .chip")].some((el) =>
      el.textContent?.includes("Петли"),
    );
    expect(hingeOnScene).toBe(false);
  });

  it("install_only skips model and shows services", async () => {
    const user = userEvent.setup();
    render(
      <DoorCalculatorWizard
        context="lk"
        catalog={[model]}
        catalogLoad={{ status: "ready" }}
        doorRates={[{ code: "inst_swing", name: "Установка", unit: "шт", price: 3000 }]}
        doorRatesLoad={{ status: "ready" }}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Только установка" }));
    await user.click(screen.getByRole("button", { name: /Далее: замер/i }));
    await user.click(screen.getByRole("button", { name: /Далее: расчёт/i }));
    expect(queryDoorCalcStep4Ready()).toBeTruthy();
    expect(screen.queryByText("Спецификация")).toBeNull();
    expect(screen.getByText("Итого")).toBeTruthy();
    expect(screen.getByTestId("door-services-card")).toBeTruthy();
  });

  it("site context has no calc mode switch", () => {
    render(<DoorCalculatorWizard context="site" catalog={[model]} />);
    expect(screen.queryByTestId("door-calc-mode")).toBeNull();
    expect(screen.getByRole("button", { name: /Далее: размеры/i })).toBeTruthy();
  });
});