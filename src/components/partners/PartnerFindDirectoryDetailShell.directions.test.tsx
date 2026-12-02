import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PartnerFindDirectoryDetailShell } from "./PartnerFindDirectoryDetailShell";
import type { PartnerSearchResult } from "@/lib/types";
import type { PartnerSideProfile } from "@/lib/partnership-rules";

type Slot = { partnershipId: string; status: string } | null;
const result = (
  outgoing: Slot,
  incoming: Slot,
  extra: Partial<PartnerSearchResult> = {},
): PartnerSearchResult => ({
  id: "p-1",
  displayName: "Опт",
  city: "Казань",
  photoUrl: null,
  description: null,
  specializations: [],
  badges: [],
  storeCategories: [],
  branches: [],
  rating: null,
  ratingCount: 0,
  partnershipStatus: outgoing?.status ?? incoming?.status ?? null,
  partnerType: "COMPANY",
  partnerTypeLabel: "Компания",
  canReceiveCertificates: true,
  workingProductLabels: ["Двери"],
  workingServiceLabels: [],
  workingStageLabels: [],
  partnershipDirections: { outgoing, incoming },
  ...extra,
});

const business: PartnerSideProfile = {
  id: "me",
  partnerType: "STORE",
  partnerActivities: ["STORE"],
  storeCategories: [],
  specializations: [],
};
const slot = (status: string): Slot => ({ partnershipId: "x", status });

function renderDetail(
  partner: PartnerSearchResult,
  viewerSide = business,
  onDirectionInvite = vi.fn(),
  onOpenPartnership = vi.fn(),
) {
  render(
    <PartnerFindDirectoryDetailShell
      partner={partner}
      onBack={() => {}}
      onInvite={() => {}}
      directionContext={{
        audience: "business-store-r04",
        viewerSide,
        onDirectionInvite,
        onOpenPartnership,
      }}
    />,
  );
  return { onDirectionInvite, onOpenPartnership };
}

describe("PartnerFindDirectoryDetailShell cooperation lines", () => {
  it("shows both lines and invites the missing incoming direction", async () => {
    const partner = result(slot("ACTIVE"), null);
    const { onDirectionInvite } = renderDetail(partner);
    expect(screen.getByTestId("partner-find-directory-detail-cooperation-incoming")).toBeInTheDocument();
    expect(screen.getByTestId("partner-find-directory-detail-cooperation-outgoing")).toHaveAttribute(
      "data-phase",
      "agreed",
    );
    await userEvent.click(screen.getByTestId("partner-cooperation-start-incoming"));
    expect(onDirectionInvite).toHaveBeenCalledTimes(1);
    expect(onDirectionInvite).toHaveBeenCalledWith("INVITER_RECEIVES");
  });

  it("offers Рекомендовать when only incoming is agreed", async () => {
    const { onDirectionInvite } = renderDetail(
      result(null, slot("ACTIVE"), { canReceiveCertificates: true }),
    );
    await userEvent.click(screen.getByTestId("partner-cooperation-start-outgoing"));
    expect(onDirectionInvite).toHaveBeenCalledWith("INVITER_ISSUES");
  });

  it("hides the legacy single invite CTA when direction context is present", () => {
    renderDetail(result(null, null));
    expect(screen.queryByTestId("partner-find-directory-detail-invite")).toBeNull();
    expect(screen.getByTestId("partner-cooperation-start-incoming")).toHaveTextContent("Пригласить");
    expect(screen.getByTestId("partner-cooperation-start-outgoing")).toHaveTextContent("Рекомендовать");
  });

  it("keeps the legacy invite button without direction context", () => {
    const viewerSide = business;
    render(
      <PartnerFindDirectoryDetailShell
        partner={result(null, null)}
        onBack={() => {}}
        onInvite={() => {}}
      />,
    );
    expect(screen.getByTestId("partner-find-directory-detail-invite")).toBeInTheDocument();
    expect(screen.queryByTestId("partner-find-directory-detail-cooperation")).toBeNull();
    void viewerSide;
  });
});
