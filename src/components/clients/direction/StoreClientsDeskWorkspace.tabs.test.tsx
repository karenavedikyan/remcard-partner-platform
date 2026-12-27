// @vitest-environment jsdom
import { useEffect } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { StoreClientsDeskWorkspace } from "@/components/clients/direction/StoreClientsDeskWorkspace";
import { ClientsPageChromeProvider } from "@/components/clients/new-partner-empty/clientsPageChrome";
import { useReportClientsDirectionProbe } from "@/components/clients/new-partner-empty/clientsPageChrome";

let mockSearch = "?desk=requests";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
  useSearchParams: () => ({
    get(name: string) {
      return new URLSearchParams(mockSearch).get(name);
    },
    toString: () => mockSearch.replace(/^\?/, ""),
  }),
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
  fetchOrganizationMaterialRequestsNewCount: vi.fn().mockResolvedValue({ newCount: 1 }),
}));

vi.mock("@/lib/site-client-leads/api", () => ({
  fetchSiteClientLeads: vi.fn().mockResolvedValue({ assignments: [], total: 0 }),
}));

vi.mock("@/lib/organization-door-quotes/api", () => ({
  probeOrganizationDoorQuotes: vi.fn().mockResolvedValue("missing"),
}));

vi.mock("@/components/clients/receiving/ReceivingAppealsWorkspace", () => ({
  ReceivingAppealsWorkspace: () => <div data-testid="mock-appeals-panel" />,
}));

vi.mock("@/components/clients/observer/ObserverPartnersWorkspace", () => ({
  ObserverPartnersWorkspace: () => <div data-testid="mock-partners-panel" />,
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

describe("StoreClientsDeskWorkspace tabs", () => {
  it("keeps desk tabs on requests when appeals and requests are empty (store)", async () => {
    mockSearch = "?desk=requests";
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
    mockSearch = "?desk=requests";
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
    mockSearch = "?desk=requests";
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
});