// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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
import { storeOrgEmployeeContext } from "@/lib/cabinet-presentation/test-fixtures";
import type { DoorCalcSummaryResponse } from "@/lib/organization-door-calc-summary/types";
import {
  formatDoorCalcSummaryShare,
  formatDoorCalcSummaryShareOptional,
} from "@/lib/organization-door-calc-summary/format";

const probeMock = vi.fn();
const mineMock = vi.fn();
const summaryMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useSearchParams: () => new URLSearchParams(""),
  usePathname: () => "/doors-calculator",
}));

vi.mock("@/lib/organization-door-quotes/api", () => ({
  probeOrganizationDoorQuotes: () => probeMock(),
  fetchOrganizationDoorQuotesMine: () => mineMock(),
  fetchOrganizationDoorQuotes: vi.fn().mockResolvedValue({ items: [], canManageOrders: true }),
  fetchOrganizationDoorQuote: vi.fn(),
  postOrganizationDoorQuote: vi.fn(),
  postOrganizationDoorQuoteStatus: vi.fn(),
}));

vi.mock("@/lib/organization-door-calc-summary/api", () => ({
  fetchOrganizationDoorCalcSummary: (...args: unknown[]) => summaryMock(...args),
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

vi.mock("@/lib/organization-calc-crew-tasks/api", () => ({
  fetchOrganizationCalcCrewTasks: vi.fn().mockResolvedValue({ items: [] }),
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

const summaryFixture: DoorCalcSummaryResponse = {
  period: "all",
  appeals: {
    total: 12,
    new: 3,
    appealsWithCalculation: 6,
    appealsWithCalculationShare: 0.5,
  },
  calculations: {
    count: 8,
    sum: 240_000,
    clientThinking: 2,
    lost: 1,
    quoteToOrderShare: 0.5,
  },
  orders: {
    count: 4,
    sum: 120_000,
    inWork: 2,
    completed: 2,
    withoutCalc: 0,
  },
  documents: {
    proposalsToClients: 5,
    proposalsFromCalcShare: 0.375,
    sellerRequests: { count: 2, sum: 30_000, waiting: 1 },
    crewTasks: { count: 1, sum: 15_000, unassigned: 0, inWork: 1 },
  },
  bySources: [],
  employees: [
    {
      userId: "u1",
      name: "Иван",
      calculations: 3,
      orders: 2,
      ordersSum: 80_000,
      ordersShare: 0.67,
    },
  ],
};

beforeEach(() => {
  resetDoorQuotesLkPageMemoryForTests();
  probeMock.mockResolvedValue("allowed");
  mineMock.mockResolvedValue({ items: [], canManageOrders: true });
  summaryMock.mockResolvedValue(summaryFixture);
});

describe("door calculator summary (СВ-2)", () => {
  it("formats server fraction shares and hides dash placeholders on screen", async () => {
    expect(formatDoorCalcSummaryShare(0.5)).toBe("50 %");
    expect(formatDoorCalcSummaryShare(0.67)).toBe("67 %");
    expect(formatDoorCalcSummaryShareOptional(null)).toBeNull();
    const employeePro: ProContextSnapshot = {
      ...storeOrgEmployeeContext,
      organization: {
        ...storeOrgEmployeeContext.organization!,
        storeCategories: ["doors"],
      },
    };
    rememberDoorQuotesProbe("allowed");
    rememberDoorQuotesMineList({ items: [], canManageOrders: true });
    render(
      <CabinetPresentationProvider value={cabinetPresentationFixture(ownerUser, employeePro)}>
        <DoorCalculatorLkWizard />
      </CabinetPresentationProvider>,
    );
    await waitFor(() => expect(screen.getByTestId("ch-tab-quotes")).toBeInTheDocument());
    expect(screen.queryByTestId("ch-tab-stats")).toBeNull();

    cleanup();

    rememberDoorQuotesProbe("allowed");
    rememberDoorQuotesMineList({ items: [], canManageOrders: true });
    const ownerPresentation = cabinetPresentationFixture(ownerUser, ownerPro);
    render(
      <CabinetPresentationProvider value={ownerPresentation}>
        <DoorCalculatorLkWizard />
      </CabinetPresentationProvider>,
    );
    await waitFor(() => expect(screen.getByTestId("ch-tab-stats")).toBeInTheDocument());

    await userEvent.click(screen.getByTestId("ch-tab-stats"));

    await waitFor(() => expect(screen.getByTestId("cd-st-appeals")).toBeInTheDocument());
    expect(screen.getByTestId("cd-st-appeals").querySelector("strong")?.textContent).toBe("12");
    expect(screen.getByTestId("cd-st-quotes").querySelector("strong")?.textContent).toBe("8");
    expect(screen.getByTestId("cd-st-orders").querySelector("strong")?.textContent).toBe("4");
    const embed = screen.getByTestId("calc-stats-embed");
    expect(embed).toHaveTextContent("50 %");
    expect(embed).toHaveTextContent("67 %");
    expect(embed).toHaveTextContent("из просчётов: 38 %");
    expect(embed).toHaveTextContent("обращений дошло до просчёта");
    expect(screen.getByText("Иван")).toBeInTheDocument();
  });
});