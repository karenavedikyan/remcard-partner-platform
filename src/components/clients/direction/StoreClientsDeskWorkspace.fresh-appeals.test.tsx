// @vitest-environment jsdom
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { remcardFetch } from "@/lib/api-client";
import { buildLeadHomeSections } from "@/lib/business-home/lead-home-model";
import { STORE_DESKTOP_NAV } from "@/lib/business-nav/sections";
import { StoreClientsDeskWorkspace } from "@/components/clients/direction/StoreClientsDeskWorkspace";
import { ClientsPageChromeProvider } from "@/components/clients/new-partner-empty/clientsPageChrome";
import { useReportClientsDirectionProbe } from "@/components/clients/new-partner-empty/clientsPageChrome";
import { useEffect } from "react";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
  usePathname: () => "/clients",
  useSearchParams: () => ({
    get: () => null,
    toString: () => "",
  }),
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

vi.mock("@/lib/organization-door-quotes/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/organization-door-quotes/api")>()),
  probeOrganizationDoorQuotes: vi.fn().mockResolvedValue("allowed"),
}));

vi.mock("@/lib/api-client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api-client")>()),
  remcardFetch: vi.fn(),
}));

const api = vi.mocked(remcardFetch);
const AT = "2026-12-20T10:00:00.000Z";
const APPEAL_ID = "appeal-fresh-1";

function Probes() {
  const setIncoming = useReportClientsDirectionProbe("incoming");
  const setAtPartners = useReportClientsDirectionProbe("at-partners");
  useEffect(() => {
    setIncoming("not_empty");
    setAtPartners("proven_empty");
  }, [setIncoming, setAtPartners]);
  return null;
}

const P149_CAPS = {
  canSelectForBulkWrite: true,
  canPrepareCommercialProposal: true,
  canSendCommercialProposal: false,
};

function listAppealWire(fresh: boolean, id = APPEAL_ID, title = "Свежий клиент") {
  return {
    id,
    appealTitle: title,
    clientDisplayName: title,
    requestText: "Двери",
    stageKey: "sys_new",
    stageLabel: "Новое обращение",
    certificatePromoCode: null,
    erpDocumentNumber: null,
    externalRefs: [],
    manualSourceKey: "phone",
    manualSourceLabel: "Звонок",
    responsible: null,
    receivingBranchId: null,
    originKind: "MANUAL",
    createdAt: AT,
    updatedAt: AT,
    fresh,
    remCard: { inCabinet: false },
    capabilities: { canManageLeads: true, canScan: true },
    p149Capabilities: { ...P149_CAPS },
  };
}

function installFreshAppealsApi() {
  let fresh = true;
  let freshCount = 1;
  let revision = 1;
  let responsible: { userId: string; displayLabel: string } | null = null;

  api.mockImplementation(async (path, request) => {
    const base = path.split("?")[0];
    if (base.endsWith("/working-stages")) {
      return {
        workingStages: [],
        refusalReasons: [],
        archivedStages: [],
        manualChannels: [{ key: "phone", label: "Звонок" }],
      } as never;
    }
    if (base === "/api/pro/client-appeals" && (!request?.method || request.method === "GET")) {
      return {
        appeals: [listAppealWire(fresh)],
        filterCounts: { remCardMatchCount: 0 },
        freshCount,
        readOnly: false,
        access: {
          listAllowed: true,
          mutationsAllowed: true,
          canManageLeads: true,
          canScan: true,
          actorKind: "owner",
        },
        nextCursor: null,
      } as never;
    }
    const detailMatch = /^\/api\/pro\/client-appeals\/([^/]+)$/.exec(base);
    if (detailMatch && request?.method === "PATCH") {
      fresh = false;
      freshCount = 0;
      revision = 2;
      responsible = { userId: "u-maria", displayLabel: "Мария" };
      return { revision: 2 } as never;
    }
    if (detailMatch && (!request?.method || request.method === "GET")) {
      const appeal = {
        ...listAppealWire(fresh),
        responsible,
      };
      return {
        revision,
        appeal: {
          ...appeal,
          clientCity: "Москва",
          clientContact: "+7",
          budgetHint: null,
          privateNotes: "",
        },
        history: [],
        workingStages: [],
        refusalReasons: [],
        capabilities: { canManageLeads: true, canScan: true },
        responsibleOptions: [{ userId: "u-maria", displayLabel: "Мария" }],
        commercialProposal: {
          prepareAllowed: true,
          previewAllowed: true,
          sendEnabled: false,
          sendDisabledReason: null,
          investigatedDestinations: [],
        },
      } as never;
    }
    throw new Error(`unexpected ${path} ${request?.method ?? "GET"}`);
  });
}

