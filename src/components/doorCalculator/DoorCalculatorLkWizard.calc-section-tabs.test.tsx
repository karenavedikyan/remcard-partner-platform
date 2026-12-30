// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DoorCalculatorLkWizard } from "./DoorCalculatorLkWizard";
import { StoreClientsDeskWorkspace } from "@/components/clients/direction/StoreClientsDeskWorkspace";
import { ClientsPageChromeProvider } from "@/components/clients/new-partner-empty/clientsPageChrome";
import { CabinetPresentationProvider } from "@/components/layout/CabinetPresentationContext";
import { cabinetPresentationFixture } from "@/lib/cabinet-presentation/test-fixtures";
import { rememberDoorQuotesMineList, rememberDoorQuotesProbe, resetDoorQuotesLkPageMemoryForTests } from "@/lib/organization-door-quotes/lk-page-memory";
import type { AuthUser } from "@/lib/types";
import type { ProContextSnapshot } from "@/lib/profile-cabinet-access";
import { storeOrgEmployeeContext } from "@/lib/cabinet-presentation/test-fixtures";

const probeMock = vi.fn();
const mineMock = vi.fn();
const replaceMock = vi.fn();

let mockSearch = "";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: replaceMock, back: vi.fn() }),
  useSearchParams: () => new URLSearchParams(mockSearch),
  usePathname: () => (mockSearch.startsWith("tab=") || mockSearch.includes("tab=") ? "/clients" : "/doors-calculator"),
}));

vi.mock("@/lib/organization-door-quotes/api", () => ({
  probeOrganizationDoorQuotes: () => probeMock(),
  fetchOrganizationDoorQuotesMine: () => mineMock(),
  fetchOrganizationDoorQuotes: vi.fn().mockResolvedValue({ items: [], canManageOrders: true }),
  fetchOrganizationDoorQuote: vi.fn(),
  postOrganizationDoorQuote: vi.fn(),
  postOrganizationDoorQuoteStatus: vi.fn(),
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

vi.mock("@/lib/clients-parity/receiving-appeals-api", () => ({
  fetchReceivingAppealsWorkspace: vi.fn().mockResolvedValue({
    ok: true,
    data: { appeals: [], nextCursor: null },
  }),
  isReceivingAppealActive: () => true,
  RECEIVING_SYSTEM_STAGE: { NEW: "sys_new" },
  receivingListHasMore: () => false,
}));

vi.mock("@/lib/clients-parity/fetch-observer-appeals", () => ({
  fetchObserverReferredAppeals: vi.fn().mockResolvedValue({ ok: true, appeals: [] }),
}));

vi.mock("@/lib/organization-material-requests/api", () => ({
  fetchOrganizationMaterialRequestsNewCount: vi.fn().mockResolvedValue({ newCount: 0 }),
}));

vi.mock("@/lib/site-client-leads/api", () => ({
  fetchSiteClientLeads: vi.fn().mockResolvedValue({ assignments: [], total: 0 }),
}));

vi.mock("@/components/clients/receiving/ReceivingAppealsWorkspace", () => ({
  ReceivingAppealsWorkspace: () => <div data-testid="mock-appeals-panel" />,
}));

vi.mock("@/components/clients/observer/ObserverPartnersWorkspace", () => ({
  ObserverPartnersWorkspace: () => <div data-testid="mock-partners-panel" />,
}));

vi.mock("@/components/clients/requests/ClientsRequestsWorkspace", () => ({
  ClientsRequestsWorkspace: () => <div data-testid="mock-requests-panel" />,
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

const employeePro = storeOrgEmployeeContext;

beforeEach(() => {
  mockSearch = "";
  replaceMock.mockReset();
  resetDoorQuotesLkPageMemoryForTests();
  probeMock.mockResolvedValue("allowed");
  mineMock.mockResolvedValue({ items: [], canManageOrders: true });
});

describe("calc section tabs (К-1)", () => {
  it("owner: six hub tabs on /doors-calculator, clients desk has no moved tabs", async () => {
    rememberDoorQuotesProbe("allowed");
    rememberDoorQuotesMineList({ items: [], canManageOrders: true });
    const ownerPresentation = cabinetPresentationFixture(ownerUser, ownerPro);
    render(
      <CabinetPresentationProvider value={ownerPresentation}>
        <DoorCalculatorLkWizard />
      </CabinetPresentationProvider>,
    );
    await waitFor(() => expect(screen.getByTestId("ch-tab-calc")).toBeInTheDocument());
    expect(screen.getByTestId("ch-tab-quotes")).toBeInTheDocument();
    expect(screen.getByTestId("ch-tab-orders")).toBeInTheDocument();
    expect(screen.getByTestId("ch-tab-buys")).toBeInTheDocument();
    expect(screen.getByTestId("ch-tab-tasks")).toBeInTheDocument();
    expect(screen.getByTestId("ch-tab-stats")).toBeInTheDocument();
    expect(screen.queryByTestId("ch-tab-journal")).toBeNull();

    cleanup();
    const presentation = cabinetPresentationFixture(ownerUser, ownerPro);
    render(
      <CabinetPresentationProvider value={presentation}>
        <ClientsPageChromeProvider accessMode="business">
          <StoreClientsDeskWorkspace accessMode="business" />
        </ClientsPageChromeProvider>
      </CabinetPresentationProvider>,
    );
    await waitFor(() => expect(screen.getByTestId("ld-tab-appeals")).toBeInTheDocument());
    expect(screen.queryByTestId("ld-tab-quotes")).toBeNull();
    expect(screen.queryByTestId("ld-tab-orders")).toBeNull();
    expect(screen.queryByTestId("ld-tab-buys")).toBeNull();
  });

  it("employee with orders: quotes and orders tabs, no buys", async () => {
    const employeeProWithDoors: ProContextSnapshot = {
      ...employeePro,
      organization: {
        ...employeePro.organization!,
        storeCategories: ["doors"],
      },
    };
    const presentation = cabinetPresentationFixture(ownerUser, employeeProWithDoors);
    rememberDoorQuotesProbe("allowed");
    rememberDoorQuotesMineList({ items: [], canManageOrders: true });
    render(
      <CabinetPresentationProvider value={presentation}>
        <DoorCalculatorLkWizard />
      </CabinetPresentationProvider>,
    );
    await waitFor(() => expect(screen.getByTestId("ch-tab-quotes")).toBeInTheDocument());
    expect(screen.getByTestId("ch-tab-orders")).toBeInTheDocument();
    expect(screen.queryByTestId("ch-tab-buys")).toBeNull();
    expect(screen.queryByTestId("ch-tab-tasks")).toBeNull();
  });

  it("/clients?tab=orders redirects to calculator orders tab when doors section is open", async () => {
    mockSearch = "tab=orders";
    const { ClientsLegacyDoorDeskRedirect } = await import(
      "@/components/clients/ClientsLegacyDoorDeskRedirect"
    );
    const ownerPresentation = cabinetPresentationFixture(ownerUser, ownerPro);
    render(
      <CabinetPresentationProvider value={ownerPresentation}>
        <ClientsLegacyDoorDeskRedirect />
      </CabinetPresentationProvider>,
    );
    await waitFor(() =>
      expect(replaceMock).toHaveBeenCalledWith("/doors-calculator?tab=orders"),
    );
  });
});