import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PartnerSearchResultCard, searchResultReciprocal } from "./PartnerSearchResultCard";
import type { PartnerSearchResult } from "@/lib/types";
import type { PartnerSideProfile } from "@/lib/partnership-rules";
import { slotDetailFromPartnership } from "@/lib/partner-directions/cooperation-lines";
import type { Partnership } from "@/lib/types";

type Slot = { partnershipId: string; status: string } | null;
const result = (outgoing: Slot, incoming: Slot, partnerType = "COMPANY"): PartnerSearchResult => ({
  id: "p-1", displayName: "Опт", city: "Казань", photoUrl: null, description: null,
  specializations: [], badges: [], storeCategories: [], branches: [], rating: null, ratingCount: 0,
  partnershipStatus: outgoing?.status ?? incoming?.status ?? null,
  partnerType, partnerTypeLabel: "Компания",
  canReceiveCertificates: true,
  workingProductLabels: ["Двери"], workingServiceLabels: [], workingStageLabels: [],
  partnershipDirections: { outgoing, incoming },
});
const business: PartnerSideProfile = { id: "me", partnerType: "STORE", partnerActivities: ["STORE"], storeCategories: [], specializations: [] };
const agent: PartnerSideProfile = { id: "me", partnerType: "COMPANY", partnerActivities: ["AGENT"], storeCategories: [], specializations: [] };
const active = (id: string): Slot => ({ partnershipId: id, status: "ACTIVE" });

describe("searchResultReciprocal", () => {
  it("proposes the missing direction after an agreed one, never after a pending one", () => {
    expect(searchResultReciprocal(result(active("o"), null), business)?.direction).toBe("INVITER_RECEIVES");
    expect(searchResultReciprocal(result(null, active("i")), business)?.direction).toBe("INVITER_ISSUES");
    expect(searchResultReciprocal(result({ partnershipId: "o", status: "PAUSED" }, null), business)?.direction).toBe("INVITER_RECEIVES");
    expect(searchResultReciprocal(result({ partnershipId: "o", status: "INVITED" }, null), business)).toBeNull();
    expect(searchResultReciprocal(result(active("o"), { partnershipId: "i", status: "INVITED" }), business)).toBeNull();
    expect(searchResultReciprocal(result(active("o"), active("i")), business)).toBeNull();
  });

  it("never offers a direction that already has an ENDED row: the server does not revive it", () => {
    expect(searchResultReciprocal(result(active("o"), { partnershipId: "i", status: "ENDED" }), business)).toBeNull();
    expect(searchResultReciprocal(result({ partnershipId: "o", status: "ENDED" }, active("i")), business)).toBeNull();
  });

  it("does not offer a receiving direction to a pure agent target even when partnerType looks like a business", () => {
    const agentTarget = { ...result(null, active("i")), canReceiveCertificates: false };
    expect(searchResultReciprocal(agentTarget, business)).toBeNull();
    const businessTarget = { ...result(null, active("i")), canReceiveCertificates: true };
    expect(searchResultReciprocal(businessTarget, business)?.direction).toBe("INVITER_ISSUES");
  });

  it("never offers receiving to a pure agent", () => {
    expect(searchResultReciprocal(result(active("o"), null), agent)).toBeNull();
  });

  it("uses specialist wording", () => {
    expect(searchResultReciprocal(result(active("o"), null), business, "specialist-r04")?.label).toMatch(/меня/);
  });
});

