/**
 * @vitest-environment jsdom
 * НР-1: «Новый расчёт» и «Незаконченные расчёты» · Playwright 390/1386, light/dark.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { chromium, type Browser } from "playwright";
import { createElement, type ReactNode } from "react";
import { DoorCalculatorLkWizard } from "@/components/doorCalculator/DoorCalculatorLkWizard";
import { ClientsDoorQuotesWorkspace } from "@/components/clients/door-quotes/ClientsDoorQuotesWorkspace";
import { CabinetPresentationProvider } from "@/components/layout/CabinetPresentationContext";
import { cabinetPresentationFixture } from "@/lib/cabinet-presentation/test-fixtures";
import { DOORS_CATEGORY_KEY } from "@/lib/door-calculator/access";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";
import type { ProContextSnapshot } from "@/lib/profile-cabinet-access";
import type { AuthUser } from "@/lib/types";
import quotesCss from "./door-quotes-desk.module.css";

const VIEWPORTS = [
  { width: 390, label: "390" },
  { width: 1386, label: "1386" },
] as const;

const THEMES = ["light", "dark"] as const;

const draftItem: OrganizationDoorQuoteListItem = {
  id: "dq-draft-e2e",
  client: "",
  title: "Двери и проёмы",
  meta: "1 проём",
  total: 12000,
  status: "draft",
  orderNo: null,
  createdAt: "2026-12-28T10:00:00.000Z",
  updatedAt: "2026-12-28T10:00:00.000Z",
};

const storeUser: AuthUser = {
  id: "u1",
  email: "owner@example.com",
  name: "Owner",
  role: "BUSINESS",
};

const doorsProContext: ProContextSnapshot = {
  role: "ORG_OWNER",
  organization: {
    id: "org-1",
    name: "Дверной магазин",
    partnerType: "STORE",
    storeCategories: [DOORS_CATEGORY_KEY],
  },
  branches: [],
  activeBranch: null,
};

const presentation = cabinetPresentationFixture(storeUser, doorsProContext);

const pushMock = vi.fn();
const probeDoorQuotesMock = vi.fn(async () => "allowed" as const);
const fetchDoorQuotesMineMock = vi.fn();

let listItems: OrganizationDoorQuoteListItem[] = [];
let mineItems: OrganizationDoorQuoteListItem[] = [draftItem];
let mockSearch = "tab=quotes";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, replace: vi.fn(), back: vi.fn() }),
  useSearchParams: () => new URLSearchParams(mockSearch),
  usePathname: () => "/doors-calculator",
}));

vi.mock("@/lib/organization-door-quotes/api", () => ({
  probeOrganizationDoorQuotes: () => probeDoorQuotesMock(),
  fetchOrganizationDoorQuotes: vi.fn(async () => ({
    items: listItems,
    canManageOrders: true,
  })),
  fetchOrganizationDoorQuotesMine: () => fetchDoorQuotesMineMock(),
  postOrganizationDoorQuoteStatus: vi.fn(),
}));

vi.mock("@/components/doorCalculator/usePartnerDoorCatalogModels", () => ({
  usePartnerDoorCatalogModels: () => ({
    models: [
      {
        id: "i1",
        name: "Скандинавия",
        maker: "Тандор",
        price: 9800,
        blades: [{ w: 800, from: 851, to: 940 }],
        section: "inter",
      },
    ],
    status: "ready" as const,
    reload: vi.fn(),
  }),
}));

vi.mock("@/components/doorCalculator/usePartnerDoorAccessories", () => ({
  usePartnerDoorAccessories: () => ({
    items: [],
    status: "ready" as const,
    reload: vi.fn(),
  }),
}));

vi.mock("@/components/doorCalculator/usePartnerDoorRates", () => ({
  usePartnerDoorRates: () => ({
    items: [],
    status: "ready" as const,
    canEdit: false,
    reload: vi.fn(),
  }),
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

const QUOTES_CSS = moduleCssWithHashes(
  path.join(process.cwd(), "src/components/clients/door-quotes/door-quotes-desk.module.css"),
  quotesCss as Record<string, string>,
);

const STYLE_MOD = quotesCss as Record<string, string>;

const STYLES_BASE = [GLOBALS_CSS, MR_CSS, QUOTES_CSS].join("\n");

/** Разметка с теми же hashed-классами, что в QUOTES_CSS (innerHTML RTL может включать лишние классы). */
function emptyQuotesLayoutMarkup(): string {
  const embed = STYLE_MOD.embed ?? "";
  const drafts = STYLE_MOD.drafts ?? "";
  const empty = STYLE_MOD.emptyPanel ?? "";
  const btn = STYLE_MOD.newCalc ?? "";
  return `<div class="${embed}" data-testid="calc-quotes-embed"><button type="button" class="${drafts}" data-testid="ch-q-drafts"><span>Незаконченные расчёты: 1</span></button><section class="${empty}" data-testid="ch-q-empty"><p>Здесь будут расчёты для клиентов.</p><button type="button" class="${btn}" data-testid="ch-q-new">Новый расчёт</button></section></div>`;
}

