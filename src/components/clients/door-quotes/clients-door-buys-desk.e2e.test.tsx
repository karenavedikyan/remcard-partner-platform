/**
 * @vitest-environment jsdom
 * З-5: вкладка «Закупки» в «Клиентах».
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { chromium, type Browser } from "playwright";
import { DoorCalculatorLkWizard } from "@/components/doorCalculator/DoorCalculatorLkWizard";
import { CabinetPresentationProvider } from "@/components/layout/CabinetPresentationContext";
import { cabinetPresentationFixture } from "@/lib/cabinet-presentation/test-fixtures";
import type { AuthUser } from "@/lib/types";
import type { ProContextSnapshot } from "@/lib/profile-cabinet-access";
import {
  fetchOrganizationDoorQuote,
  fetchOrganizationDoorQuotes,
} from "@/lib/organization-door-quotes/api";
import type { OrganizationDoorPurchaseListItem } from "@/lib/organization-door-purchases/types";
import deskTabCss from "@/components/clients/material-requests/store-material-requests.module.css";
import quotesCss from "./door-quotes-desk.module.css";
import receivingCss from "@/components/clients/receiving/receiving.module.css";
import mrCss from "@/components/clients/material-requests/store-material-requests.module.css";

const VIEWPORTS = [
  { width: 390, label: "390" },
  { width: 1386, label: "1386" },
] as const;

const ITEMS: OrganizationDoorPurchaseListItem[] = [
  {
    id: "dp-draft",
    quoteId: "dq-draft",
    quoteIds: ["dq-draft"],
    orderNo: 7,
    client: "Клиент Тест",
    seller: "",
    status: "draft",
    title: "Черновая заявка",
    lines: [{ k: "box", name: "Короб", unit: "шт", qty: 2, est: 500 }],
    total: null,
    date: "2026-03-01",
    token: null,
    answer: null,
    invoice: null,
  },
  {
    id: "dp-invoiced",
    quoteId: "dq-z5",
    quoteIds: ["dq-z5"],
    orderNo: null,
    client: "Клиент Тест",
    seller: "Оптовик Юг",
    status: "invoiced",
    title: "Двери и проёмы",
    lines: [
      { k: "box", name: "Короб", unit: "шт", qty: 3, est: 780 },
      { k: "hinge", name: "Петля", unit: "шт", qty: 4, est: 111 },
    ],
    total: 2784,
    date: "2026-03-15",
    token: "tok-z5",
    answer: {
      prices: { box: 800, hinge: 120 },
      availability: { box: "yes", hinge: "no" },
      term: "3 дня",
    },
    invoice: { name: "invoice.pdf", url: "https://example.test/inv.pdf", at: "2026-03-16" },
  },
  {
    id: "dp-shipped",
    quoteId: "dq-z5b",
    quoteIds: ["dq-z5b"],
    orderNo: 12,
    client: "Иван",
    seller: "Оптовик Юг",
    status: "shipped",
    title: "Двери",
    lines: [{ k: "blade", name: "Полотно", unit: "шт", qty: 1, est: 6000 }],
    total: 6100,
    date: "2026-03-10",
    token: "tok-ship",
    answer: {
      prices: { blade: 6100 },
      availability: { blade: "order" },
      term: "5 дней",
    },
    invoice: { name: "i.pdf", url: "https://example.test/i.pdf", at: "2026-03-11" },
  },
  {
    id: "dp-long",
    quoteId: "dq-long",
    quoteIds: ["dq-long"],
    orderNo: 40,
    client: "Иван",
    seller: "Оптовик Юг",
    status: "invoiced",
    title: "Двери длинное название",
    lines: [
      {
        k: "blade",
        name: "Полотно Скандинавия 800 мм",
        unit: "шт",
        qty: 1,
        est: 9000,
      },
    ],
    total: 9000,
    date: "2026-03-20",
    token: "tok-long",
    answer: {
      prices: { blade: 9000 },
      availability: { blade: "yes" },
      term: "2 дня",
    },
    invoice: {
      name: "long.pdf",
      url: "https://example.test/long-inv.pdf",
      at: "2026-03-21",
    },
  },
];

let mockSearch = "tab=buys";
let statusPosts: Array<{ id: string; action: string }> = [];
const routerPush = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: routerPush }),
  useSearchParams: () => new URLSearchParams(mockSearch),
  usePathname: () => "/doors-calculator",
}));

vi.mock("@/lib/clients-parity/receiving-appeals-api", () => ({
  fetchReceivingAppealsWorkspace: vi.fn().mockResolvedValue({
    ok: true,
    data: { appeals: [], nextCursor: null },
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
  fetchOrganizationDoorQuotes: vi.fn(async () => ({ items: [], canManageOrders: true })),
  fetchOrganizationDoorQuotesMine: vi.fn(async () => ({ items: [], canManageOrders: true })),
  fetchOrganizationDoorQuote: vi.fn(async () => {
    throw new Error("not mocked");
  }),
  postOrganizationDoorQuoteStatus: vi.fn(),
}));

vi.mock("@/lib/organization-door-purchases/api", () => ({
  fetchOrganizationDoorPurchases: vi.fn(async () => ({ items: ITEMS })),
  postOrganizationDoorPurchaseStatus: vi.fn(async (id: string, action: string) => {
    statusPosts.push({ id, action });
    const item = ITEMS.find((x) => x.id === id)!;
    const nextStatus =
      action === "send"
        ? "sent"
        : action === "paid"
          ? "paid"
          : action === "received"
            ? "received"
            : action === "cancel"
              ? "off"
              : item.status;
    const nextToken = action === "send" ? "tok-sent-new" : item.token;
    return {
      item: {
        ...item,
        status: nextStatus as OrganizationDoorPurchaseListItem["status"],
        token: nextToken,
      },
    };
  }),
}));

const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");
const MR_GLOBAL = readFileSync(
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

const DOOR_WIZARD_CSS = readFileSync(
  path.join(process.cwd(), "src/components/doorCalculator/door-wizard.css"),
  "utf8",
);

const STYLES = [
  GLOBALS_CSS,
  MR_GLOBAL,
  DOOR_WIZARD_CSS,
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
  moduleCssWithHashes(
    path.join(process.cwd(), "src/components/clients/material-requests/store-material-requests.module.css"),
    mrCss as Record<string, string>,
  ),
].join("\n");

function shellHtml(markup: string, theme: "light" | "dark") {
  return `<!doctype html><html lang="ru" data-theme="${theme}"><head><meta charset="utf-8"><style>
${STYLES}
html,body{margin:0;min-height:100%;background:var(--bg);padding:16px;box-sizing:border-box}
*,*::before,*::after{box-sizing:border-box}
</style></head><body><div class="door-wizard ctx-lk embedded-in-cabinet">${markup}</div></body></html>`;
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

const employeePro: ProContextSnapshot = {
  role: "ORG_MEMBER",
  organization: { id: "org-1", name: "Магазин", partnerType: "STORE", storeCategories: ["doors"] },
  branches: [],
  activeBranch: null,
};

function calcShell(pro: ProContextSnapshot = ownerPro) {
  return (
    <CabinetPresentationProvider value={cabinetPresentationFixture(ownerUser, pro)}>
      <DoorCalculatorLkWizard />
    </CabinetPresentationProvider>
  );
}

describe("clients door buys desk", () => {
  let browser: Browser;

  beforeAll(async () => {
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
  });

  afterEach(() => {
    cleanup();
    statusPosts = [];
    routerPush.mockClear();
    localStorage.clear();
  });

  it("filters, send from draft, marks paid/received, detail table and calc", async () => {
    const user = userEvent.setup();
    mockSearch = "tab=buys";
    render(calcShell());
    await screen.findByTestId("calc-buys-embed");
    expect(screen.getByTestId("ch-tab-buys")).toBeTruthy();

    expect(screen.getByTestId("ch-b-filters-seller")).toBeTruthy();
    expect(screen.getByTestId("ch-b-filter-seller-unset")).toBeTruthy();
    expect(screen.getByTestId("ch-b-filter-status-all")).toBeTruthy();
    expect(screen.queryByTestId("ch-b-filter-status-active")).toBeNull();

    await screen.findByTestId("ch-b-deal-dp-invoiced");
    expect(within(screen.getByTestId("ch-b-deal-dp-invoiced")).getByText("Оптовик Юг")).toBeTruthy();
    expect(within(screen.getByTestId("ch-b-deal-dp-invoiced")).getByText(/Счёт выставлен/)).toBeTruthy();

    await user.click(screen.getByTestId("ch-b-filter-seller-unset"));
    await user.click(within(screen.getByTestId("ch-b-deal-dp-draft")).getByTestId("ch-b-row-action-send-dp-draft"));
    await waitFor(() =>
      expect(statusPosts.some((p) => p.id === "dp-draft" && p.action === "send")).toBe(true),
    );

    await user.click(screen.getByTestId("ch-b-filter-seller-all"));
    await user.click(screen.getByTestId("ch-b-filter-status-invoiced"));

    await user.click(
      within(await screen.findByTestId("ch-b-deal-dp-invoiced")).getByTestId(
        "ch-b-row-action-paid-dp-invoiced",
      ),
    );
    await waitFor(() => expect(statusPosts.some((p) => p.id === "dp-invoiced" && p.action === "paid")).toBe(true));

    await user.click(screen.getByTestId("ch-b-filter-status-all"));
    await user.click(screen.getByTestId("ch-b-deal-open-dp-invoiced"));
    const detailInv = await screen.findByTestId("ch-b-detail");
    expect(within(detailInv).getByTestId("ch-b-detail-title").textContent).toMatch(
      /Заявка · Оптовик Юг/,
    );
    expect(within(detailInv).getByTestId("ch-b-pos-total").textContent).toMatch(/Итого/);
    expect(within(detailInv).getByTestId("ch-b-unavailable-count").textContent).toMatch(
      /Нет в наличии: 1/,
    );
    const invoiceLink = within(detailInv).getByTestId("ch-b-invoice");
    expect(invoiceLink).toHaveAttribute("href", "https://example.test/inv.pdf");
    expect(invoiceLink.textContent).toMatch(/Счёт от/);
    expect(within(detailInv).getByTestId("ch-b-status-hint")).toBeTruthy();
    expect(within(detailInv).getByTestId("ch-b-copy-link")).toBeTruthy();
    await user.click(within(detailInv).getByTestId("ch-b-detail-close"));
    expect(screen.getByTestId("ch-b-list")).toBeTruthy();

    const shippedRow = screen.getByTestId("ch-b-deal-dp-shipped");
    expect(shippedRow.textContent).toMatch(/1 позиция/);

    await user.click(screen.getByTestId("ch-b-deal-open-dp-long"));
    const detailLong = await screen.findByTestId("ch-b-detail");
    expect(within(detailLong).queryByTestId("ch-b-unavailable-count")).toBeNull();
    expect(within(detailLong).getByText("Полотно Скандинавия 800 мм")).toBeTruthy();
    expect(within(detailLong).getByTestId("ch-b-invoice")).toHaveAttribute(
      "href",
      "https://example.test/long-inv.pdf",
    );
    await user.click(within(detailLong).getByTestId("ch-b-detail-close"));

    await user.click(screen.getByTestId("ch-b-deal-open-dp-shipped"));
    const detail = await screen.findByTestId("ch-b-detail");
    expect(within(detail).queryByTestId("ch-b-copy-link")).toBeNull();
    await user.click(within(detail).getByTestId("ch-b-action-primary"));
    await waitFor(() =>
      expect(statusPosts.some((p) => p.id === "dp-shipped" && p.action === "received")).toBe(true),
    );

    await user.click(within(detail).getByTestId("ch-b-open-calc"));
    await waitFor(() => {
      expect(routerPush).toHaveBeenCalled();
      const url = String(routerPush.mock.calls.at(-1)?.[0]);
      expect(url).toMatch(/view=buy/);
      expect(url).toMatch(/quote=dq-z5b/);
    });
    expect(localStorage.getItem("door-purchase-buy-seed:dq-z5b")).toMatch(/6100/);
  });

  it("employee desk has no buys tab", () => {
    mockSearch = "tab=orders";
    render(calcShell(employeePro));
    expect(screen.queryByTestId("ch-tab-buys")).toBeNull();
  });

  it("buy-from dialog: compact checkbox, positions label, layout 390 and 1386", async () => {
    const user = userEvent.setup();
    mockSearch = "tab=buys";
    vi.mocked(fetchOrganizationDoorQuotes).mockResolvedValue({
      items: [
        {
          id: "dq-pick-1",
          client: "Иван Тест",
          phone: "",
          title: "2 проёма",
          meta: "двери",
          total: 1000,
          noCalc: false,
          status: "order",
          orderNo: 12,
          createdAt: "",
          updatedAt: "",
          docs: { kp: false, buy: false, task: false },
        },
      ],
      canManageOrders: true,
    });
    vi.mocked(fetchOrganizationDoorQuote).mockResolvedValue({
      item: {
        id: "dq-pick-1",
        client: "Иван Тест",
        phone: "",
        title: "2 проёма",
        meta: "",
        total: 1000,
        noCalc: false,
        status: "order",
        orderNo: 12,
        createdAt: "",
        updatedAt: "",
        docs: { kp: false, buy: false, task: false },
        state: {
          purchaseLines: Array.from({ length: 7 }, (_, i) => ({
            k: `box-${i}`,
            name: `Позиция ${i + 1}`,
            unit: "шт",
            qty: 1,
            est: 100,
            seller: "",
          })),
        },
      },
    } as Awaited<ReturnType<typeof fetchOrganizationDoorQuote>>);

    const { container } = render(calcShell());
    await screen.findByTestId("calc-buys-embed");
    await user.click(screen.getByTestId("cd-b-new"));
    await user.click(await screen.findByTestId("cd-b-from"));
    const pick = await screen.findByTestId("cd-pick-dq-pick-1");
    expect(pick.textContent).toMatch(/7 позиций/);
    expect(pick.textContent).toMatch(/№ 12 · Иван Тест/);

    const checkbox = within(pick).getByRole("checkbox");
    const markup = container.innerHTML;
    for (const theme of ["light", "dark"] as const) {
      for (const vp of VIEWPORTS) {
        const page = await browser.newPage({ viewport: { width: vp.width, height: 900 } });
        await page.setContent(shellHtml(markup, theme), { waitUntil: "domcontentloaded" });
        await page.waitForSelector('[data-testid="cd-pick-dq-pick-1"]');
        const box = await page.locator('[data-testid="cd-pick-dq-pick-1"] input[type="checkbox"]').boundingBox();
        expect(box?.width, `checkbox ${vp.label} ${theme}`).toBeLessThanOrEqual(24);
        expect(box?.height, `checkbox ${vp.label} ${theme}`).toBeLessThanOrEqual(24);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, `dialog ${vp.label} ${theme}`).toBeLessThanOrEqual(2);
        await page.close();
      }
    }
  });

  it("layout at 390 and 1386 in light and dark", async () => {
    const user = userEvent.setup();
    mockSearch = "tab=buys";
    const { container } = render(calcShell());
    await screen.findByTestId("calc-buys-embed");
    await user.click(screen.getByTestId("ch-b-deal-open-dp-long"));
    await screen.findByTestId("ch-b-detail");
    const markup = container.innerHTML;
    for (const theme of ["light", "dark"] as const) {
      for (const vp of VIEWPORTS) {
        const page = await browser.newPage({ viewport: { width: vp.width, height: 900 } });
        await page.setContent(shellHtml(markup, theme), { waitUntil: "domcontentloaded" });
        await page.waitForSelector('[data-testid="ch-b-detail"]');
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, `${vp.label} ${theme}`).toBeLessThanOrEqual(2);
        await page.close();
      }
    }
  });
});