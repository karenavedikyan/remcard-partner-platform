/**
 * @vitest-environment jsdom
 * Д-18: «Мои расчёты», черновик · Playwright 360/390/1386, light/dark.
 */
import "./door-calculator-vitest-mocks";
import { mkdirSync, mkdtempSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { chromium, type Browser } from "playwright";
import { createElement, type ReactNode } from "react";
import type { DoorCatalogModel } from "@/lib/doorCalculator";
import { newOpening } from "@/lib/doorCalculator/calc";
import {
  clearDoorWizardSession,
  writeDoorWizardSession,
  type DoorWizardSessionPayload,
} from "@/lib/doorCalculator/wizardSession";
import { DOOR_QUOTE_ACTIVE_ID_KEY } from "@/lib/organization-door-quotes/quote-id-session";
import {
  fetchDoorQuoteMock,
  fetchDoorQuotesMineMock,
  postDoorQuoteMock,
  probeDoorQuotesMock,
  routerPushMock,
} from "./door-calculator-vitest-mocks";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    onClick,
    ...rest
  }: {
    href: string;
    children: ReactNode;
    onClick?: (e: { preventDefault: () => void }) => void;
    [key: string]: unknown;
  }) =>
    createElement(
      "a",
      {
        href,
        onClick: (e: { preventDefault: () => void }) => onClick?.(e),
        ...rest,
      },
      children,
    ),
}));

let mockSearch = "";
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: routerPushMock, replace: vi.fn(), back: vi.fn() }),
  useSearchParams: () => new URLSearchParams(mockSearch),
  usePathname: () => "/doors-calculator",
}));

vi.mock("./usePartnerDoorCatalogModels", () => ({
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
    errorMessage: undefined,
    reload: vi.fn(),
  }),
}));

vi.mock("./usePartnerDoorAccessories", () => ({
  usePartnerDoorAccessories: () => ({
    items: [],
    status: "ready" as const,
    errorMessage: undefined,
    reload: vi.fn(),
  }),
}));

vi.mock("./usePartnerDoorRates", () => ({
  usePartnerDoorRates: () => ({
    items: [],
    status: "ready" as const,
    canEdit: false,
    errorMessage: undefined,
    reload: vi.fn(),
  }),
}));

import { DoorCalculatorLkWizard } from "./DoorCalculatorLkWizard";

const VIEWPORTS = [
  { width: 360, height: 800, label: "360" },
  { width: 390, height: 844, label: "390" },
  { width: 1386, height: 719, label: "1386" },
] as const;

const THEMES = ["light", "dark"] as const;

