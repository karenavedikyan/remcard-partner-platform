/**
 * @vitest-environment jsdom
 * Д-15: просчёты и заказы в «Клиентах», 390 / 1386, light/dark.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { render, screen } from "@testing-library/react";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { chromium, type Browser } from "playwright";
import { DoorCalculatorLkWizard } from "@/components/doorCalculator/DoorCalculatorLkWizard";
import { CabinetPresentationProvider } from "@/components/layout/CabinetPresentationContext";
import { cabinetPresentationFixture } from "@/lib/cabinet-presentation/test-fixtures";
import type { AuthUser } from "@/lib/types";
import type { ProContextSnapshot } from "@/lib/profile-cabinet-access";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";
import deskTabCss from "@/components/clients/material-requests/store-material-requests.module.css";
import quotesCss from "./door-quotes-desk.module.css";
import receivingCss from "@/components/clients/receiving/receiving.module.css";

const VIEWPORTS = [
  { width: 390, label: "390" },
  { width: 1386, label: "1386" },
] as const;

const e2eItems: OrganizationDoorQuoteListItem[] = [
  {
    id: "jq-e2e",
    client: "Дмитрий Орлов",
    title: "Двери и проёмы",
    meta: "3 проёма",
    total: 88525,
    status: "quote",
    orderNo: null,
    createdAt: "2026-12-26T10:00:00.000Z",
    updatedAt: "2026-12-26T10:00:00.000Z",
    docs: { kp: false, buy: false, task: false },
  },
];

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  useSearchParams: () => new URLSearchParams("tab=quotes"),
  usePathname: () => "/doors-calculator",
}));

vi.mock("@/lib/clients-parity/receiving-appeals-api", () => ({
  fetchReceivingAppealsWorkspace: vi.fn().mockResolvedValue({
    ok: true,
    data: { appeals: [{ id: "a1", stageId: "x" }], nextCursor: null },
  }),
  isReceivingAppealActive: () => true,
  RECEIVING_SYSTEM_STAGE: { NEW: "x" },
  receivingListHasMore: () => false,
}));

vi.mock("@/lib/clients-parity/fetch-observer-appeals", () => ({
  fetchObserverReferredAppeals: vi.fn().mockResolvedValue({ ok: true, appeals: [{ id: "p1" }] }),
}));

vi.mock("@/lib/organization-material-requests/api", () => ({
  fetchOrganizationMaterialRequestsNewCount: vi.fn().mockResolvedValue({ newCount: 0 }),
}));

vi.mock("@/lib/site-client-leads/api", () => ({
  fetchSiteClientLeads: vi.fn().mockResolvedValue({ assignments: [], total: 0 }),
}));

vi.mock("@/components/doorCalculator/usePartnerDoorCatalogModels", () => ({
  usePartnerDoorCatalogModels: () => ({
    models: [],
    status: "ready" as const,
    errorMessage: null,
    reload: vi.fn(),
  }),
}));

vi.mock("@/components/doorCalculator/usePartnerDoorAccessories", () => ({
  usePartnerDoorAccessories: () => ({
    items: [],
    status: "ready" as const,
    errorMessage: null,
    reload: vi.fn(),
  }),
}));

vi.mock("@/components/doorCalculator/usePartnerDoorRates", () => ({
  usePartnerDoorRates: () => ({
    items: [],
    status: "ready" as const,
    canEdit: true,
    errorMessage: null,
    reload: vi.fn(),
  }),
}));

vi.mock("@/lib/organization-door-quotes/api", () => ({
  probeOrganizationDoorQuotes: vi.fn(async () => "allowed"),
  fetchOrganizationDoorQuotes: vi.fn(async () => ({
    items: e2eItems,
    canManageOrders: true,
  })),
  fetchOrganizationDoorQuotesMine: vi.fn(async () => ({
    items: [],
    canManageOrders: true,
  })),
  postOrganizationDoorQuoteStatus: vi.fn(),
}));

const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");
const MR_CSS = readFileSync(
  path.join(process.cwd(), "src/components/repair-projects/repair-projects.global.css"),
  "utf8",
);

function moduleCssWithHashes(filePath: string, mod: Record<string, string>): string {
  const fileCss = readFileSync(filePath, "utf8");
  const map: Record<string, string> = {};
  for (const match of fileCss.matchAll(/\.([A-Za-z][\w-]*)/g)) {
    const local = match[1]!;
    const hashed = mod[local];
    if (typeof hashed === "string") map[local] = hashed;
  }
  let out = fileCss;
  for (const key of Object.keys(map).sort((a, b) => b.length - a.length)) {
    out = out.replaceAll(`.${key}`, `.${map[key]}`);
  }
  return out;
}

const STYLES = [
  GLOBALS_CSS,
  MR_CSS,
  moduleCssWithHashes(
    path.join(process.cwd(), "src/components/clients/material-requests/store-material-requests.module.css"),
    deskTabCss as Record<string, string>,
  ),
  moduleCssWithHashes(
    path.join(process.cwd(), "src/components/clients/door-quotes/door-quotes-desk.module.css"),
    quotesCss as Record<string, string>,
  ),
  moduleCssWithHashes(
    path.join(process.cwd(), "src/components/clients/receiving/receiving.module.css"),
    receivingCss as Record<string, string>,
  ),
].join("\n");

function shellHtml(markup: string, theme: "light" | "dark") {
  return `<!doctype html><html lang="ru" data-theme="${theme}"><head><meta charset="utf-8"><style>
${STYLES}
html,body{margin:0;min-height:100%;background:var(--bg);padding:16px;box-sizing:border-box}
*,*::before,*::after{box-sizing:border-box}
</style></head><body>${markup}</body></html>`;
}

const ownerUser: AuthUser = {
  id: "owner-1",
  displayName: "Владелец",
  role: "PRO",
  partnerType: "STORE",
  partnerActivities: ["STORE"],
  city: null,
  specializations: [],
  storeCategories: ["doors"],
};

const ownerPro: ProContextSnapshot = {
  role: "ORG_OWNER",
  organization: { id: "org-1", name: "Магазин", partnerType: "STORE", storeCategories: ["doors"] },
  branches: [],
  activeBranch: null,
};

describe("clients door quotes desk e2e layout", () => {
  let browser: Browser;

  beforeAll(async () => {
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
  });

  it("desk with quotes tab has no horizontal overflow in real browser", async () => {
    const { container } = render(
      <CabinetPresentationProvider value={cabinetPresentationFixture(ownerUser, ownerPro)}>
        <DoorCalculatorLkWizard />
      </CabinetPresentationProvider>,
    );
    await screen.findByTestId("calc-quotes-embed", undefined, { timeout: 10_000 });
    const markup = container.innerHTML;
    for (const theme of ["light", "dark"] as const) {
      for (const vp of VIEWPORTS) {
        const page = await browser.newPage({ viewport: { width: vp.width, height: 900 } });
        await page.setContent(shellHtml(markup, theme), { waitUntil: "domcontentloaded" });
        await page.waitForSelector('[data-testid="calc-quotes-embed"]', { timeout: 10_000 });
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, `${vp.label} ${theme}`).toBeLessThanOrEqual(2);
        const pill = page.locator('[data-testid="ch-deal-status-pill"]').first();
        await pill.waitFor({ state: "visible" });
        const borderStyle = await pill.evaluate((el) => {
          const s = getComputedStyle(el);
          return {
            width: s.borderWidth,
            style: s.borderStyle,
          };
        });
        expect(borderStyle.width).not.toBe("0px");
        expect(borderStyle.style).not.toBe("none");
        await page.close();
      }
    }
  });
});