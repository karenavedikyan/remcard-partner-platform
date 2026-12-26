/**
 * @vitest-environment jsdom
 * П-8: выгрузка 1С, погонаж из 1С, подбор комплекта — Playwright @ 390 / 1386, light/dark.
 */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { chromium, type Browser } from "playwright";
import { createElement, type ReactNode } from "react";
import { fetchPartnerCatalogSnapshot } from "@/lib/partner-1c-catalog/api";
import { fixtureOptovikOwnerProContext } from "@/lib/employee-workspace-data/fixtures";
import * as uploadConstants from "@/lib/partner-catalog-upload/constants";
import { E2E_UPLOAD_REPORT } from "@/lib/partner-catalog-upload/fixtures";
import * as trimApi from "@/lib/partner-catalog-trim/api";
import {
  E2E_LINKED_DOOR_KEY,
  E2E_ONEC_DOOR_KEY,
  E2E_TRIM_KIT_CHECK_ID,
  fixtureTrimE2eAccessories,
  fixtureTrimE2eDoorModels,
  resetTrimKitFixtures,
} from "@/lib/partner-catalog-trim/fixtures";
import { newOpening } from "@/lib/doorCalculator/calc";
import {
  clearDoorWizardSession,
  writeDoorWizardSession,
} from "@/lib/doorCalculator/wizardSession";
import { DoorCalculatorWizard } from "@/components/doorCalculator/DoorCalculatorWizard";
import { Partner1cCatalogWorkspace } from "./Partner1cCatalogWorkspace";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: () => undefined }),
}));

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

const CATALOG_CSS = readFileSync(
  path.join(process.cwd(), "src/components/partner-1c-catalog/Partner1cCatalog.module.css"),
  "utf8",
);
const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");
const WIZARD_CSS = readFileSync(
  path.join(process.cwd(), "src/components/doorCalculator/door-wizard.css"),
  "utf8",
);

function catalogPageHtml(inner: string, theme: "light" | "dark"): string {
  const themeAttr = theme === "dark" ? ' data-theme="dark"' : "";
  return `<!DOCTYPE html><html lang="ru"${themeAttr}><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${CATALOG_CSS}</style></head>
<body>${inner}</body></html>`;
}

function wizardPageHtml(inner: string, theme: "light" | "dark"): string {
  const themeAttr = theme === "dark" ? ' data-theme="dark"' : "";
  return `<!DOCTYPE html><html lang="ru"${themeAttr}><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${WIZARD_CSS}</style></head>
<body>${inner}</body></html>`;
}

function ownerCatalogSnap() {
  const base = fetchPartnerCatalogSnapshot(fixtureOptovikOwnerProContext());
  return { ...base, manage: true, source: "real" as const };
}

async function mountTrimListHtml(): Promise<string> {
  cleanup();
  const snap = ownerCatalogSnap();
  const { container } = render(<Partner1cCatalogWorkspace snapshot={snap} canReload={false} />);
  const user = userEvent.setup();
  await waitFor(() => {
    expect(screen.getByTestId("pc-tab-trim")).toBeTruthy();
  });
  await user.click(screen.getByTestId("pc-tab-trim"));
  await waitFor(() => {
    expect(screen.getByTestId(`pc-trim-${E2E_TRIM_KIT_CHECK_ID}`)).toBeTruthy();
  });
  const section = container.querySelector('[data-testid="product-catalog-section"]');
  if (!section) throw new Error("product-catalog-section missing");
  return section.innerHTML;
}

async function mountUploadCheckHtml(): Promise<string> {
  cleanup();
  const snap = ownerCatalogSnap();
  const { container } = render(<Partner1cCatalogWorkspace snapshot={snap} canReload={false} />);
  const user = userEvent.setup();
  await waitFor(() => expect(screen.getByTestId("pc-tab-exchange")).toBeTruthy());
  await user.click(screen.getByTestId("pc-tab-exchange"));
  await waitFor(() => expect(screen.getByTestId("pc-upload-pick")).toBeTruthy());
  const input = screen.getByTestId("pc-upload-input") as HTMLInputElement;
  const file = new File(["demo-1c-export"], "catalog.zip", { type: "application/zip" });
  await user.upload(input, file);
  await waitFor(() => expect(screen.getByTestId("pc-upload-apply")).toBeTruthy());
  const section = container.querySelector('[data-testid="product-catalog-section"]');
  if (!section) throw new Error("product-catalog-section missing");
  return section.innerHTML;
}

