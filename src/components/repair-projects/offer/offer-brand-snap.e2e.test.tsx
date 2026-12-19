/**
 * @vitest-environment jsdom
 * Снимки блока «От кого предложение» из RepairProjectOfferWorkspace @ 390 / 1386.
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { cleanup, render, waitFor } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser } from "playwright";
import { createElement, type ReactNode } from "react";
import { RepairProjectOfferWorkspace } from "@/components/repair-projects/offer/RepairProjectOfferWorkspace";
import { DETAIL_FIXTURE_ACTIVE } from "@/lib/repair-projects/detail-fixtures";
import type { RepairOfferLogoSource, RepairProjectOfferResponse } from "@/lib/repair-projects/offer-types";
import { offerBrandSnapSheet } from "@/components/repair-projects/offer/offer-brand-snap-harness";
import { vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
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

vi.mock("@/components/ui/CopyButton", () => ({
  CopyButton: () => null,
}));

const fetchRepairProjectDetail = vi.fn();
const fetchRepairProjectOffer = vi.fn();
const fetchRepairProjectOfferProfile = vi.fn();
const postRepairEstimate = vi.fn();
const remcardFetch = vi.fn();

vi.mock("@/lib/repair-projects/draft-api", () => ({
  fetchRepairProjectWizardDraft: vi.fn().mockRejectedValue(new Error("NOT_FOUND")),
}));

vi.mock("@/lib/repair-projects/api", () => ({
  fetchRepairProjectDetail: (...args: unknown[]) => fetchRepairProjectDetail(...args),
  fetchRepairProjectOffer: (...args: unknown[]) => fetchRepairProjectOffer(...args),
  fetchRepairProjectOfferProfile: (...args: unknown[]) => fetchRepairProjectOfferProfile(...args),
  postRepairEstimate: (...args: unknown[]) => postRepairEstimate(...args),
  patchRepairProjectOffer: vi.fn(),
  patchRepairProjectOfferProfile: vi.fn(),
  postRepairProjectOfferSend: vi.fn(),
  postRepairProjectOfferRevoke: vi.fn(),
  postRepairProjectOfferContact: vi.fn(),
  deleteRepairProjectOfferContact: vi.fn(),
  postRepairProjectOfferStaff: vi.fn(),
  uploadRepairProjectOfferLogo: vi.fn(),
  deleteRepairProjectOfferLogo: vi.fn(),
  fetchCalculatorRef: vi.fn().mockResolvedValue({ cities: [], kinds: {}, locality: {} }),
  fetchNavigatorRef: vi.fn(),
  fetchWizardClients: vi.fn().mockResolvedValue([]),
}));

vi.mock("@/lib/api-client", () => ({
  remcardFetch: (...args: unknown[]) => remcardFetch(...args),
  RemcardApiError: class RemcardApiError extends Error {},
}));

vi.mock("@/lib/repair-projects/offer-pdf", () => ({
  downloadOfferSheetPdf: vi.fn(),
  offerPdfDownloadFilename: (n: string) => `КП-${n}.pdf`,
  pickOfferSheetElement: () => null,
}));

import { BACKEND_GET_OFFER_WIRE_DRAFT } from "@/lib/repair-projects/backend-draft-wire.fixtures";
import type { RepairProjectOfferProfile } from "@/lib/repair-projects/offer-types";

const VIEWPORTS = [390, 1386] as const;
const THEMES = ["light", "dark"] as const;

const offerProfileStub: RepairProjectOfferProfile = {
  execLegal: "",
  inn: null,
  logoUrl: "data:image/png;base64,own",
  contacts: [],
  staff: [],
  defaultResponsibleKey: null,
  offerAckVersion: "1",
  offerAckAt: "2026-12-01T00:00:00.000Z",
  offerAckText: "Я отвечаю за расчёт.",
  offerTermsVersion: "1",
  nextOfferSeq: 15,
  updatedAt: "2026-12-08T00:00:00.000Z",
};

function offerResponse(logoSource: RepairOfferLogoSource): RepairProjectOfferResponse {
  const sheetPatch = offerBrandSnapSheet(logoSource, {
    hasProfileLogo: logoSource !== null,
  });
  return {
    offer: BACKEND_GET_OFFER_WIRE_DRAFT.offer,
    sheet: {
      ...BACKEND_GET_OFFER_WIRE_DRAFT.sheet,
      ...sheetPatch,
    },
  };
}

function resolveArtifactDir(): string {
  const fromEnv = process.env.RT_OFFER_BRAND_SNAP_DIR?.trim();
  if (fromEnv) return fromEnv;
  return mkdtempSync(path.join(os.tmpdir(), "rt-offer-brand-snap-"));
}

const RT_CSS = readFileSync(
  path.join(process.cwd(), "src/components/repair-projects/repair-projects.global.css"),
  "utf8",
);
const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");

function pageHtml(inner: string, theme: "light" | "dark"): string {
  return `<!DOCTYPE html><html lang="ru" data-theme="${theme}"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${RT_CSS}</style></head>
<body class="rt-scope">${inner}</body></html>`;
}

async function mountWorkspaceBrand(logoSource: RepairOfferLogoSource): Promise<string> {
  fetchRepairProjectDetail.mockResolvedValue(DETAIL_FIXTURE_ACTIVE);
  fetchRepairProjectOfferProfile.mockResolvedValue(offerProfileStub);
  postRepairEstimate.mockResolvedValue({ objectSummary: "Квартира, 64 м²" });
  remcardFetch.mockImplementation(async (path: string) => {
    if (path === "/api/auth/me") {
      return { user: { displayName: "Owner", publicId: "pub", partnerType: "COMPANY" } };
    }
    if (path === "/api/pro/context") {
      return { role: "ORG_OWNER", organization: { id: "o1", name: "Org", partnerType: "COMPANY" } };
    }
    return null;
  });
  fetchRepairProjectOffer.mockResolvedValue(offerResponse(logoSource));

  render(<RepairProjectOfferWorkspace projectId={DETAIL_FIXTURE_ACTIVE.r.id} />);
  await waitFor(() => expect(document.querySelector("[data-testid='rt-offer-brand']")).toBeTruthy());
  const grid = document.querySelector(".rt-offer-grid");
  if (!grid) throw new Error("rt-offer-grid missing");
  return grid.outerHTML;
}

describe("offer brand snapshots (workspace)", () => {
  let browser: Browser;
  let artifactDir = "";
  let removeArtifactDir = false;

  beforeAll(async () => {
    const fromEnv = process.env.RT_OFFER_BRAND_SNAP_DIR?.trim();
    artifactDir = resolveArtifactDir();
    removeArtifactDir = !fromEnv;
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
  });

  for (const logoSource of ["profile", "offer", null] as const) {
    for (const theme of THEMES) {
      for (const width of VIEWPORTS) {
        it(`brand block logoSource=${String(logoSource)} theme=${theme} width=${width}`, async () => {
          const inner = `<div class="rt-offer"><motion-note hidden></motion-note>${await mountWorkspaceBrand(logoSource)}</div>`;
          const file = path.join(
            artifactDir,
            `brand-ws-${String(logoSource)}-${theme}-${width}.html`,
          );
          writeFileSync(file, pageHtml(inner, theme), "utf8");
          const page = await browser.newPage({ viewport: { width, height: 900 } });
          await page.goto(`file://${file}`);
          const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth,
          );
          expect(overflow).toBe(0);

          const brand = page.locator("[data-testid='rt-offer-brand']");
          const borderTop = await brand.evaluate((el) => {
            const style = getComputedStyle(el);
            return { width: style.borderTopWidth, style: style.borderTopStyle };
          });
          expect(borderTop.width).toBe("1px");
          expect(borderTop.style).toBe("solid");
          const buttons = brand.locator(".row .btn, .row a.btn, .row .rt-btn-sm");
          const count = await buttons.count();
          expect(count).toBeGreaterThan(0);
          for (let i = 0; i < count; i++) {
            const box = await buttons.nth(i).boundingBox();
            expect(box).toBeTruthy();
            expect(box!.height).toBeGreaterThanOrEqual(34);
            expect(box!.height).toBeLessThanOrEqual(42);
            const brandBox = await brand.boundingBox();
            expect(brandBox).toBeTruthy();
            expect(box!.width).toBeGreaterThan(brandBox!.width * 0.85);
          }

          await brand.screenshot({
            path: path.join(artifactDir, `brand-ws-${String(logoSource)}-${theme}-${width}.png`),
          });
          await page.close();
        });
      }
    }
  }
});