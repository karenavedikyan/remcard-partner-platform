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
    id: "q-kp",
    client: "С КП",
    status: "quote",
    docs: { kp: true, buy: false, task: false },
  }),
  doorQuoteListItemFixture({
    id: "q-no-kp",
    client: "Без КП",
    status: "quote",
    docs: { kp: false, buy: false, task: false },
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

describe("door desk document filter", () => {
  it("«Есть КП» and «Нет КП» show only matching records", async () => {
    const user = userEvent.setup();
    render(
      <CabinetPresentationProvider value={presentation}>
        <ClientsDoorQuotesWorkspace reloadToken={0} />
      </CabinetPresentationProvider>,
    );

    await waitFor(() => expect(screen.getByTestId("ch-deal-q-kp")).toBeInTheDocument());
    expect(screen.getByTestId("ch-deal-q-no-kp")).toBeInTheDocument();

    await user.selectOptions(screen.getByTestId("cd-f-doc"), "kp");

    await waitFor(() => {
      expect(screen.getByTestId("ch-deal-q-kp")).toBeInTheDocument();
      expect(screen.queryByTestId("ch-deal-q-no-kp")).toBeNull();
    });

    await user.selectOptions(screen.getByTestId("cd-f-doc"), "!kp");

    await waitFor(() => {
      expect(screen.queryByTestId("ch-deal-q-kp")).toBeNull();
      expect(screen.getByTestId("ch-deal-q-no-kp")).toBeInTheDocument();
    });
  });
});