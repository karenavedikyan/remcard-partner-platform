// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ClientsDoorQuotesWorkspace } from "@/components/clients/door-quotes/ClientsDoorQuotesWorkspace";
import { CabinetPresentationProvider } from "@/components/layout/CabinetPresentationContext";
import { cabinetPresentationFixture } from "@/lib/cabinet-presentation/test-fixtures";
import { doorQuoteListItemFixture } from "@/lib/organization-door-quotes/test-fixtures";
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

const seedItems: OrganizationDoorQuoteListItem[] = [
  doorQuoteListItemFixture({
    id: "q-owner",
    client: "Клиент владельца",
    status: "quote",
    responsible: null,
  }),
  doorQuoteListItemFixture({
    id: "q-maria",
    client: "Клиент Марии",
    status: "quote",
    responsible: { userId: "u-maria", name: "Мария Орлова" },
  }),
];

vi.mock("@/lib/organization-door-quotes/api", () => ({
  postOrganizationDoorQuoteStatus: vi.fn(),
  fetchOrganizationDoorQuotes: vi.fn(async () => ({
    items: seedItems,
    canManageOrders: true,
    canDelete: false,
  })),
  fetchOrganizationDoorQuotesMine: vi.fn(async () => ({
    items: [],
    canManageOrders: true,
    canDelete: false,
  })),
}));

vi.mock("@/lib/organization-door-quotes/desk-responsible-api", () => ({
  fetchOrganizationDoorQuotesResponsibleOptions: vi.fn(async () => ({ users: [] })),
  postOrganizationDoorQuotesResponsible: vi.fn(),
}));

describe("door desk staff filter", () => {
  it("shows only records for the selected employee", async () => {
    const user = userEvent.setup();
    render(
      <CabinetPresentationProvider value={presentation}>
        <ClientsDoorQuotesWorkspace reloadToken={0} />
      </CabinetPresentationProvider>,
    );

    await waitFor(() => expect(screen.getByTestId("ch-deal-q-owner")).toBeInTheDocument());
    expect(screen.getByTestId("ch-deal-q-maria")).toBeInTheDocument();

    await user.selectOptions(screen.getByTestId("cd-f-by"), "u-maria");

    await waitFor(() => {
      expect(screen.queryByTestId("ch-deal-q-owner")).toBeNull();
      expect(screen.getByTestId("ch-deal-q-maria")).toBeInTheDocument();
    });
  });
});