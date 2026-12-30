/**
 * @vitest-environment jsdom
 * kc2: счётчики вкладок раздела калькулятора.
 */
import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DoorCalculatorLkWizard } from "./DoorCalculatorLkWizard";
import { CabinetPresentationProvider } from "@/components/layout/CabinetPresentationContext";
import { cabinetPresentationFixture } from "@/lib/cabinet-presentation/test-fixtures";
import {
  rememberDoorQuotesMineList,
  rememberDoorQuotesProbe,
  resetDoorQuotesLkPageMemoryForTests,
} from "@/lib/organization-door-quotes/lk-page-memory";
import type { AuthUser } from "@/lib/types";
import type { ProContextSnapshot } from "@/lib/profile-cabinet-access";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";
import type { OrganizationDoorPurchaseListItem } from "@/lib/organization-door-purchases/types";
import type { OrganizationCalcCrewTaskListItem } from "@/lib/organization-calc-crew-tasks/types";

const probeMock = vi.fn();
const mineMock = vi.fn();
const quotesMock = vi.fn();
const purchasesMock = vi.fn();
const crewMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useSearchParams: () => new URLSearchParams("tab=buys"),
  usePathname: () => "/doors-calculator",
}));

vi.mock("@/lib/organization-door-quotes/api", () => ({
  probeOrganizationDoorQuotes: () => probeMock(),
  fetchOrganizationDoorQuotesMine: () => mineMock(),
  fetchOrganizationDoorQuotes: () => quotesMock(),
  fetchOrganizationDoorQuote: vi.fn(),
  postOrganizationDoorQuote: vi.fn(),
  postOrganizationDoorQuoteStatus: vi.fn(),
}));

vi.mock("@/lib/organization-door-purchases/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/organization-door-purchases/api")>();
  return {
    ...actual,
    fetchOrganizationDoorPurchases: () => purchasesMock(),
  };
});

vi.mock("@/lib/organization-calc-crew-tasks/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/organization-calc-crew-tasks/api")>();
  return {
    ...actual,
    fetchOrganizationCalcCrewTasks: () => crewMock(),
  };
});

vi.mock("@/components/clients/door-quotes/ClientsDoorQuotesWorkspace", () => ({
  ClientsDoorQuotesWorkspace: () => <div data-testid="mock-quotes-panel" />,
}));

vi.mock("@/components/clients/door-quotes/ClientsDoorOrdersWorkspace", () => ({
  ClientsDoorOrdersWorkspace: () => <div data-testid="mock-orders-panel" />,
}));

vi.mock("@/components/clients/door-quotes/ClientsDoorPurchasesWorkspace", () => ({
  ClientsDoorPurchasesWorkspace: () => <div data-testid="mock-buys-panel" />,
}));

vi.mock("@/components/clients/door-quotes/ClientsDoorCrewTasksWorkspace", () => ({
  ClientsDoorCrewTasksWorkspace: () => <div data-testid="mock-tasks-panel" />,
}));

vi.mock("@/components/doorCalculator/DoorCalculatorSummaryPanel", () => ({
  DoorCalculatorSummaryPanel: () => null,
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

function quoteRow(
  id: string,
  status: OrganizationDoorQuoteListItem["status"],
): OrganizationDoorQuoteListItem {
  return {
    id,
    client: "",
    phone: "",
    title: "T",
    meta: "",
    total: 1,
    noCalc: false,
    status,
    orderNo: status === "order" ? 10 : null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    archivedAt: null,
    deletedAt: null,
    purgeAt: null,
    daysLeft: null,
    author: null,
    responsible: null,
    docs: { kp: false, buy: false, task: false },
  };
}

function purchaseRow(
  id: string,
  status: OrganizationDoorPurchaseListItem["status"],
): OrganizationDoorPurchaseListItem {
  return {
    id,
    quoteId: null,
    quoteIds: [],
    orderNo: null,
    client: "",
    seller: "S",
    status,
    title: "T",
    lines: [],
    total: 0,
    date: "2026-01-01",
    token: null,
    answer: null,
    invoice: null,
    archivedAt: null,
    deletedAt: null,
    purgeAt: null,
    daysLeft: null,
  };
}

function taskRow(id: string, status: OrganizationCalcCrewTaskListItem["status"]) {
  return {
    id,
    quoteId: null,
    orderNo: null,
    executor: "",
    title: "T",
    client: "",
    place: "",
    context: "",
    works: [],
    total: 0,
    status,
    archivedAt: null,
    deletedAt: null,
    purgeAt: null,
    daysLeft: null,
    token: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

beforeEach(() => {
  resetDoorQuotesLkPageMemoryForTests();
  probeMock.mockReset();
  mineMock.mockReset();
  quotesMock.mockReset();
  purchasesMock.mockReset();
  crewMock.mockReset();
  probeMock.mockResolvedValue("allowed");
  mineMock.mockResolvedValue({ items: [], canManageOrders: true });
  quotesMock.mockResolvedValue({
    items: [quoteRow("q1", "quote"), quoteRow("q2", "client"), quoteRow("o1", "order")],
    canManageOrders: true,
    canDelete: true,
  });
  purchasesMock.mockResolvedValue({
    items: [purchaseRow("b1", "sent"), purchaseRow("b2", "received")],
    canDelete: true,
  });
  crewMock.mockResolvedValue({
    items: [taskRow("t1", "work"), taskRow("t2", "done")],
    canDelete: true,
  });
});

describe("DoorCalculatorLkWizard hub tab counts (kc2)", () => {
  it("shows non-zero badges on quotes, orders, buys, tasks; active tab badge is red", async () => {
    rememberDoorQuotesProbe("allowed");
    rememberDoorQuotesMineList({ items: [], canManageOrders: true });
    const presentation = cabinetPresentationFixture(ownerUser, ownerPro);
    render(
      <CabinetPresentationProvider value={presentation}>
        <DoorCalculatorLkWizard />
      </CabinetPresentationProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("ch-tab-quotes").querySelector(".cd-n")).toHaveTextContent("2");
    });
    expect(screen.getByTestId("ch-tab-orders").querySelector(".cd-n")).toHaveTextContent("1");
    expect(screen.getByTestId("ch-tab-buys").querySelector(".cd-n")).toHaveTextContent("1");
    expect(screen.getByTestId("ch-tab-tasks").querySelector(".cd-n")).toHaveTextContent("1");
    expect(screen.getByTestId("ch-tab-calc").querySelector(".cd-n")).toBeNull();

    const activeBuy = screen.getByTestId("ch-tab-buys");
    expect(activeBuy.classList.contains("is-on")).toBe(true);
    expect(activeBuy.querySelector(".cd-n")).not.toBeNull();
    expect(screen.getByTestId("ch-tab-quotes").classList.contains("is-on")).toBe(false);
  });

  it("uses cabinet section title in crumbs and tablist aria-label", async () => {
    rememberDoorQuotesProbe("allowed");
    rememberDoorQuotesMineList({ items: [], canManageOrders: true });
    const presentation = cabinetPresentationFixture(ownerUser, ownerPro);
    render(
      <CabinetPresentationProvider value={presentation}>
        <DoorCalculatorLkWizard />
      </CabinetPresentationProvider>,
    );
    await waitFor(() => expect(screen.getByRole("tablist")).toBeInTheDocument());
    expect(screen.getByRole("tablist")).toHaveAttribute("aria-label", "Калькулятор дверей");
    expect(screen.getByText("Калькулятор дверей", { selector: "nav.crumbs span" })).toBeTruthy();
  });
});