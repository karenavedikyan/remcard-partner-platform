// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ClientsDoorQuoteFlash } from "@/components/clients/ClientsDoorQuoteFlash";
import { StoreClientsDeskWorkspace } from "@/components/clients/direction/StoreClientsDeskWorkspace";
import { ClientsPageChromeProvider } from "@/components/clients/new-partner-empty/clientsPageChrome";
import { RemcardApiError } from "@/lib/api-client";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";
import { writeDoorQuoteClientsFlash } from "@/lib/organization-door-quotes/copy";

let mockSearch = "?tab=quotes";
const replace = vi.fn();
const push = vi.fn();

function makeSeedStore() {
  const items: OrganizationDoorQuoteListItem[] = [
    {
      id: "jq1",
      client: "Дмитрий Орлов",
      title: "Двери и проёмы",
      meta: "3 проёма",
      total: 88525,
      status: "quote",
      orderNo: null,
      createdAt: "2026-12-26T10:00:00.000Z",
      updatedAt: "2026-12-26T10:00:00.000Z",
    },
    {
      id: "jo1",
      client: "Сергей Ильин",
      title: "Двери и проёмы",
      meta: "5 проёмов",
      total: 142300,
      status: "done",
      orderNo: 46,
      createdAt: "2026-12-14T10:00:00.000Z",
      updatedAt: "2026-12-14T10:00:00.000Z",
    },
  ];
  let nextOrderNo = 47;
  const sentHistory = new Set<string>(["jo1"]);
  return {
    items,
    mutate(
      id: string,
      action: "order" | "lost" | "back" | "done" | "reopen",
    ): OrganizationDoorQuoteListItem {
      const item = items.find((x) => x.id === id);
      if (!item) throw new Error("404");
      const ts = "2026-12-27T12:00:00.000Z";
      if (action === "order") {
        if (item.orderNo == null) {
          item.status = "order";
          item.orderNo = nextOrderNo;
          nextOrderNo += 1;
        }
      } else if (action === "lost") item.status = "lost";
      else if (action === "back") item.status = sentHistory.has(id) ? "client" : "quote";
      else if (action === "done") item.status = "done";
      else if (action === "reopen") item.status = "order";
      item.updatedAt = ts;
      return { ...item };
    },
    list(canManageOrders: boolean) {
      return { items: [...items], canManageOrders };
    },
  };
}

let store = makeSeedStore();
let listFails = false;
let probeResult: "allowed" | "forbidden" | "missing" | "error" = "allowed";
let canManageOrders = true;

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push }),
  useSearchParams: () => ({
    get(name: string) {
      return new URLSearchParams(mockSearch.replace(/^\?/, "")).get(name);
    },
    toString: () => mockSearch.replace(/^\?/, ""),
  }),
}));

vi.mock("@/lib/clients-parity/receiving-appeals-api", () => ({
  fetchReceivingAppealsWorkspace: vi.fn().mockResolvedValue({
    ok: true,
    data: { appeals: [{ id: "a1", stageId: "sys_new" }], nextCursor: null },
  }),
  isReceivingAppealActive: () => true,
  RECEIVING_SYSTEM_STAGE: { NEW: "sys_new" },
  receivingListHasMore: () => false,
}));

