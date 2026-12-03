import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AgentPartnerCollection } from "./AgentPartnerCollection";
import type { Partnership } from "@/lib/types";

const ME = "store-me";

function incoming(id: string, overrides: Partial<Partnership> = {}): Partnership {
  return {
    id,
    status: "ACTIVE",
    initiatedBy: `partner-${id}`,
    pendingProposedBy: null,
    note: null,
    createdAt: "",
    updatedAt: "",
    storeUserId: ME,
    proUserId: `partner-${id}`,
    terms: [
      {
        id: `t-${id}-doors`,
        category: "doors",
        categoryLabel: "Двери",
        storePercent: 10,
        isExcluded: false,
        minMargin: null,
      },
      {
        id: `t-${id}-paint`,
        category: "paint",
        categoryLabel: "Краска",
        storePercent: 0,
        isExcluded: true,
        minMargin: null,
      },
    ],
    storeUser: {
      id: ME,
      displayName: "Мы",
      city: "Краснодар",
      specializations: [],
      storeCategories: ["doors"],
      partnerType: "STORE",
    },
    proUser: {
      id: `partner-${id}`,
      displayName: `Партнёр ${id}`,
      city: "Казань",
      specializations: ["L1-9"],
      storeCategories: ["doors"],
      partnerType: "COMPANY",
    },
    listPreference: { personalAlias: null, archivedAt: null, hiddenAt: null },
    directionInfo: {
      direction: "incoming",
      issuerUserId: `partner-${id}`,
      receiverUserId: ME,
      legacyInverted: false,
      counterpartyUserId: `partner-${id}`,
      reversePartnershipId: null,
      reverseStatus: null,
    },
    ...overrides,
  } as unknown as Partnership;
}

const props = {
  meId: ME,
  viewMode: "list" as const,
  busyId: null,
  onRunAction: () => {},
  onUpdated: () => {},
  onLoadTermRequests: () => {},
  onCloseTermChange: () => {},
  onTermDirtyChange: () => {},
  termRequests: {},
  expandedTermPartnershipId: null,
  selectedIds: new Set<string>(),
  onToggleSelect: () => {},
  onToggleSelectAll: () => {},
  page: 0,
  pageSize: 10,
  totalCount: 1,
  onPageChange: () => {},
  onPageSizeChange: () => {},
  presentationVariant: "active" as const,
  compactCooperation: true,
  directionAudience: "business-store-r04" as const,
};

describe("AgentPartnerCollection incoming rates details", () => {
  it("list: lead, category rows with Не участвует, then validity · purchases", () => {
    render(
      <AgentPartnerCollection
        {...props}
        partnerships={[incoming("a")]}
        rowRestrictions={{ a: { validityDays: 14, purchaseLimit: 3 } }}
      />,
    );
    const row = screen.getByTestId("agent-r04-partners-table-row");
    const block = within(row).getByTestId("partner-row-terms-block");
    expect(within(block).getByTestId("partner-row-terms-lead")).toHaveTextContent(/Казань/);
    expect(within(row).queryByTestId("partner-row-detail")).toBeNull();
    const rates = within(block).getAllByTestId("partner-row-category-rate");
    expect(rates).toHaveLength(2);
    expect(rates[1]).toHaveAttribute("data-excluded", "true");
    expect(within(rates[1]!).getByTestId("partner-row-excluded-category")).toHaveTextContent(
      "Не участвует",
    );
    expect(within(block).getByTestId("partner-row-restrictions")).toHaveTextContent(
      "14 дней · 3 покупки",
    );
  });

  it("cards: same rates block with lead and excluded label", () => {
    render(
      <AgentPartnerCollection
        {...props}
        viewMode="cards"
        partnerships={[incoming("b")]}
        rowRestrictions={{ b: { validityDays: 7, purchaseLimit: 1 } }}
      />,
    );
    const card = screen.getByTestId("agent-active-card");
    const block = within(card).getByTestId("partner-row-terms-block");
    expect(within(block).getByTestId("partner-row-terms-lead")).toBeInTheDocument();
    expect(within(card).queryByTestId("partner-row-detail")).toBeNull();
    expect(within(block).getByTestId("partner-row-excluded-category")).toHaveTextContent(
      "Не участвует",
    );
    expect(within(block).getByTestId("partner-row-restrictions")).toHaveTextContent(
      "7 дней · 1 покупка",
    );
  });

  it("does not change outgoing rates: no lead inside the terms block", () => {
    const outgoing = incoming("out");
    outgoing.directionInfo = {
      ...outgoing.directionInfo!,
      direction: "outgoing",
      issuerUserId: ME,
      receiverUserId: "partner-out",
    };
    outgoing.storeUserId = "partner-out";
    outgoing.proUserId = ME;
    render(
      <AgentPartnerCollection
        {...props}
        partnerships={[outgoing]}
        rowRestrictions={{ out: { validityDays: 14, purchaseLimit: 1 } }}
      />,
    );
    const row = screen.getByTestId("agent-r04-partners-table-row");
    const block = within(row).getByTestId("partner-row-terms-block");
    expect(within(block).queryByTestId("partner-row-terms-lead")).toBeNull();
    expect(within(row).getByTestId("partner-row-detail")).toBeInTheDocument();
    expect(within(block).getAllByTestId("partner-row-category-rate").length).toBeGreaterThan(0);
  });
});
