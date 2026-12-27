/**
 * @vitest-environment jsdom
 * Playwright: шаг 3 «Модель» DoorCalculatorWizard (lk) — каталог есть, пуст, ошибка @ 390 / 1386, light/dark.
 */
import "./door-calculator-vitest-mocks";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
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

type Scenario = "models" | "empty" | "error";

const catalogModel: DoorCatalogModel = {
  id: "m1",
  name: "Скандинавия",
  maker: "Тандор",
  color: "#e9e4da",
  photoUrl:
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='80'%3E%3Crect fill='%23ccc' width='40' height='80'/%3E%3C/svg%3E",
  price: 9800,
  blades: [{ w: 800, from: 851, to: 940 }],
  section: "inter",
};

function resolveArtifactDir(): string {
  const fromEnv = process.env.DOOR_CALC_STEP3_SNAP_DIR?.trim();
  if (fromEnv) return fromEnv;
  return mkdtempSync(path.join(os.tmpdir(), "door-calc-step3-snap-"));
}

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

async function mountStep3WizardHtml(scenario: Scenario): Promise<string> {
  cleanup();
  seedStep3Session();

  const catalog = scenario === "models" ? [catalogModel] : [];
  const catalogLoad =
    scenario === "error"
      ? { status: "error" as const, errorMessage: "Сбой сети", onRetry: () => {} }
      : { status: "ready" as const };

  render(<DoorCalculatorWizard context="lk" catalog={catalog} catalogLoad={catalogLoad} />);

  await waitFor(() => {
    expect(screen.getByRole("heading", { name: /Какая модель/i })).toBeTruthy();
  });

  if (scenario === "error") {
    await waitFor(() => expect(screen.getByTestId("door-catalog-error")).toBeTruthy());
  }
  if (scenario === "empty") {
    await waitFor(() => expect(screen.getByText(/Каталог пока пуст/i)).toBeTruthy());
  }
  if (scenario === "models") {
    await waitFor(() => expect(screen.getByRole("button", { name: /Скандинавия/i })).toBeTruthy());
  }

  const root = document.querySelector('[data-testid="door-calculator-wizard"]');
  if (!root) throw new Error("door-calculator-wizard missing");
  return root.outerHTML;
}

describe("door calculator step 3 catalog layout", () => {
  let browser: Browser;
  let artifactDir = "";
  let removeArtifactDir = false;

  beforeAll(async () => {
    artifactDir = resolveArtifactDir();
    removeArtifactDir = !process.env.DOOR_CALC_STEP3_SNAP_DIR?.trim();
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

  for (const scenario of ["models", "empty", "error"] as const) {
    for (const theme of THEMES) {
      for (const vp of VIEWPORTS) {
        it(`${scenario} ${vp.label}px ${theme}`, async () => {
          const inner = await mountStep3WizardHtml(scenario);
          const file = path.join(artifactDir, `step3-${scenario}-${vp.label}-${theme}.html`);
          writeFileSync(file, pageHtml(inner, theme), "utf8");

          const page = await browser.newPage();
          await page.setViewportSize({ width: vp.width, height: vp.height });
          await page.goto(`file://${file}`);

          const overflow = await page.evaluate(() => ({
            doc: document.documentElement.scrollWidth,
            inner: window.innerWidth,
          }));
          expect(overflow.doc).toBeLessThanOrEqual(overflow.inner + 2);

          const wizard = page.getByTestId("door-calculator-wizard");
          expect(await wizard.getByRole("heading", { name: /Какая модель/i }).count()).toBe(1);

          if (scenario === "error") {
            expect(await page.getByRole("button", { name: "Повторить" }).count()).toBe(1);
          }
          if (scenario === "models") {
            expect(await page.locator(".mdoor-photo").count()).toBe(1);
          }
          if (scenario === "empty") {
            expect(await wizard.getByText(/Каталог пока пуст/i).count()).toBe(1);
          }

          await page.screenshot({
            path: path.join(artifactDir, `step3-${scenario}-${vp.label}-${theme}.png`),
            fullPage: false,
          });
          await page.close();
        });
      }
    }
  }
});