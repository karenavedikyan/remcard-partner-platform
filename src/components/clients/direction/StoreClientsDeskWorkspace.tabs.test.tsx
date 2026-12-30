// @vitest-environment jsdom
import { useEffect } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { StoreClientsDeskWorkspace } from "@/components/clients/direction/StoreClientsDeskWorkspace";
import { OwnerClientsGate } from "@/components/clients/OwnerClientsGate";
import { ClientsPageChromeProvider } from "@/components/clients/new-partner-empty/clientsPageChrome";
import { useReportClientsDirectionProbe } from "@/components/clients/new-partner-empty/clientsPageChrome";
import { CabinetPresentationProvider } from "@/components/layout/CabinetPresentationContext";
import { cabinetPresentationFixture } from "@/lib/cabinet-presentation/test-fixtures";
import { remcardFetch } from "@/lib/api-client";
import { fetchAgentR03Status } from "@/lib/agent-r03/api";
import { fetchSpecialistR06Status } from "@/lib/specialist-r06/api";
import type { CabinetPresentationSnapshot } from "@/lib/cabinet-presentation/types";
import type { ProContextSnapshot } from "@/lib/profile-cabinet-access";
import type { AuthUser } from "@/lib/types";

const replace = vi.fn();

function readSearchParams() {
  return new URLSearchParams(window.location.search);
}

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  useSearchParams: () => ({
    get(name: string) {
      return readSearchParams().get(name);
    },
    toString: () => readSearchParams().toString(),
  }),
}));

vi.mock("@/lib/api-client", () => ({ remcardFetch: vi.fn(), RemcardApiError: class extends Error {} }));
vi.mock("@/lib/agent-r03/api", () => ({ fetchAgentR03Status: vi.fn() }));
vi.mock("@/lib/specialist-r06/api", () => ({ fetchSpecialistR06Status: vi.fn() }));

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
  fetchOrganizationMaterialRequestsNewCount: vi.fn().mockResolvedValue({ newCount: 1 }),
}));

vi.mock("@/lib/site-client-leads/api", () => ({
  fetchSiteClientLeads: vi.fn().mockResolvedValue({ assignments: [], total: 0 }),
}));

vi.mock("@/lib/organization-door-quotes/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/organization-door-quotes/api")>()),
  probeOrganizationDoorQuotes: vi.fn().mockResolvedValue("allowed"),
}));

let appealsMountCount = 0;

vi.mock("@/components/clients/receiving/ReceivingAppealsWorkspace", () => ({
  ReceivingAppealsWorkspace: () => {
    useEffect(() => {
      appealsMountCount += 1;
    }, []);
    return <div data-testid="mock-appeals-panel" />;
  },
}));

