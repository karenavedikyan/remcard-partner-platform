/**
 * @vitest-environment jsdom
 * В-3: возврат из расчёта к спискам заказов, просчётов и закупок.
 */
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { newOpening } from "@/lib/doorCalculator/calc";
import type { DoorWizardSessionPayload } from "@/lib/doorCalculator/wizardSession";
import { DOOR_CALC_QUOTE_FROM_LABEL, type DoorCalcQuoteFromList } from "@/lib/door-calculator/quote-open-href";
import { DoorCalculatorLkWizard } from "./DoorCalculatorLkWizard";
import {
  rememberDoorQuotesMineList,
  rememberDoorQuotesProbe,
  resetDoorQuotesLkPageMemoryForTests,
} from "@/lib/organization-door-quotes/lk-page-memory";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";

const probeMock = vi.fn();
const mineMock = vi.fn();
const quoteDetailMock = vi.fn();
const routerPushMock = vi.fn();
const routerReplaceMock = vi.fn();

let mockSearch = "";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: routerPushMock, replace: routerReplaceMock, back: vi.fn() }),
  useSearchParams: () => new URLSearchParams(mockSearch),
  usePathname: () => "/doors-calculator",
}));

vi.mock("@/lib/organization-door-quotes/api", () => ({
  probeOrganizationDoorQuotes: () => probeMock(),
  fetchOrganizationDoorQuotesMine: () => mineMock(),
  fetchOrganizationDoorQuote: (id: string) => quoteDetailMock(id),
  fetchOrganizationDoorQuotes: vi.fn().mockResolvedValue({ items: [], canManageOrders: true }),
  postOrganizationDoorQuote: vi.fn(),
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

vi.mock("@/components/clients/door-quotes/ClientsDoorQuotesWorkspace", () => ({
  ClientsDoorQuotesWorkspace: () => <div data-testid="ch-panel-quotes-inner" />,
}));

vi.mock("@/components/clients/door-quotes/ClientsDoorOrdersWorkspace", () => ({
  ClientsDoorOrdersWorkspace: () => <div data-testid="ch-panel-orders-inner" />,
}));

vi.mock("@/components/clients/door-quotes/ClientsDoorPurchasesWorkspace", () => ({
  ClientsDoorPurchasesWorkspace: () => <div data-testid="ch-panel-buys-inner" />,
}));

const QUOTE_ID = "dq-back-list";

function quoteSessionState(): DoorWizardSessionPayload {
  return {
    v: 1,
    openings: [{ ...newOpening(1), w: "900", h: "2100", depth: "250" }],
    step: 4,
    cur: 0,
    modelId: "i1",
    manual: { on: false, name: "", maker: "" },
    prices: {
      blade: 9800,
      box: 1200,
      hinge: 210,
      nal: 580,
      d100: 890,
      handle: 1500,
      lock: 900,
      coupe: 3500,
    },
    pricesFor: "i1",
    disc: "",
    share: true,
    obj: { client: "Клиент", phone: "", address: "" },
    variants: [],
    vi: 0,
    calcMode: "doors_only",
  };
}

function quoteDetailPayload() {
  const session = quoteSessionState();
  return {
    item: {
      id: QUOTE_ID,
      client: "Клиент",
      title: "Двери и проёмы",
      meta: "1 проём",
      total: 12000,
      status: "quote" as const,
      orderNo: null,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
      state: session as unknown as Record<string, unknown>,
    },
  };
}

const mineItems: OrganizationDoorQuoteListItem[] = [
  {
    id: QUOTE_ID,
    client: "",
    title: "T",
    meta: "m",
    total: 1,
    status: "quote",
    orderNo: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
];

const PANEL_TEST_ID: Record<DoorCalcQuoteFromList, string> = {
  orders: "ch-panel-orders",
  quotes: "ch-panel-quotes",
  buys: "ch-panel-buys",
};

function applyReplaceHref(href: string) {
  mockSearch = href.includes("?") ? (href.split("?")[1] ?? "") : "";
}

function panelVisible(testId: string) {
  const el = screen.getByTestId(testId);
  return !el.hasAttribute("hidden");
}

async function renderQuoteWithFrom(from: DoorCalcQuoteFromList, extra = "") {
  const qs = extra
    ? `quote=${QUOTE_ID}&from=${from}&${extra}`
    : `quote=${QUOTE_ID}&from=${from}`;
  mockSearch = qs;
  const view = render(<DoorCalculatorLkWizard />);
  await waitFor(() => expect(screen.getByTestId("ch-back")).toHaveTextContent(DOOR_CALC_QUOTE_FROM_LABEL[from]));
  await waitFor(() => expect(screen.getByRole("heading", { name: /Расчёт готов/i })).toBeInTheDocument());
  return view;
}

describe("DoorCalculatorLkWizard calc back (В-3)", () => {
  beforeEach(() => {
    mockSearch = "";
    resetDoorQuotesLkPageMemoryForTests();
    rememberDoorQuotesProbe("allowed");
    rememberDoorQuotesMineList({ items: mineItems, canManageOrders: true });
    probeMock.mockResolvedValue("allowed");
    mineMock.mockResolvedValue({ items: mineItems, canManageOrders: true });
    quoteDetailMock.mockResolvedValue(quoteDetailPayload());
    routerPushMock.mockReset();
    routerReplaceMock.mockReset();
    routerReplaceMock.mockImplementation(applyReplaceHref);
  });

  afterEach(() => {
    cleanup();
  });

  it("from=orders|quotes|buys: back label, hub tab after back/close; no back without from or after new calc", async () => {
    const user = userEvent.setup();

    for (const from of ["orders", "quotes", "buys"] as const) {
      cleanup();
      routerReplaceMock.mockClear();
      routerReplaceMock.mockImplementation(applyReplaceHref);
      const extra = from === "buys" ? "view=buy" : "";
      const { rerender } = await renderQuoteWithFrom(from, extra);

      const back = screen.getByTestId("ch-back");
      expect(back).toHaveTextContent(DOOR_CALC_QUOTE_FROM_LABEL[from]);

      await user.click(back);
      expect(routerReplaceMock).toHaveBeenCalledWith(`/doors-calculator?tab=${from}`);
      rerender(<DoorCalculatorLkWizard />);
      await waitFor(() => expect(panelVisible(PANEL_TEST_ID[from])).toBe(true));
      expect(screen.queryByTestId("ch-back")).toBeNull();

      cleanup();
      routerReplaceMock.mockClear();
      routerReplaceMock.mockImplementation(applyReplaceHref);
      const view2 = await renderQuoteWithFrom(from, extra);
      await user.click(screen.getByRole("button", { name: "Закрыть калькулятор" }));
      expect(routerReplaceMock).toHaveBeenCalledWith(`/doors-calculator?tab=${from}`);
      view2.rerender(<DoorCalculatorLkWizard />);
      await waitFor(() => expect(panelVisible(PANEL_TEST_ID[from])).toBe(true));
      expect(screen.queryByTestId("ch-back")).toBeNull();
    }

    cleanup();
    routerReplaceMock.mockClear();
    routerReplaceMock.mockImplementation(applyReplaceHref);

    mockSearch = `quote=${QUOTE_ID}`;
    render(<DoorCalculatorLkWizard />);
    await waitFor(() => expect(screen.getByRole("heading", { name: /Расчёт готов/i })).toBeInTheDocument());
    expect(screen.queryByTestId("ch-back")).toBeNull();

    cleanup();
    routerReplaceMock.mockClear();
    routerReplaceMock.mockImplementation(applyReplaceHref);
    mockSearch = `quote=${QUOTE_ID}&from=orders`;
    const { rerender: rerenderPlain } = render(<DoorCalculatorLkWizard />);
    await waitFor(() => expect(screen.getByTestId("ch-back")).toBeInTheDocument());
    await user.click(screen.getAllByTestId("door-new-quote")[0]!);
    expect(routerReplaceMock).toHaveBeenCalledWith("/doors-calculator");
    mockSearch = "";
    rerenderPlain(<DoorCalculatorLkWizard />);
    await waitFor(() => expect(screen.getByRole("heading", { name: /Сколько проёмов/i })).toBeInTheDocument());
    expect(screen.queryByTestId("ch-back")).toBeNull();
  });
});