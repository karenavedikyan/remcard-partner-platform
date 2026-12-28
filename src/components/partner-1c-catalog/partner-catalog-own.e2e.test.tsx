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

const CATALOG_CSS = readFileSync(
  path.join(process.cwd(), "src/components/partner-1c-catalog/Partner1cCatalog.module.css"),
  "utf8",
);
const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");

function catalogPageHtml(inner: string, theme: "light" | "dark"): string {
  const themeAttr = theme === "dark" ? ' data-theme="dark"' : "";
  return `<!DOCTYPE html><html lang="ru"${themeAttr}><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${CATALOG_CSS}</style></head>
<body>${inner}</body></html>`;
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

  const section = container.querySelector('[data-testid="product-catalog-section"]');
  if (!section) throw new Error("product-catalog-section missing");
  return section.innerHTML;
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
        const inner = await mountOwnCatalogFlowHtml();
        const file = path.join(artifactDir, `own-catalog-${vp.label}-${theme}.html`);
        writeFileSync(file, catalogPageHtml(inner, theme));

        const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
        await page.goto(`file://${file}`);
        await page.getByTestId("pc-list").waitFor({ state: "visible" });
        expect(await page.getByText("Коробка тест E2E").count()).toBeGreaterThan(0);
        expect(await page.getByText("Модель из файла").count()).toBeGreaterThan(0);
        expect(await page.getByTestId("pc-own-upload-file").count()).toBe(1);
        expect(await page.getByTestId("pc-own-add-manual").count()).toBe(1);

        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
        );
        expect(overflow).toBe(false);
        await page.close();
      });
    }
  }
});