vi.mock("@/components/clients/observer/ObserverPartnersWorkspace", () => ({
  ObserverPartnersWorkspace: () => <div data-testid="mock-partners-panel" />,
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

let mockRequestsListEmpty = false;

vi.mock("@/components/clients/requests/ClientsRequestsWorkspace", () => ({
  ClientsRequestsWorkspace: ({
    onListEmptyChange,
  }: {
    onListEmptyChange?: (empty: boolean) => void;
  }) => {
    useEffect(() => {
      onListEmptyChange?.(mockRequestsListEmpty);
    }, [onListEmptyChange]);
    return (
      <div data-testid="mock-requests-panel">
        {mockRequestsListEmpty ? "Пока нет заявок…" : null}
      </div>
    );
  },
}));

function Probes() {
  const setIncoming = useReportClientsDirectionProbe("incoming");
  const setAtPartners = useReportClientsDirectionProbe("at-partners");
  useEffect(() => {
    setIncoming("proven_empty");
    setAtPartners("proven_empty");
  }, [setIncoming, setAtPartners]);
  return null;
}

const companyOwnerUser: AuthUser = {
  id: "owner-1",
  displayName: "Владелец",
  role: "PRO",
  partnerType: "COMPANY",
  partnerActivities: ["COMPANY"],
  city: null,
  specializations: [],
  storeCategories: [],
};

const companyOwnerProContext: ProContextSnapshot = {
  role: "ORG_OWNER",
  organization: { id: "org-co-1", name: "Компания", partnerType: "COMPANY" },
  branches: [],
  activeBranch: null,
};

function GateDeskShell({ presentation }: { presentation: CabinetPresentationSnapshot }) {
  return (
    <CabinetPresentationProvider value={presentation}>
      <OwnerClientsGate>
        <ClientsPageChromeProvider accessMode="business">
          <Probes />
          <StoreClientsDeskWorkspace accessMode="business" atPartnersMode="probe" />
        </ClientsPageChromeProvider>
      </OwnerClientsGate>
    </CabinetPresentationProvider>
  );
}

beforeEach(() => {
  replace.mockReset();
  appealsMountCount = 0;
  vi.mocked(fetchAgentR03Status).mockReset().mockResolvedValue({ featureEnabled: true, eligible: false } as never);
  vi.mocked(fetchSpecialistR06Status).mockReset().mockResolvedValue({ featureEnabled: true, eligible: false } as never);
  vi.mocked(remcardFetch).mockReset().mockResolvedValue({ user: companyOwnerUser });
});

describe("StoreClientsDeskWorkspace tabs", () => {
  it("keeps desk tabs on requests when appeals and requests are empty (store)", async () => {
    window.history.replaceState(null, "", "/clients?desk=requests");
    mockRequestsListEmpty = true;
    render(
      <ClientsPageChromeProvider accessMode="business">
        <Probes />
        <StoreClientsDeskWorkspace
          accessMode="business"
          atPartnersMode="probe"
          includeMaterialRequests
        />
      </ClientsPageChromeProvider>,
    );
    expect(await screen.findByTestId("ld-tab-requests")).toBeInTheDocument();
    expect(screen.getByTestId("ld-tab-appeals")).toBeInTheDocument();
    expect(screen.getByTestId("clients-direction-workspace")).toHaveAttribute(
      "data-ld-desk-tabs",
      "visible",
    );
    expect(screen.getByText("Пока нет заявок…")).toBeVisible();
  });

  it("keeps desk tabs on requests when appeals and requests are empty (company)", async () => {
    window.history.replaceState(null, "", "/clients?desk=requests");
    mockRequestsListEmpty = true;
    render(
      <ClientsPageChromeProvider accessMode="business">
        <Probes />
        <StoreClientsDeskWorkspace
          accessMode="business"
          atPartnersMode="probe"
          includeMaterialRequests={false}
        />
      </ClientsPageChromeProvider>,
    );
    expect(await screen.findByTestId("ld-tab-requests")).toBeInTheDocument();
    expect(screen.getByTestId("ld-tab-appeals")).toBeInTheDocument();
    expect(screen.getByTestId("clients-direction-workspace")).toHaveAttribute(
      "data-ld-desk-tabs",
      "visible",
    );
  });

  it("shows desk tabs and only the requests panel when appeals empty but requests exist", async () => {
    window.history.replaceState(null, "", "/clients?desk=requests");
    mockRequestsListEmpty = false;
    render(
      <ClientsPageChromeProvider accessMode="business">
        <Probes />
        <StoreClientsDeskWorkspace accessMode="business" atPartnersMode="probe" />
      </ClientsPageChromeProvider>,
    );
    expect(await screen.findByTestId("ld-tab-requests")).toBeInTheDocument();
    expect(screen.getByTestId("ld-tab-appeals")).toBeInTheDocument();
    const appealsPanel = screen.getByTestId("ld-panel-appeals");
    const requestsPanel = screen.getByTestId("ld-panel-requests");
    expect(appealsPanel).toHaveAttribute("hidden");
    expect(requestsPanel).not.toHaveAttribute("hidden");
    expect(screen.getByTestId("mock-requests-panel")).toBeVisible();
    expect(screen.getByTestId("mock-appeals-panel")).not.toBeVisible();
  });

  it("inside OwnerClientsGate: tab switches and presentation refresh keep appeals mounted without loading or router.replace", async () => {
    window.history.replaceState(null, "", "/clients");
    mockRequestsListEmpty = false;
    const presentationA = cabinetPresentationFixture(companyOwnerUser, companyOwnerProContext);
    const presentationB = cabinetPresentationFixture(companyOwnerUser, companyOwnerProContext);

    const { rerender } = render(<GateDeskShell presentation={presentationA} />);
    await screen.findByTestId("ld-tab-appeals");
    await waitFor(() => expect(screen.queryByText("Загрузка…")).not.toBeInTheDocument());

    const user = userEvent.setup();
    for (const tab of ["quotes", "orders", "buys", "requests", "appeals"] as const) {
      await user.click(screen.getByTestId(`ld-tab-${tab}`));
    }

    rerender(<GateDeskShell presentation={presentationB} />);
    await waitFor(() => expect(remcardFetch).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByText("Загрузка…")).not.toBeInTheDocument());

    expect(appealsMountCount).toBe(1);
    expect(replace).not.toHaveBeenCalled();
    expect(window.location.pathname).toBe("/clients");
    expect(window.location.search).toBe("");
    expect(screen.getByTestId("mock-appeals-panel")).toBeInTheDocument();
  });

  it("вход с ?desk=partners — панель партнёров видна", async () => {
    window.history.replaceState(null, "", "/clients?desk=partners");
    mockRequestsListEmpty = false;
    render(
      <ClientsPageChromeProvider accessMode="business">
        <Probes />
        <StoreClientsDeskWorkspace accessMode="business" atPartnersMode="always" />
      </ClientsPageChromeProvider>,
    );
    expect(await screen.findByTestId("ld-tab-partners")).toHaveAttribute("aria-selected", "true");
    const partnersPanel = await screen.findByTestId("ld-panel-partners");
    expect(partnersPanel).not.toHaveAttribute("hidden");
    expect(screen.getByTestId("mock-partners-panel")).toBeVisible();
  });

  it("updates the address with replaceState when switching desk tabs", async () => {
    window.history.replaceState(null, "", "/clients");
    mockRequestsListEmpty = false;
    render(
      <ClientsPageChromeProvider accessMode="business">
        <Probes />
        <StoreClientsDeskWorkspace accessMode="business" atPartnersMode="probe" />
      </ClientsPageChromeProvider>,
    );
    await screen.findByTestId("ld-tab-requests");
    fireEvent.click(screen.getByTestId("ld-tab-orders"));
    expect(window.location.pathname).toBe("/clients");
    expect(window.location.search).toBe("?tab=orders");
    expect(replace).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId("ld-tab-requests"));
    expect(window.location.search).toBe("?desk=requests");
  });
});