describe("partner catalog 1С upload and trim (П-8)", () => {
  let browser: Browser;
  let artifactDir = "";

  beforeAll(async () => {
    artifactDir = mkdtempSync(path.join(os.tmpdir(), "pc-trim-snap-"));
    mkdirSync(artifactDir, { recursive: true });
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
    if (artifactDir) rmSync(artifactDir, { recursive: true, force: true });
  });

  beforeEach(() => {
    resetTrimKitFixtures();
  });

  afterEach(() => {
    cleanup();
    clearDoorWizardSession();
    vi.restoreAllMocks();
  });

  for (const theme of THEMES) {
    for (const vp of VIEWPORTS) {
      it(`погонаж и комплекты ${vp.label}px ${theme}`, async () => {
        const inner = await mountTrimListHtml();
        const file = path.join(artifactDir, `trim-list-${vp.label}-${theme}.html`);
        writeFileSync(file, catalogPageHtml(inner, theme));

        const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
        await page.goto(`file://${file}`);

        expect(await page.locator('[data-testid="pc-trim-onec"] h2').innerText()).toBe(
          "Погонаж из 1С",
        );
        expect(await page.locator('[data-testid="pc-trim"] h2').innerText()).toBe(
          "Двери без комплекта в 1С",
        );
        expect(await page.locator(`[data-testid="pc-trim-${E2E_TRIM_KIT_CHECK_ID}"]`).count()).toBe(
          1,
        );
        expect(await page.getByText("Проверьте").count()).toBeGreaterThan(0);

        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
        );
        expect(overflow).toBe(false);
        await page.close();
      });

      it(`проверка выгрузки 1С ${vp.label}px ${theme}`, async () => {
        const inner = await mountUploadCheckHtml();
        const file = path.join(artifactDir, `upload-check-${vp.label}-${theme}.html`);
        writeFileSync(file, catalogPageHtml(inner, theme));

        const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
        await page.goto(`file://${file}`);

        const upload = page.locator('[data-testid="pc-upload"]');
        expect(await upload.locator("h3").innerText()).toBe("Загрузить выгрузку из 1С");
        expect(await page.getByTestId("pc-upload-apply").count()).toBe(1);
        expect(
          await page.getByText(E2E_UPLOAD_REPORT.positions.toLocaleString("ru-RU")).count(),
        ).toBeGreaterThan(0);

        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
        );
        expect(overflow).toBe(false);
        await page.close();
      });
    }
  }

  it("четыре файла вперемешку — поля FormData и обновление вкладок после apply", async () => {
    vi.spyOn(uploadConstants, "partnerCatalogUploadUseFixtures").mockReturnValue(false);
    const probeSpy = vi.spyOn(trimApi, "probePartnerTrimTab");
    const capturedFormData: FormData[] = [];
    const origFetch = global.fetch.bind(global);
    vi.spyOn(global, "fetch").mockImplementation(async (input, init) => {
      const url = typeof input === "string" ? input : input.url;
      if (url.includes("upload-1c") && init?.body instanceof FormData) {
        capturedFormData.push(init.body);
        const mode = String(init.body.get("mode") ?? "check");
        return new Response(
          JSON.stringify({ ok: true, mode, report: E2E_UPLOAD_REPORT }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return origFetch(input, init);
    });

    const snap = { ...ownerCatalogSnap(), source: "demo" as const };
    const user = userEvent.setup();
    render(<Partner1cCatalogWorkspace snapshot={snap} canReload={false} />);
    await waitFor(() => expect(screen.getByTestId("pc-tab-exchange")).toBeTruthy());
    await waitFor(() => expect(probeSpy.mock.calls.length).toBeGreaterThanOrEqual(1));
    const probesBeforeApply = probeSpy.mock.calls.length;

    await user.click(screen.getByTestId("pc-tab-exchange"));
    const input = screen.getByTestId("pc-upload-input");
    const four = [
      new File(["p"], "products.json", { type: "application/json" }),
      new File(["g"], "products_group.json", { type: "application/json" }),
      new File(["r"], "price.json", { type: "application/json" }),
      new File(["s"], "stock.json", { type: "application/json" }),
    ];
    await user.upload(input, [four[2]!, four[3]!, four[0]!, four[1]!]);

    await waitFor(() => expect(screen.getByTestId("pc-upload-apply")).toBeTruthy());
    expect(capturedFormData.length).toBeGreaterThanOrEqual(1);
    const checkFd = capturedFormData[0]!;
    expect(checkFd.get("mode")).toBe("check");
    expect(checkFd.get("products.json")).toBeTruthy();
    expect(checkFd.get("products_group.json")).toBeTruthy();
    expect(checkFd.get("price.json")).toBeTruthy();
    expect(checkFd.get("stock.json")).toBeTruthy();
    expect(checkFd.get("file")).toBeNull();

    await user.click(screen.getByTestId("pc-upload-apply"));
    await waitFor(() => expect(screen.getByText("Выгрузка загружена в каталог.")).toBeTruthy());
    const applyFd = capturedFormData.find((fd) => fd.get("mode") === "apply");
    expect(applyFd).toBeTruthy();
    expect(applyFd!.get("stock.json")).toBeTruthy();
    await waitFor(() => expect(probeSpy.mock.calls.length).toBeGreaterThan(probesBeforeApply));
  });

  it("открывает комплект двери из 1С (только чтение)", async () => {
    const snap = ownerCatalogSnap();
    const user = userEvent.setup();
    render(<Partner1cCatalogWorkspace snapshot={snap} canReload={false} />);
    await waitFor(() => expect(screen.getByTestId("pc-tab-trim")).toBeTruthy());
    await user.click(screen.getByTestId("pc-tab-trim"));
    await waitFor(() => expect(screen.getByTestId("pc-trim-onec")).toBeTruthy());
    await user.click(screen.getByText("Посмотреть по дверям"));
    await user.click(screen.getByTestId(`pc-trim-door-${E2E_ONEC_DOOR_KEY}`));
    await waitFor(() => expect(screen.getByTestId("pc-trim-onec-door")).toBeTruthy());
    expect(screen.getByText("Из 1С")).toBeTruthy();
    expect(screen.getByText(/Короб дверной демо/)).toBeTruthy();
  });

  it("партнёр подтверждает комплект — в расчёте подставляется позиция, без привязки — нет", async () => {
    const snap = ownerCatalogSnap();
    const user = userEvent.setup();
    render(<Partner1cCatalogWorkspace snapshot={snap} canReload={false} />);

    await waitFor(() => expect(screen.getByTestId("pc-tab-trim")).toBeTruthy());
    await user.click(screen.getByTestId("pc-tab-trim"));
    await waitFor(() => expect(screen.getByTestId("pc-trim")).toBeTruthy());

    await user.click(screen.getByTestId(`pc-trim-${E2E_TRIM_KIT_CHECK_ID}`));
    await waitFor(() => expect(screen.getByTestId("pc-trim-kit")).toBeTruthy());

    const linkedCb = document.querySelector(
      `[data-trim-door="${E2E_LINKED_DOOR_KEY}"]`,
    ) as HTMLInputElement;
    expect(linkedCb.checked).toBe(true);

    await user.click(screen.getByTestId("pc-trim-save"));
    await waitFor(() => expect(screen.getByTestId("pc-trim-saved-notice")).toBeTruthy());

    const [linkedModel, freeModel] = fixtureTrimE2eDoorModels();
    const accessories = fixtureTrimE2eAccessories();

    cleanup();
    clearDoorWizardSession();
    writeDoorWizardSession({
      v: 1,
      openings: [{ ...newOpening(1), w: "900", h: "2050", depth: "250" }],
      step: 4,
      cur: 0,
      modelId: linkedModel!.id,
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

    const wizardMount = render(
      <DoorCalculatorWizard
        context="lk"
        catalog={[linkedModel!, freeModel!]}
        catalogLoad={{ status: "ready" }}
        accessories={accessories}
        accessoriesLoad={{ status: "ready" }}
      />,
    );

    await waitFor(() => {
      expect(screen.getByDisplayValue("2100")).toBeTruthy();
    });

    const linkedHtml = wizardMount.container.querySelector('[data-testid="door-calculator-wizard"]')
      ?.outerHTML;
    expect(linkedHtml).toBeTruthy();

    cleanup();
    clearDoorWizardSession();
    writeDoorWizardSession({
      v: 1,
      openings: [{ ...newOpening(1), w: "900", h: "2050", depth: "250" }],
      step: 4,
      cur: 0,
      modelId: freeModel!.id,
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
        catalog={[linkedModel!, freeModel!]}
        catalogLoad={{ status: "ready" }}
        accessories={accessories}
        accessoriesLoad={{ status: "ready" }}
      />,
    );

    await waitFor(() => expect(screen.getByRole("heading", { name: /Расчёт готов/i })).toBeTruthy());

    const boxRow = document.querySelector('[data-rk="box"]') as HTMLElement;
    expect(within(boxRow).getByText("нет цены")).toBeTruthy();
  });
});