function shellHtml(markup: string, theme: "light" | "dark", viewportWidth: number) {
  return `<!doctype html><html lang="ru" data-theme="${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=${viewportWidth}, initial-scale=1" /><style>
${STYLES_BASE}
html,body{margin:0;min-height:100%;background:var(--bg);padding:16px;box-sizing:border-box}
*,*::before,*::after{box-sizing:border-box}
</style></head><body>${markup}</body></html>`;
}

function quotesShell(children: ReactNode) {
  return createElement(CabinetPresentationProvider, { value: presentation }, children);
}

describe("clients door quotes new calc and drafts (НР-1)", () => {
  let browser: Browser;

  beforeAll(async () => {
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
  });

  beforeEach(() => {
    listItems = [];
    mineItems = [draftItem];
    mockSearch = "tab=quotes";
    pushMock.mockClear();
    probeDoorQuotesMock.mockResolvedValue("allowed");
    fetchDoorQuotesMineMock.mockImplementation(async () => ({
      items: mineItems,
      canManageOrders: true,
    }));
  });

  it("empty quotes with draft: chrome, journal deep link, new calc, layout", async () => {
    expect(STYLE_MOD.emptyPanel).toBeTruthy();
    expect(STYLE_MOD.newCalc).toBeTruthy();
    const user = userEvent.setup();
    render(quotesShell(createElement(ClientsDoorQuotesWorkspace, { reloadToken: 0 })));

    expect(await screen.findByTestId("ch-q-empty")).toBeInTheDocument();
    expect(screen.getByText(/Здесь будут расчёты для клиентов/)).toBeInTheDocument();
    expect(screen.getByTestId("ch-q-new")).toBeInTheDocument();
    expect(screen.getByTestId("ch-q-drafts")).toHaveTextContent("Незаконченные расчёты: 1");
    expect(fetchDoorQuotesMineMock).toHaveBeenCalledTimes(1);

    const layoutMarkup = emptyQuotesLayoutMarkup();

    await user.click(screen.getByTestId("ch-q-drafts"));
    expect(pushMock).toHaveBeenCalledWith("/doors-calculator?tab=journal&filter=draft");

    pushMock.mockClear();
    await user.click(screen.getByTestId("ch-q-new"));
    expect(pushMock).toHaveBeenCalledWith("/doors-calculator?new=1");

    cleanup();
    mockSearch = "tab=journal&filter=draft";
    render(<DoorCalculatorLkWizard />);
    await waitFor(() => expect(screen.getByTestId("ch-journal")).toBeInTheDocument());
    expect(screen.getByTestId("ch-j-filter-draft")).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId(`ch-j-${draftItem.id}`)).toBeInTheDocument();

    cleanup();
    mockSearch = "";
    render(<DoorCalculatorLkWizard />);
    expect(await screen.findByRole("heading", { name: /Сколько проёмов/i })).toBeInTheDocument();

    fetchDoorQuotesMineMock.mockClear();
    mineItems = [];
    render(quotesShell(createElement(ClientsDoorQuotesWorkspace, { reloadToken: 1 })));
    await screen.findByTestId("ch-q-empty");
    expect(screen.queryByTestId("ch-q-drafts")).toBeNull();
    expect(screen.getByTestId("ch-q-new")).toBeInTheDocument();
    expect(fetchDoorQuotesMineMock).toHaveBeenCalledTimes(1);

    for (const theme of THEMES) {
      for (const vp of VIEWPORTS) {
        const page = await browser.newPage({ viewport: { width: vp.width, height: 900 } });
        await page.setContent(shellHtml(layoutMarkup, theme, vp.width), {
          waitUntil: "domcontentloaded",
        });
        await page.waitForSelector('[data-testid="ch-q-empty"]', { timeout: 10_000 });
        await page.waitForSelector('[data-testid="ch-q-new"]', { timeout: 10_000 });
        await page.waitForSelector('[data-testid="ch-q-drafts"]', { timeout: 10_000 });
        const newBtn = page.locator('[data-testid="ch-q-empty"] [data-testid="ch-q-new"]');
        const panel = page.locator('[data-testid="ch-q-empty"]');
        const btnWidth = await newBtn.evaluate((el) => el.getBoundingClientRect().width);
        const panelContentWidth = await panel.evaluate((el) => {
          const s = getComputedStyle(el);
          return (
            el.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight)
          );
        });
        if (vp.width >= 1386) {
          expect(btnWidth, `${vp.label} ${theme} new width`).toBeLessThan(300);
        } else if (vp.width <= 390) {
          expect(btnWidth, `${vp.label} ${theme} new width`).toBeGreaterThan(
            panelContentWidth * 0.95,
          );
        }
        const drafts = page.locator('[data-testid="ch-q-drafts"]');
        const box = await drafts.evaluate((el) => {
          const s = getComputedStyle(el);
          return {
            height: el.getBoundingClientRect().height,
            borderWidth: s.borderTopWidth,
            radius: s.borderRadius,
            fontWeight: s.fontWeight,
          };
        });
        expect(box.height, `${vp.label} ${theme}`).toBeGreaterThanOrEqual(48);
        expect(box.borderWidth, `${vp.label} ${theme}`).toBe("1px");
        expect(box.radius, `${vp.label} ${theme}`).toBe("12px");
        expect(box.fontWeight, `${vp.label} ${theme}`).toBe("700");
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, `${vp.label} ${theme}`).toBeLessThanOrEqual(2);
        await page.close();
      }
    }
  });
});