// @vitest-environment jsdom
import { useEffect } from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { StoreClientsDeskWorkspace } from "@/components/clients/direction/StoreClientsDeskWorkspace";
import { ClientsPageChromeProvider, useReportClientsDirectionProbe } from "@/components/clients/new-partner-empty/clientsPageChrome";
import { PROF_DEMO_APPEAL_2408 } from "@/lib/clients-parity/prof-appeals-demo-fixtures";
import { remcardFetch } from "@/lib/api-client";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
  useSearchParams: () => ({
    get: () => null,
    toString: () => "",
  }),
}));

vi.mock("@/lib/api-client", () => ({ remcardFetch: vi.fn(), RemcardApiError: class extends Error {} }));

vi.mock("@/lib/clients-parity/fetch-observer-appeals", () => ({
  fetchObserverReferredAppeals: vi.fn().mockResolvedValue({ ok: true, appeals: [{ id: "p1" }] }),
}));

vi.mock("@/lib/organization-material-requests/api", () => ({
  fetchOrganizationMaterialRequestsNewCount: vi.fn().mockResolvedValue({ newCount: 0 }),
}));

vi.mock("@/lib/site-client-leads/api", () => ({
  fetchSiteClientLeads: vi.fn().mockResolvedValue({ assignments: [], total: 0 }),
}));

vi.mock("@/lib/organization-door-quotes/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/organization-door-quotes/api")>()),
  probeOrganizationDoorQuotes: vi.fn().mockResolvedValue("missing"),
}));

vi.mock("@/lib/clients-parity/receiving-appeals-api", async (importOriginal) => {
  const orig = await importOriginal<typeof import("@/lib/clients-parity/receiving-appeals-api")>();
  const { profDemoListResponse } = await import("@/lib/clients-parity/prof-appeals-demo-fixtures");
  const listData = profDemoListResponse();
  const row = listData.profAppeals[0]!;
  const appealWire = {
    id: row.id,
    appealTitle: row.appealTitle,
    clientDisplayName: row.clientDisplayName,
    requestText: row.requestText,
    stageKey: row.stageId,
    stageLabel: row.stageLabel,
    certificatePromoCode: null,
    erpDocumentNumber: null,
    externalRefs: [],
    manualSourceKey: "phone",
    manualSourceLabel: "Звонок",
    responsible: { userId: "u1", displayLabel: "Мария" },
    receivingBranchId: "branch-north",
    originKind: "MANUAL",
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    remCard: { inCabinet: false },
    capabilities: { canManageLeads: true, canScan: true },
    p149Capabilities: row.profCapabilities,
    clientCity: "",
    clientContact: "",
    budgetHint: "",
    privateNotes: "",
  };
  const detailWire = {
    revision: 2,
    appeal: appealWire,
    history: [],
    workingStages: [],
    refusalReasons: [],
    capabilities: { canManageLeads: true, canScan: true },
    responsibleOptions: [],
    commercialProposal: { prepareAllowed: true, sendEnabled: false, sendDisabledReason: null },
  };
  return {
    ...orig,
    fetchReceivingAppealsWorkspace: vi.fn(async (filters) => ({
      ok: true as const,
      data: {
        ...listData,
        appeals:
          filters?.bucket === "archive" || filters?.bucket === "trash" ? [] : listData.appeals,
        profAppeals:
          filters?.bucket === "archive" || filters?.bucket === "trash" ? [] : listData.profAppeals,
        nextCursor: null,
      },
    })),
    fetchReceivingAppealDetailWire: vi.fn().mockResolvedValue({ ok: true, wire: detailWire }),
    receivingListHasMore: () => false,
  };
});

function Probes() {
  const setIncoming = useReportClientsDirectionProbe("incoming");
  const setAtPartners = useReportClientsDirectionProbe("at-partners");
  useEffect(() => {
    setIncoming("not_empty");
    setAtPartners("not_empty");
  }, [setIncoming, setAtPartners]);
  return null;
}

beforeEach(() => {
  vi.mocked(remcardFetch).mockImplementation(async (path) => {
    if (path === "/api/pro/profile") {
      return {
        user: { displayName: "Партнёр" },
        organization: { name: "Компания", partnerType: "COMPANY", logoUrl: null },
        workingProfile: null,
        catalogPublication: null,
      } as never;
    }
    throw new Error(`unexpected ${path}`);
  });
});

describe("StoreClientsDeskWorkspace appeal card chrome", () => {
  it("открыть обращение, закрыть — вкладки видны", async () => {
    const user = userEvent.setup();
    render(
      <ClientsPageChromeProvider accessMode="business">
        <Probes />
        <StoreClientsDeskWorkspace accessMode="business" atPartnersMode="always" />
      </ClientsPageChromeProvider>,
    );

    const workspace = await screen.findByTestId("clients-direction-workspace");
    expect(workspace).toHaveAttribute("data-ld-desk-tabs", "visible");

    const row = within(await screen.findByTestId(`ca-prof-row-${PROF_DEMO_APPEAL_2408.id}`));
    await user.click(row.getByRole("button", { name: "Открыть" }));

    await waitFor(() => {
      expect(screen.getByTestId("ca-prof-side-panel")).toBeInTheDocument();
    });
    await waitFor(() => {
      expect(workspace).toHaveAttribute("data-ld-desk-tabs", "hidden");
    });

    await user.click(screen.getByTestId("ca-prof-side-close"));

    await waitFor(() => {
      expect(workspace).toHaveAttribute("data-ld-desk-tabs", "visible");
    });
    expect(screen.queryByTestId("ca-prof-side-panel")).not.toBeInTheDocument();
  });
});