// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DoorCalculatorLkWizard } from "@/components/doorCalculator/DoorCalculatorLkWizard";
import { CabinetPresentationProvider } from "@/components/layout/CabinetPresentationContext";
import { cabinetPresentationFixture } from "@/lib/cabinet-presentation/test-fixtures";
import { RemcardApiError } from "@/lib/api-client";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";
import { writeDoorQuoteClientsFlash } from "@/lib/organization-door-quotes/copy";
import type { AuthUser } from "@/lib/types";
import type { ProContextSnapshot } from "@/lib/profile-cabinet-access";
import { resetDoorQuotesLkPageMemoryForTests } from "@/lib/organization-door-quotes/lk-page-memory";

let mockSearch = "tab=quotes";
const replace = vi.fn();
const push = vi.fn();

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

function makeSeedStore() {
  const items: OrganizationDoorQuoteListItem[] = [
    {
      id: "jq1",
      client: "Дмитрий Орлов",
      phone: "",
      title: "Двери и проёмы",
      noCalc: false,
      meta: "3 проёма",
      total: 88525,
      status: "quote",
      orderNo: null,
      createdAt: "2026-12-26T10:00:00.000Z",
      updatedAt: "2026-12-26T10:00:00.000Z",
      docs: { kp: false, buy: false, task: false },
    },
    {
      id: "jo1",
      client: "Сергей Ильин",
      phone: "",
      title: "Двери и проёмы",
      noCalc: false,
      meta: "5 проёмов",
      total: 142300,
      status: "done",
      orderNo: 46,
      createdAt: "2026-12-14T10:00:00.000Z",
      updatedAt: "2026-12-14T10:00:00.000Z",
      docs: { kp: false, buy: false, task: false },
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
  useSearchParams: () => new URLSearchParams(mockSearch),
  usePathname: () => "/doors-calculator",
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

function shell() {
  const presentation = cabinetPresentationFixture(ownerUser, ownerPro);
  return (
    <CabinetPresentationProvider value={presentation}>
      <DoorCalculatorLkWizard />
    </CabinetPresentationProvider>
  );
}

describe("clients door quotes desk", () => {
  beforeEach(() => {
    store = makeSeedStore();
    listFails = false;
    probeResult = "allowed";
    canManageOrders = true;
    mockSearch = "tab=quotes";
    replace.mockClear();
    push.mockClear();
    probeOrganizationDoorQuotesMock.mockClear();
    resetDoorQuotesLkPageMemoryForTests();
    sessionStorage.clear();
  });

  it("lost/back then quote → order → done → reopen", async () => {
    const user = userEvent.setup();
    render(shell());

    expect(await screen.findByTestId("ch-tab-quotes")).toBeInTheDocument();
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

    await user.click(screen.getByTestId("ch-tab-orders"));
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

  it("keeps hub tabs after order without re-probing door quotes", async () => {
    const user = userEvent.setup();
    render(shell());
    await screen.findByTestId("ch-tab-quotes");
    const probeCallsAfterLoad = probeOrganizationDoorQuotesMock.mock.calls.length;
    await user.click(screen.getByTestId("ch-q-order-jq1"));
    await waitFor(() =>
      expect(screen.getByTestId("ch-desk-say")).toHaveTextContent("Заказ № 47 создан"),
    );
    expect(screen.getByTestId("ch-tab-quotes")).toBeInTheDocument();
    expect(screen.getByTestId("ch-tab-orders")).toBeInTheDocument();
    expect(probeOrganizationDoorQuotesMock.mock.calls.length).toBe(probeCallsAfterLoad);
  });

  it("hub hidden on probe error", async () => {
    probeResult = "error";
    listFails = true;
    render(shell());
    await waitFor(() => expect(screen.getByTestId("door-calculator-wizard")).toBeInTheDocument());
    expect(screen.queryByTestId("ch-tab-quotes")).toBeNull();
  });

  it("shows calculator save flash on quotes tab", async () => {
    writeDoorQuoteClientsFlash({
      tab: "quotes",
      message: "Расчёт сохранён в «Просчёты»",
    });
    mockSearch = "tab=quotes";
    render(shell());
    expect(await screen.findByTestId("clients-door-quote-flash")).toHaveTextContent(
      "Расчёт сохранён в «Просчёты»",
    );
  });
});