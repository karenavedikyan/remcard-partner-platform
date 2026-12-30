// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DoorCalculatorLkWizard } from "@/components/doorCalculator/DoorCalculatorLkWizard";
import { CabinetPresentationProvider } from "@/components/layout/CabinetPresentationContext";
import { cabinetPresentationFixture } from "@/lib/cabinet-presentation/test-fixtures";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";
import type { AuthUser } from "@/lib/types";
import type { ProContextSnapshot } from "@/lib/profile-cabinet-access";
import { resetDoorQuotesLkPageMemoryForTests } from "@/lib/organization-door-quotes/lk-page-memory";

let mockSearch = "tab=quotes";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/doors-calculator",
  useSearchParams: () => new URLSearchParams(mockSearch),
}));

vi.mock("@/components/layout/CabinetPresentationContext", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/components/layout/CabinetPresentationContext")>();
  return actual;
});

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

function makeItems(): OrganizationDoorQuoteListItem[] {
  const mk = (id: string, client: string): OrganizationDoorQuoteListItem => ({
    id,
    client,
    phone: "",
    title: "Двери и проёмы",
    noCalc: false,
    meta: "2 проёма",
    total: 40000,
    status: "quote",
    orderNo: null,
    createdAt: "2026-12-26T10:00:00.000Z",
    updatedAt: "2026-12-26T10:00:00.000Z",
    archivedAt: null,
    deletedAt: null,
    purgeAt: null,
    daysLeft: null,
    docs: { kp: false, buy: false, task: false },
  });
  return [mk("jq-a", "Клиент А"), mk("jq-b", "Клиент Б")];
}

let items = makeItems();

vi.mock("@/lib/door-calculator/access", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/door-calculator/access")>()),
  doorCalculatorFeatureVisible: () => true,
}));

vi.mock("@/components/doorCalculator/DoorCalculatorWizard", () => ({
  DoorCalculatorWizard: () => <div data-testid="door-calculator-wizard" />,
}));

vi.mock("@/lib/organization-door-desk-lifecycle/api", () => ({
  postOrganizationDoorQuotesBulk: vi.fn(async () => ({ done: [], skipped: [] })),
}));

vi.mock("@/lib/organization-door-quotes/api", () => ({
  probeOrganizationDoorQuotes: vi.fn(async () => "allowed" as const),
  fetchOrganizationDoorQuotes: vi.fn(async () => ({
    items,
    canManageOrders: true,
    canDelete: true,
  })),
  fetchOrganizationDoorQuotesMine: vi.fn(async () => ({ items: [], canManageOrders: true })),
  postOrganizationDoorQuoteStatus: vi.fn(async (id: string, action: string) => {
    const item = items.find((x) => x.id === id);
    if (!item) throw new Error("404");
    const next = { ...item, status: action === "back" ? "quote" : action === "order" ? "order" : action };
    if (action === "order" && next.orderNo == null) next.orderNo = 1;
    if (action === "lost") next.status = "lost";
    items = items.map((x) => (x.id === id ? next : x));
    return { item: next };
  }),
}));

function shell() {
  const presentation = cabinetPresentationFixture(ownerUser, ownerPro);
  return (
    <CabinetPresentationProvider value={presentation}>
      <DoorCalculatorLkWizard />
    </CabinetPresentationProvider>
  );
}

describe("door desk bulk status", () => {
  beforeEach(() => {
    items = makeItems();
    mockSearch = "tab=quotes";
    resetDoorQuotesLkPageMemoryForTests();
    sessionStorage.clear();
  });

  it("changes state for all selected quotes", async () => {
    const user = userEvent.setup();
    render(shell());

    await screen.findByTestId("ch-deal-jq-a");
    await user.click(screen.getByLabelText("Выбрать: Клиент А"));
    await user.click(screen.getByLabelText("Выбрать: Клиент Б"));
    expect(screen.getByTestId("cd-count")).toHaveTextContent("Выбрано: 2");

    await user.selectOptions(screen.getByTestId("cd-bulk-state"), "lost");

    await waitFor(() =>
      expect(screen.getByTestId("ch-desk-say")).toHaveTextContent("Состояние изменено: 2"),
    );
    await user.click(screen.getByTestId("ch-q-filter-all"));
    await screen.findByTestId("ch-deal-jq-a");
    expect(screen.getByTestId("ch-deal-jq-a")).toHaveAttribute("data-deal-status", "lost");
    expect(screen.getByTestId("ch-deal-jq-b")).toHaveAttribute("data-deal-status", "lost");
  });
});