/**
 * @vitest-environment jsdom
 * О-2: собственный каталог без 1С — Playwright @ 390 / 1386, light/dark.
 */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { chromium, type Browser } from "playwright";
import * as catalogApi from "@/lib/partner-1c-catalog/api";
import type { PartnerCatalogSnapshot } from "@/lib/partner-1c-catalog/api";
import { fixtureOptovikOwnerProContext } from "@/lib/employee-workspace-data/fixtures";
import { emptyCatalogNotice } from "@/lib/partner-1c-catalog/snapshot-load";
import {
  partnerOwnCatalogFixtureModels,
  resetPartnerOwnCatalogFixtures,
} from "@/lib/partner-catalog-own/fixtures";
import { Partner1cCatalogWorkspace } from "./Partner1cCatalogWorkspace";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: () => undefined }),
}));

const VIEWPORTS = [
  { width: 390, height: 844, label: "390" },
  { width: 1386, height: 900, label: "1386" },
] as const;

const THEMES = ["light", "dark"] as const;

const CATALOG_CSS_RAW = readFileSync(
  path.join(process.cwd(), "src/components/partner-1c-catalog/Partner1cCatalog.module.css"),
  "utf8",
);
/** CSS Modules :global() is invalid in plain <style> — unwrap for Playwright snapshots. */
const CATALOG_CSS = CATALOG_CSS_RAW.replace(/:global\(([^()]*)\)/g, "$1");
const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");

const ONBOARDING_SUB =
  "Из 1С товары, цены и остатки обновляются каждый день. Нет 1С — загрузите файл или добавьте товары вручную.";
const STEP2 =
  "Товары появятся здесь. Позиции без фото или цены на сайт не выходят.";

function catalogPageHtml(inner: string, theme: "light" | "dark"): string {
  const themeAttr = theme === "dark" ? ' data-theme="dark"' : "";
  return `<!DOCTYPE html><html lang="ru"${themeAttr}><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${CATALOG_CSS}</style></head>
<body><div class="catalogScope">${inner}</div></body></html>`;
}

function sectionHtml(container: HTMLElement): string {
  const section = container.querySelector('[data-testid="product-catalog-section"]');
  if (!section) throw new Error("product-catalog-section missing");
  return section.innerHTML;
}

function emptyOwnerSnap(): PartnerCatalogSnapshot {
  const base = catalogApi.fetchPartnerCatalogSnapshot(fixtureOptovikOwnerProContext());
  return {
    ...base,
    manage: true,
    source: "real",
    models: [],
    notice: emptyCatalogNotice("org-own-e2e"),
    listMeta: {
      totalModels: 0,
      totalVariants: 0,
      page: 1,
      pageSize: 40,
      hasMore: false,
      counts: { live: 0, hidden: 0, nophoto: 0, noprice: 0, placeholder: 0 },
    },
  };
}

function snapAfterOwnImport(): PartnerCatalogSnapshot {
  const models = partnerOwnCatalogFixtureModels();
  const base = catalogApi.fetchPartnerCatalogSnapshot(fixtureOptovikOwnerProContext());
  return {
    ...base,
    manage: true,
    source: "real",
    models,
    notice: null,
    listMeta: {
      totalModels: models.length,
      totalVariants: models.reduce((a, m) => a + m.skus.length, 0),
      page: 1,
      pageSize: 40,
      hasMore: false,
      counts: { live: 0, hidden: 0, nophoto: models.length, noprice: 0, placeholder: 0 },
    },
  };
}

async function mountOnboardingHtml(): Promise<string> {
  cleanup();
  const { container } = render(
    <Partner1cCatalogWorkspace snapshot={emptyOwnerSnap()} canReload={false} />,
  );
  await waitFor(() => expect(screen.getByTestId("pc-catalog-onboarding")).toBeTruthy());
  expect(screen.getByText(ONBOARDING_SUB)).toBeTruthy();
  expect(screen.getByText(STEP2)).toBeTruthy();
  return sectionHtml(container);
}

async function mountManualHtml(): Promise<string> {
  cleanup();
  const { container } = render(
    <Partner1cCatalogWorkspace snapshot={emptyOwnerSnap()} canReload={false} />,
  );
  const user = userEvent.setup();
  await user.click(await screen.findByTestId("pc-own-add-manual"));
  await waitFor(() => expect(screen.getByRole("heading", { name: "Новый товар" })).toBeTruthy());
  expect(screen.getByText("Что это")).toBeTruthy();
  expect(screen.getByPlaceholderText("белый")).toBeTruthy();
  expect(screen.getByPlaceholderText("ПЭТ, эмаль, ПВХ")).toBeTruthy();
  expect(screen.getByRole("option", { name: "Добор 100 мм" })).toBeTruthy();
  return sectionHtml(container);
}

