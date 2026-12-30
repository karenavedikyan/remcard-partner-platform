// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ClientsDoorQuotesWorkspace } from "@/components/clients/door-quotes/ClientsDoorQuotesWorkspace";
import { CabinetPresentationProvider } from "@/components/layout/CabinetPresentationContext";
import { cabinetPresentationFixture } from "@/lib/cabinet-presentation/test-fixtures";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/clients",
  useSearchParams: () => new URLSearchParams("tab=quotes"),
}));

const presentation = cabinetPresentationFixture({
  partnerType: "STORE",
  storeCategories: ["doors"],
});

function isoAtLocalNoon(day: Date): string {
  const d = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 12, 0, 0);
  return d.toISOString();
}

const today = new Date();
const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
const monthAgo = new Date(todayStart);
monthAgo.setDate(monthAgo.getDate() - 20);

const seedItems: OrganizationDoorQuoteListItem[] = [
  {
    id: "q-today",
    client: "Сегодняшний клиент",
    phone: "",
    title: "Двери и проёмы",
    meta: "2 проёма",
    total: 10000,
    noCalc: false,
    status: "quote",
    orderNo: null,
    createdAt: isoAtLocalNoon(todayStart),
    updatedAt: isoAtLocalNoon(todayStart),
  },
  {
    id: "q-old",
    client: "Старый клиент",
    phone: "",
    title: "Двери и проёмы",
    meta: "1 проём",
    total: 5000,
    noCalc: false,
    status: "client",
    orderNo: null,
    createdAt: isoAtLocalNoon(monthAgo),
    updatedAt: isoAtLocalNoon(monthAgo),
  },
  {
    id: "q-lost",
    client: "Отказ сегодня",
    phone: "",
    title: "Двери и проёмы",
    meta: "1 проём",
    total: 3000,
    noCalc: false,
    status: "lost",
    orderNo: null,
    createdAt: isoAtLocalNoon(todayStart),
    updatedAt: isoAtLocalNoon(todayStart),
  },
];

vi.mock("@/lib/organization-door-quotes/api", () => ({
  fetchOrganizationDoorQuotes: vi.fn(async () => ({
    items: seedItems,
    canManageOrders: true,
  })),
  fetchOrganizationDoorQuotesMine: vi.fn(async () => ({ items: [], canManageOrders: true })),
  postOrganizationDoorQuoteStatus: vi.fn(),
}));

describe("door desk list search and period", () => {
  it("search and period change visible rows but not chip counters", async () => {
    const user = userEvent.setup();

    render(
      <CabinetPresentationProvider value={presentation}>
        <ClientsDoorQuotesWorkspace reloadToken={0} />
      </CabinetPresentationProvider>,
    );

    await waitFor(() => expect(screen.getByTestId("ch-q-filter-open")).toBeInTheDocument());

    const openChip = screen.getByTestId("ch-q-filter-open");
    expect(openChip).toHaveTextContent("Открытые · 2");

    expect(screen.getByTestId("ch-deal-q-today")).toBeInTheDocument();
    expect(screen.getByTestId("ch-deal-q-old")).toBeInTheDocument();

    await user.type(screen.getByTestId("cd-q"), "Сегодняшний");

    await waitFor(() => {
      expect(screen.getByTestId("ch-deal-q-today")).toBeInTheDocument();
      expect(screen.queryByTestId("ch-deal-q-old")).toBeNull();
    });
    expect(openChip).toHaveTextContent("Открытые · 2");

    await user.selectOptions(screen.getByTestId("cd-f-per"), "0");

    await waitFor(() => {
      expect(screen.getByTestId("ch-deal-q-today")).toBeInTheDocument();
      expect(screen.queryByTestId("ch-deal-q-lost")).toBeNull();
    });
    expect(screen.getByTestId("ch-q-filter-lost")).toHaveTextContent("Отказ · 1");
  });
});