describe("PartnerSearchResultCard cooperation lines", () => {
  function mount(
    partner: PartnerSearchResult,
    handlers: { onDirectionInvite?: ReturnType<typeof vi.fn>; onOpenPartnership?: ReturnType<typeof vi.fn> } = {},
    slotDetails?: PartnerSearchResultCardPropsSlot,
  ) {
    const onDirectionInvite = handlers.onDirectionInvite ?? vi.fn();
    const onOpenPartnership = handlers.onOpenPartnership ?? vi.fn();
    render(
      <PartnerSearchResultCard
        partner={partner}
        title="Опт"
        showPublishedTerms={false}
        inviteDisabled={false}
        onInvite={() => undefined}
        directionContext={{
          audience: "business-store-r04",
          viewerSide: business,
          onDirectionInvite,
          onOpenPartnership,
          slotDetails,
        }}
      />,
    );
    return { onDirectionInvite, onOpenPartnership };
  }

  type PartnerSearchResultCardPropsSlot = {
    outgoing: ReturnType<typeof slotDetailFromPartnership>;
    incoming: ReturnType<typeof slotDetailFromPartnership>;
  };

  it("always shows both direction rows when disconnected", () => {
    mount(result(null, null));
    expect(screen.getByTestId("agent-partner-search-result-cooperation-incoming")).toHaveAttribute(
      "data-phase",
      "missing",
    );
    expect(screen.getByTestId("agent-partner-search-result-cooperation-outgoing")).toHaveAttribute(
      "data-phase",
      "missing",
    );
    expect(screen.getByTestId("partner-cooperation-start-incoming")).toHaveTextContent("Пригласить");
    expect(screen.getByTestId("partner-cooperation-start-outgoing")).toHaveTextContent("Рекомендовать");
    expect(screen.queryByTestId("agent-partner-search-result-invite")).toBeNull();
  });

  it("maps button labels by status", async () => {
    const agreedOutgoing = {
      id: "o",
      status: "ACTIVE",
      initiatedBy: "me",
      storeUserId: "p-1",
      proUserId: "me",
      terms: [{ id: "t", category: "doors", categoryLabel: "Двери", storePercent: 12, isExcluded: false }],
      directionInfo: { direction: "outgoing", counterpartyUserId: "p-1" },
    } as unknown as Partnership;

    const { onDirectionInvite, onOpenPartnership } = mount(
      result(active("o"), null),
      {},
      {
        outgoing: slotDetailFromPartnership(agreedOutgoing, "me"),
        incoming: null,
      },
    );
    expect(screen.getByTestId("agent-partner-search-result-cooperation-outgoing")).toHaveAttribute(
      "data-phase",
      "agreed",
    );
    expect(screen.getByTestId("partner-cooperation-terms-outgoing")).toHaveTextContent("Условия партнёра");
    await userEvent.click(screen.getByTestId("partner-cooperation-start-incoming"));
    expect(onDirectionInvite).toHaveBeenCalledWith("INVITER_RECEIVES");
    await userEvent.click(screen.getByTestId("partner-cooperation-terms-outgoing"));
    expect(onOpenPartnership).toHaveBeenCalledWith("o");
  });

  it("shows waiting and review actions", async () => {
    const waiting = {
      id: "i",
      status: "INVITED",
      initiatedBy: "me",
      storeUserId: "me",
      proUserId: "p-1",
      terms: [],
      directionInfo: { direction: "incoming", counterpartyUserId: "p-1" },
    } as unknown as Partnership;
    const { onOpenPartnership } = mount(
      result(null, { partnershipId: "i", status: "INVITED" }),
      {},
      { outgoing: null, incoming: slotDetailFromPartnership(waiting, "me") },
    );
    expect(screen.getByTestId("partner-cooperation-open-incoming")).toHaveTextContent("Приглашение");
    await userEvent.click(screen.getByTestId("partner-cooperation-open-incoming"));
    expect(onOpenPartnership).toHaveBeenCalledWith("i");
  });

  it("renders without cooperation lines when no directionContext is passed", () => {
    render(
      <PartnerSearchResultCard partner={result(null, null)} title="Опт" showPublishedTerms={false}
        inviteDisabled={false} onInvite={() => undefined} />,
    );
    expect(screen.queryByTestId("agent-partner-search-result-cooperation")).toBeNull();
    expect(screen.getByTestId("agent-partner-search-result-invite")).toBeInTheDocument();
  });
});