const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");
const WIZARD_CSS = readFileSync(
  path.join(process.cwd(), "src/components/doorCalculator/door-wizard.css"),
  "utf8",
);
const DESK_CSS = readFileSync(
  path.join(process.cwd(), "src/components/clients/door-quotes/door-quotes-desk.module.css"),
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

const prices = {
  blade: 9800,
  box: 1200,
  d100: 890,
  nal: 580,
  hinge: 210,
  handle: 1500,
  lock: 900,
  coupe: 3500,
};

function baseSession(): DoorWizardSessionPayload {
  return {
    v: 1,
    openings: [{ ...newOpening(1), w: "900", h: "2100", depth: "250" }],
    step: 4,
    cur: 0,
    modelId: "i1",
    manual: { on: false, name: "", maker: "" },
    prices,
    pricesFor: "i1",
    disc: "",
    share: true,
    obj: { client: "Иван Петров", phone: "", address: "" },
    variants: [],
    vi: 0,
    calcMode: "doors_only",
  };
}

function pageHtml(inner: string, theme: "light" | "dark"): string {
  const themeAttr = theme === "dark" ? ' data-theme="dark"' : "";
  return `<!DOCTYPE html><html lang="ru"${themeAttr}><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${WIZARD_CSS}</style><style>${DESK_CSS}</style></head>
<body>${inner}</body></html>`;
}

describe("door calculator D-18 my calcs", () => {
  let browser: Browser;
  const artifactDir = mkdtempSync(path.join(os.tmpdir(), "door-calc-d18-snap-"));
  mkdirSync(artifactDir, { recursive: true });
  let postCalls: unknown[] = [];
  const journalItems = [
    {
      id: "dq-draft",
      client: "",
      title: "Двери и проёмы",
      meta: "1 проём",
      total: 12000,
      status: "draft" as const,
      orderNo: null,
      createdAt: "2026-12-27T10:00:00.000Z",
      updatedAt: "2026-12-27T10:00:00.000Z",
    },
    {
      id: "dq-quote",
      client: "Мария",
      title: "Двери и проёмы",
      meta: "2 проёма",
      total: 22000,
      status: "quote" as const,
      orderNo: null,
      createdAt: "2026-12-26T10:00:00.000Z",
      updatedAt: "2026-12-26T10:00:00.000Z",
    },
  ];

  beforeAll(async () => {
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
  });

  beforeEach(() => {
    mockSearch = "";
    postCalls = [];
    clearDoorWizardSession();
    sessionStorage.clear();
    probeDoorQuotesMock.mockResolvedValue("allowed");
    fetchDoorQuotesMineMock.mockResolvedValue({
      items: journalItems,
      canManageOrders: true,
    });
    postDoorQuoteMock.mockImplementation(async (body: { id?: string; draft?: boolean; sent?: boolean }) => {
      postCalls.push(body);
      const id = body.id ?? "dq-new";
      return {
        locked: false,
        item: {
          id,
          client: typeof body.client === "string" ? body.client : "",
          title: "Двери и проёмы",
          meta: "1 проём",
          total: 12000,
          status: body.draft ? "draft" : body.sent ? "client" : "quote",
          orderNo: null,
          createdAt: "2026-12-27T10:00:00.000Z",
          updatedAt: "2026-12-27T10:00:00.000Z",
        },
      };
    });
    fetchDoorQuoteMock.mockResolvedValue({
      item: {
        ...journalItems[0],
        state: baseSession(),
      },
    });
    routerPushMock.mockClear();
  });

  afterEach(() => {
    cleanup();
  });

  it("auto-saves a single draft on step 4", async () => {
    const user = userEvent.setup();
    writeDoorWizardSession({ ...baseSession(), step: 3 });
    render(<DoorCalculatorLkWizard />);
    const next = await screen.findByRole("button", { name: /Рассчитать/i });
    await user.click(next);
    await waitFor(
      () => {
        const drafts = postCalls.filter(
          (b) => (b as { draft?: boolean }).draft === true && !(b as { id?: string }).id,
        );
        expect(drafts.length).toBe(1);
      },
      { timeout: 3000 },
    );
    await waitFor(
      () => {
        const drafts = postCalls.filter((b) => (b as { draft?: boolean }).draft === true);
        expect(drafts.length).toBe(1);
      },
      { timeout: 1000 },
    );
  });

  it("journal tab, filters, open quote, empty without rights", async () => {
    const user = userEvent.setup();
    render(<DoorCalculatorLkWizard />);
    expect(await screen.findByTestId("ch-tab-journal")).toHaveTextContent(/Мои расчёты · 2/);
    await user.click(screen.getByTestId("ch-tab-journal"));
    expect(await screen.findByTestId("ch-journal")).toBeInTheDocument();
    await user.click(screen.getByTestId("ch-j-filter-draft"));
    expect(screen.getByTestId("ch-j-dq-draft")).toBeInTheDocument();
    await user.click(screen.getByTestId("ch-j-dq-draft"));
    expect(routerPushMock).toHaveBeenCalledWith("/doors-calculator?quote=dq-draft");

    cleanup();
    probeDoorQuotesMock.mockResolvedValue("forbidden");
    render(<DoorCalculatorLkWizard />);
    await waitFor(() => expect(screen.queryByTestId("ch-tab-journal")).toBeNull());
  });

  it("promotes draft to quote without duplicate create", async () => {
    mockSearch = "quote=dq-draft";
    writeDoorWizardSession(baseSession());
    sessionStorage.setItem(DOOR_QUOTE_ACTIVE_ID_KEY, "dq-draft");
    const user = userEvent.setup();
    render(<DoorCalculatorLkWizard />);
    await waitFor(() => expect(screen.getByTestId("door-quote-save")).toBeTruthy());
    await user.click(screen.getByTestId("door-quote-save"));
    await waitFor(() => {
      const finals = postCalls.filter((b) => (b as { draft?: boolean }).draft !== true);
      expect(finals.length).toBeGreaterThanOrEqual(1);
      expect((finals.at(-1) as { id?: string }).id).toBe("dq-draft");
    });
  });

  it("layout snapshots at viewports and themes", async () => {
    render(<DoorCalculatorLkWizard />);
    const tabs = await screen.findByTestId("ch-tab-journal");
    const user = userEvent.setup();
    await user.click(tabs);
    await screen.findByTestId("ch-journal");
    const journalHtml = document.querySelector("[data-testid=ch-journal]")?.outerHTML ?? "";

    for (const vp of VIEWPORTS) {
      for (const theme of THEMES) {
        const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
        await page.setContent(pageHtml(`<div class="door-wizard ctx-lk embedded-in-cabinet">${journalHtml}</div>`, theme));
        const shot = path.join(artifactDir, `d18-journal-${vp.label}-${theme}.png`);
        await page.screenshot({ path: shot, fullPage: true });
        await page.close();
      }
    }
  });
});