vi.mock("@/lib/clients-parity/fetch-observer-appeals", () => ({
  fetchObserverReferredAppeals: vi.fn().mockResolvedValue({ ok: true, appeals: [{ id: "p1" }] }),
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

const probeOrganizationDoorQuotesMock = vi.fn(async () => probeResult);

vi.mock("@/lib/organization-door-quotes/api", () => ({
  probeOrganizationDoorQuotes: (...args: unknown[]) => probeOrganizationDoorQuotesMock(...args),
  fetchOrganizationDoorQuotes: vi.fn(async () => {
    if (listFails) throw new RemcardApiError(500, "fail");
    return store.list(canManageOrders);
  }),
  fetchOrganizationDoorQuotesMine: vi.fn(async () => ({
    items: [],
    canManageOrders: true,
  })),
  postOrganizationDoorQuoteStatus: vi.fn(async (id: string, action: string) => ({
    item: store.mutate(id, action as "order" | "lost" | "back" | "done" | "reopen"),
  })),
}));

function shell(withFlash = false) {
  return (
    <ClientsPageChromeProvider accessMode="business">
      {withFlash ? <ClientsDoorQuoteFlash /> : null}
      <StoreClientsDeskWorkspace accessMode="business" atPartnersMode="always" />
    </ClientsPageChromeProvider>
  );
}

describe("clients door quotes desk", () => {
  beforeEach(() => {
    store = makeSeedStore();
    listFails = false;
    probeResult = "allowed";
    canManageOrders = true;
    mockSearch = "?tab=quotes";
    replace.mockClear();
    push.mockClear();
    probeOrganizationDoorQuotesMock.mockClear();
    sessionStorage.clear();
  });

  it("lost/back then quote → order → done → reopen", async () => {
    const user = userEvent.setup();
    render(shell());

    expect(await screen.findByTestId("ld-tab-quotes")).toBeInTheDocument();
    await screen.findByTestId("ch-q-lost-jq1");
    await user.click(screen.getByTestId("ch-q-lost-jq1"));
    await waitFor(() =>
      expect(screen.getByTestId("ch-desk-say")).toHaveTextContent("Просчёт отмечен как отказ"),
    );

    await user.click(screen.getByTestId("ch-q-filter-lost"));
    await user.click(screen.getByTestId("ch-q-back-jq1"));
    await waitFor(() =>
      expect(screen.getByTestId("ch-desk-say")).toHaveTextContent("Просчёт возвращён в работу"),
    );

    await user.click(screen.getByTestId("ch-q-filter-open"));
    await user.click(screen.getByTestId("ch-q-order-jq1"));
    await waitFor(() =>
      expect(screen.getByTestId("ch-desk-say")).toHaveTextContent("Заказ № 47 создан: Дмитрий Орлов"),
    );

    await user.click(screen.getByTestId("ld-tab-orders"));
    await user.click(screen.getByTestId("ch-o-done-jq1"));
    await waitFor(() =>
      expect(screen.getByTestId("ch-desk-say")).toHaveTextContent("Заказ № 47 выполнен"),
    );

    await user.click(screen.getByTestId("ch-o-back-jq1"));
    await waitFor(() =>
      expect(screen.getByTestId("ch-desk-say")).toHaveTextContent("Заказ № 47 снова в работе"),
    );
  });

  it("shows lost/refuse without canManageOrders", async () => {
    canManageOrders = false;
    render(shell());
    await screen.findByTestId("ch-deal-jq1");
    expect(screen.getByTestId("ch-q-lost-jq1")).toBeInTheDocument();
    expect(screen.queryByTestId("ch-q-order-jq1")).toBeNull();
  });

  it("shows load error and retries", async () => {
    listFails = true;
    const user = userEvent.setup();
    render(shell());
    expect(await screen.findByTestId("ch-q-load-error")).toBeInTheDocument();
    expect(screen.queryByTestId("ch-q-empty")).toBeNull();
    listFails = false;
    await user.click(screen.getByTestId("ch-q-retry"));
    expect(await screen.findByTestId("ch-deal-jq1")).toBeInTheDocument();
  });

  it("keeps desk tabs after order without re-probing door quotes", async () => {
    const user = userEvent.setup();
    render(shell());
    await screen.findByTestId("ld-tab-quotes");
    expect(probeOrganizationDoorQuotesMock).toHaveBeenCalledTimes(1);
    await user.click(screen.getByTestId("ch-q-order-jq1"));
    await waitFor(() =>
      expect(screen.getByTestId("ch-desk-say")).toHaveTextContent("Заказ № 47 создан"),
    );
    expect(screen.getByTestId("ld-tab-quotes")).toBeInTheDocument();
    expect(screen.getByTestId("ld-tab-orders")).toBeInTheDocument();
    expect(screen.getByTestId("clients-direction-workspace")).toHaveAttribute(
      "data-ld-desk-tabs",
      "visible",
    );
    expect(probeOrganizationDoorQuotesMock).toHaveBeenCalledTimes(1);
  });

  it("keeps tabs on probe error", async () => {
    probeResult = "error";
    listFails = true;
    render(shell());
    expect(await screen.findByTestId("ld-tab-quotes")).toBeInTheDocument();
    expect(await screen.findByTestId("ch-q-load-error")).toBeInTheDocument();
  });

  it("shows calculator save flash on quotes tab", async () => {
    writeDoorQuoteClientsFlash({
      tab: "quotes",
      message: "Расчёт сохранён в «Просчёты»",
    });
    mockSearch = "?tab=quotes";
    render(shell(true));
    expect(await screen.findByTestId("clients-door-quote-flash")).toHaveTextContent(
      "Расчёт сохранён в «Просчёты»",
    );
  });
});