async function mountUploadPickHtml(): Promise<string> {
  cleanup();
  const { container } = render(
    <Partner1cCatalogWorkspace snapshot={emptyOwnerSnap()} canReload={false} />,
  );
  const user = userEvent.setup();
  await user.click(await screen.findByTestId("pc-own-upload-file"));
  await waitFor(() => expect(screen.getByTestId("pc-own-upload-pick")).toBeTruthy());
  return sectionHtml(container);
}

async function mountUploadCheckHtml(): Promise<string> {
  cleanup();
  const { container } = render(
    <Partner1cCatalogWorkspace snapshot={emptyOwnerSnap()} canReload={false} />,
  );
  const user = userEvent.setup();
  await user.click(await screen.findByTestId("pc-own-upload-file"));
  await waitFor(() => expect(screen.getByTestId("pc-own-upload-pick")).toBeTruthy());
  expect(
    screen.getByText("Таблица Excel: что это, название, цена, цвет, покрытие."),
  ).toBeTruthy();
  const file = new File(["xlsx"], "own-catalog.xlsx", {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  await user.upload(screen.getByTestId("pc-own-upload-input"), file);
  await waitFor(() => expect(screen.getByTestId("pc-own-upload-rows")).toBeTruthy());
  expect(screen.getByText("Не добавятся: 1.")).toBeTruthy();
  expect(screen.getByText("неизвестный вид")).toBeTruthy();
  expect(screen.getByTestId("pc-own-upload-apply")).toHaveTextContent("Добавить 2 позиции");
  return sectionHtml(container);
}

async function mountOwnCatalogFlowHtml(): Promise<string> {
  cleanup();
  vi.spyOn(catalogApi, "fetchPartnerCatalogListClient").mockImplementation(async () =>
    snapAfterOwnImport(),
  );
  const { container } = render(
    <Partner1cCatalogWorkspace snapshot={emptyOwnerSnap()} canReload={false} />,
  );
  const user = userEvent.setup();

  await user.click(screen.getByTestId("pc-own-add-manual"));
  await user.selectOptions(screen.getByTestId("pc-own-kind"), "Коробка");
  await user.type(screen.getByTestId("pc-own-name"), "Коробка тест E2E");
  await user.type(screen.getByTestId("pc-own-price"), "3200");
  await user.click(screen.getByTestId("pc-own-manual-save"));
  await waitFor(() => expect(screen.getByTestId("pc-list")).toBeTruthy());

  await user.click(screen.getByTestId("pc-own-upload-file"));
  const file = new File(["xlsx"], "own-catalog.xlsx", {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  await user.upload(screen.getByTestId("pc-own-upload-input"), file);
  await waitFor(() => expect(screen.getByTestId("pc-own-upload-apply")).toBeTruthy());
  await user.click(screen.getByTestId("pc-own-upload-apply"));
  await waitFor(() => expect(screen.getByTestId("pc-list")).toBeTruthy());

  const names = within(screen.getByTestId("pc-list")).getAllByRole("button");
  const text = names.map((n) => n.textContent || "").join(" ");
  expect(text).toMatch(/Коробка тест E2E/);
  expect(text).toMatch(/Модель из файла/);

  return sectionHtml(container);
}

async function assertNoHorizontalOverflow(page: import("playwright").Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
  );
  expect(overflow).toBe(false);
}

async function stepCardTops(page: import("playwright").Page): Promise<number[]> {
  return page.locator(".pc-steps li").evaluateAll((els) =>
    els.map((el) => el.getBoundingClientRect().top),
  );
}

async function assertStepsRowLayout(page: import("playwright").Page) {
  const tops = await stepCardTops(page);
  expect(tops.length).toBe(3);
  expect(Math.abs(tops[0] - tops[1])).toBeLessThan(2);
  expect(Math.abs(tops[1] - tops[2])).toBeLessThan(2);
}

async function assertStepsColumnLayout(page: import("playwright").Page) {
  const tops = await stepCardTops(page);
  expect(tops.length).toBe(3);
  expect(tops[1]).toBeGreaterThan(tops[0] + 8);
  expect(tops[2]).toBeGreaterThan(tops[1] + 8);
}

async function assertUploadPickButtonsLayout(page: import("playwright").Page) {
  const panel = page.getByTestId("pc-own-upload");
  const panelBox = await panel.boundingBox();
  expect(panelBox).toBeTruthy();
  const template = page.getByTestId("pc-own-template");
  const pick = page.getByTestId("pc-own-upload-pick");
  const tBox = await template.boundingBox();
  const pBox = await pick.boundingBox();
  expect(tBox).toBeTruthy();
  expect(pBox).toBeTruthy();
  expect(tBox!.height).toBeLessThanOrEqual(60);
  expect(pBox!.height).toBeLessThanOrEqual(60);
  const tBottom = tBox!.y + tBox!.height;
  const pTop = pBox!.y;
  const panelRight = panelBox!.x + panelBox!.width;
  expect(pTop).toBeGreaterThanOrEqual(tBottom - 1);
  expect(tBox!.x + tBox!.width).toBeLessThanOrEqual(panelRight + 1);
  expect(pBox!.x + pBox!.width).toBeLessThanOrEqual(panelRight + 1);
}

describe("partner own catalog without 1С (О-2)", () => {
  let browser: Browser;
  let artifactDir = "";

  beforeAll(async () => {
    artifactDir = mkdtempSync(path.join(os.tmpdir(), "pc-own-snap-"));
    mkdirSync(artifactDir, { recursive: true });
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
    if (artifactDir) rmSync(artifactDir, { recursive: true, force: true });
  });

  beforeEach(() => {
    resetPartnerOwnCatalogFixtures();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  for (const theme of THEMES) {
    for (const vp of VIEWPORTS) {
      it(`ручное и файл в каталоге ${vp.label}px ${theme}`, async () => {
        const onboardingInner = await mountOnboardingHtml();
        const manualInner = await mountManualHtml();
        const uploadPickInner = await mountUploadPickHtml();
        const uploadInner = await mountUploadCheckHtml();
        const flowInner = await mountOwnCatalogFlowHtml();

        const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });

        const onboardingFile = path.join(
          artifactDir,
          `own-onboard-${vp.label}-${theme}.html`,
        );
        writeFileSync(onboardingFile, catalogPageHtml(onboardingInner, theme));
        await page.goto(`file://${onboardingFile}`);
        expect(await page.getByText(ONBOARDING_SUB).count()).toBeGreaterThan(0);
        expect(await page.getByText(STEP2).count()).toBeGreaterThan(0);
        expect(await page.getByTestId("pc-own-connect-1c").count()).toBe(1);
        if (vp.label === "1386") {
          await assertStepsRowLayout(page);
        } else {
          await assertStepsColumnLayout(page);
        }
        await assertNoHorizontalOverflow(page);

        const manualFile = path.join(artifactDir, `own-manual-${vp.label}-${theme}.html`);
        writeFileSync(manualFile, catalogPageHtml(manualInner, theme));
        await page.goto(`file://${manualFile}`);
        expect(await page.getByRole("heading", { name: "Новый товар" }).count()).toBe(1);
        expect(await page.getByText("Что это").count()).toBeGreaterThan(0);
        await assertNoHorizontalOverflow(page);

        if (vp.label === "390") {
          const uploadPickFile = path.join(
            artifactDir,
            `own-upload-pick-${vp.label}-${theme}.html`,
          );
          writeFileSync(uploadPickFile, catalogPageHtml(uploadPickInner, theme));
          await page.goto(`file://${uploadPickFile}`);
          await assertUploadPickButtonsLayout(page);
        }

        const uploadFile = path.join(artifactDir, `own-upload-${vp.label}-${theme}.html`);
        writeFileSync(uploadFile, catalogPageHtml(uploadInner, theme));
        await page.goto(`file://${uploadFile}`);
        expect(
          await page
            .getByText("Таблица Excel: что это, название, цена, цвет, покрытие.")
            .count(),
        ).toBeGreaterThan(0);
        expect(await page.getByText("Не добавятся: 1.").count()).toBeGreaterThan(0);
        const pickClass = await page.getByTestId("pc-own-upload-pick").getAttribute("class");
        expect(pickClass ?? "").not.toMatch(/\bprimary\b/);
        if (vp.label === "1386") {
          const panelWidth = await page.getByTestId("pc-own-upload").evaluate((el) => {
            const rect = el.getBoundingClientRect();
            return rect.width;
          });
          expect(panelWidth).toBeLessThanOrEqual(640.5);
        }
        if (vp.label === "390") {
          await assertUploadPickButtonsLayout(page);
        }
        await assertNoHorizontalOverflow(page);

        const flowFile = path.join(artifactDir, `own-catalog-${vp.label}-${theme}.html`);
        writeFileSync(flowFile, catalogPageHtml(flowInner, theme));
        await page.goto(`file://${flowFile}`);
        await page.getByTestId("pc-list").waitFor({ state: "visible" });
        expect(await page.getByText("Коробка тест E2E").count()).toBeGreaterThan(0);
        expect(await page.getByText("Модель из файла").count()).toBeGreaterThan(0);
        expect(await page.getByTestId("pc-own-upload-file").count()).toBe(1);
        expect(await page.getByTestId("pc-own-add-manual").count()).toBe(1);
        expect(await page.getByTestId("pc-own-connect-1c").count()).toBe(0);
        await assertNoHorizontalOverflow(page);

        await page.close();
      });
    }
  }
});