function installPagedFreshAppealsApi() {
  const pageAppeals = Array.from({ length: 20 }, (_, i) =>
    listAppealWire(i < 3, `appeal-paged-${i}`, `Клиент ${i + 1}`),
  );
  api.mockImplementation(async (path, request) => {
    const base = path.split("?")[0];
    if (base.endsWith("/working-stages")) {
      return {
        workingStages: [],
        refusalReasons: [],
        archivedStages: [],
        manualChannels: [{ key: "phone", label: "Звонок" }],
      } as never;
    }
    if (base === "/api/pro/client-appeals" && (!request?.method || request.method === "GET")) {
      return {
        appeals: pageAppeals,
        filterCounts: { remCardMatchCount: 0 },
        freshCount: 3,
        readOnly: false,
        access: {
          listAllowed: true,
          mutationsAllowed: true,
          canManageLeads: true,
          canScan: true,
          actorKind: "owner",
        },
        nextCursor: "page-2-of-30",
      } as never;
    }
    throw new Error(`unexpected ${path} ${request?.method ?? "GET"}`);
  });
}

beforeEach(() => {
  api.mockReset();
  if (!HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function showModal() {
      this.open = true;
    };
  }
  if (!HTMLDialogElement.prototype.close) {
    HTMLDialogElement.prototype.close = function close() {
      this.open = false;
    };
  }
});

describe("StoreClientsDeskWorkspace fresh appeals", () => {
  it("shows «Новое», tab count from freshCount, clears both after responsible save", async () => {
    installFreshAppealsApi();
    render(
      <ClientsPageChromeProvider accessMode="business">
        <Probes />
        <StoreClientsDeskWorkspace accessMode="business" atPartnersMode="probe" />
      </ClientsPageChromeProvider>,
    );

    const appealsTab = await screen.findByTestId("ld-tab-appeals");
    await waitFor(() => expect(within(appealsTab).getByText("1")).toBeInTheDocument());

    const row = await screen.findByTestId(`ca-prof-row-${APPEAL_ID}`);
    expect(within(row).getByTestId("ca-prof-fresh-pill")).toHaveTextContent("Новое");

    const user = userEvent.setup();
    await user.click(within(row).getByRole("button", { name: "Свежий клиент" }));
    await screen.findByTestId("ca-prof-field-responsible-select");

    await user.selectOptions(screen.getByTestId("ca-prof-field-responsible-select"), "u-maria");
    await user.click(screen.getByTestId("ca-prof-save-profile"));

    await waitFor(() => {
      expect(screen.queryByTestId("ca-prof-fresh-pill")).not.toBeInTheDocument();
    });
    await waitFor(() => {
      expect(within(appealsTab).queryByText("1")).not.toBeInTheDocument();
    });
  });

  it("shows server freshCount on desk tab and home tile when 30 appeals span pages", async () => {
    installPagedFreshAppealsApi();
    render(
      <ClientsPageChromeProvider accessMode="business">
        <Probes />
        <StoreClientsDeskWorkspace accessMode="business" atPartnersMode="probe" />
      </ClientsPageChromeProvider>,
    );

    const appealsTab = await screen.findByTestId("ld-tab-appeals");
    await waitFor(() => expect(within(appealsTab).getByText("3")).toBeInTheDocument());

    const { tiles } = buildLeadHomeSections({
      partnerType: "STORE",
      visibleNav: STORE_DESKTOP_NAV,
      metricsPrimary: { state: "empty" },
      tileMetrics: {
        activeProjects: null,
        catalogPositions: null,
        appeals: null,
        appealsListComplete: false,
        appealsFreshCount: 3,
        materialRequestsNewCount: null,
        siteClientLeadsNewCount: null,
      },
    });
    expect(tiles.find((t) => t.key === "clients")?.value).toBe("3");
  });
});