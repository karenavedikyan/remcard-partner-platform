import "@/app/globals.css";
import { createRoot } from "react-dom/client";
import { ThemeProvider, useTheme } from "@/contexts/ThemeContext";
import { useEffect, useState } from "react";
import { PartnerSearchResultCard } from "@/components/partners/PartnerSearchResultCard";
import { PartnerInviteDialog } from "@/components/partners/PartnerInviteDialog";
import type { PartnerSearchResult, Partnership, ProProfileResponse } from "@/lib/types";
import { slotDetailFromPartnership } from "@/lib/partner-directions/cooperation-lines";
import type { PartnerSideProfile } from "@/lib/partnership-rules";
import type { InviteDirection } from "@/lib/partner-directions/direction";

const viewer: PartnerSideProfile = {
  id: "me",
  partnerType: "STORE",
  partnerActivities: ["STORE"],
  storeCategories: ["doors", "flooring"],
  specializations: [],
};

const meProfile = {
  user: {
    id: "me",
    displayName: "Аурум Дорс",
    partnerType: "STORE",
    partnerActivities: ["STORE"],
    storeCategories: ["doors", "flooring"],
    specializations: [],
  },
  organization: { id: "org", name: "Мы", catalogStatus: "APPROVED" },
  programs: [],
} as unknown as ProProfileResponse;

function basePartner(extra: Partial<PartnerSearchResult> = {}): PartnerSearchResult {
  return {
    id: "partner-1",
    displayName: "Соляник Фэмили",
    city: "Краснодар",
    photoUrl: null,
    description: null,
    specializations: [],
    badges: [],
    storeCategories: ["doors"],
    branches: [],
    rating: null,
    ratingCount: 0,
    partnershipStatus: null,
    partnerType: "COMPANY",
    partnerTypeLabel: "Компания",
    canReceiveCertificates: true,
    workingProductLabels: ["Мебель", "Кухни"],
    workingServiceLabels: [],
    workingStageLabels: ["Отделка"],
    partnershipDirections: { outgoing: null, incoming: null },
    ...extra,
  } as PartnerSearchResult;
}

function agreedRow(): Partnership {
  return {
    id: "ps-out",
    status: "ACTIVE",
    initiatedBy: "me",
    storeUserId: "partner-1",
    proUserId: "me",
    terms: [
      { id: "t1", category: "doors", categoryLabel: "Мебель", storePercent: 10, isExcluded: false },
      { id: "t2", category: "kitchens", categoryLabel: "Кухни", storePercent: 10, isExcluded: false },
    ],
    directionInfo: { direction: "outgoing", counterpartyUserId: "partner-1" },
  } as unknown as Partnership;
}

function waitingRow(): Partnership {
  return {
    id: "ps-in",
    status: "INVITED",
    initiatedBy: "me",
    storeUserId: "me",
    proUserId: "partner-1",
    terms: [],
    directionInfo: { direction: "incoming", counterpartyUserId: "partner-1" },
  } as unknown as Partnership;
}

const params = new URLSearchParams(window.location.search);
const scene = params.get("scene") ?? "both-missing";
const inviteDirection = (params.get("direction") ?? "INVITER_RECEIVES") as InviteDirection;

function CardScene() {
  if (scene === "one-agreed") {
    const partner = basePartner({
      partnershipStatus: "ACTIVE",
      partnershipDirections: {
        outgoing: { partnershipId: "ps-out", status: "ACTIVE" },
        incoming: null,
      },
    });
    return (
      <PartnerSearchResultCard
        partner={partner}
        title="Соляник Фэмили"
        showPublishedTerms={false}
        inviteDisabled={false}
        onInvite={() => undefined}
        onDetail={() => undefined}
        directionContext={{
          audience: "business-store-r04",
          viewerSide: viewer,
          onDirectionInvite: () => undefined,
          onOpenPartnership: () => undefined,
          slotDetails: {
            outgoing: slotDetailFromPartnership(agreedRow(), "me"),
            incoming: null,
          },
        }}
      />
    );
  }

  if (scene === "waiting") {
    const partner = basePartner({
      partnershipStatus: "INVITED",
      partnershipDirections: {
        outgoing: null,
        incoming: { partnershipId: "ps-in", status: "INVITED" },
      },
    });
    return (
      <PartnerSearchResultCard
        partner={partner}
        title="Соляник Фэмили"
        showPublishedTerms={false}
        inviteDisabled={false}
        onInvite={() => undefined}
        onDetail={() => undefined}
        directionContext={{
          audience: "business-store-r04",
          viewerSide: viewer,
          onDirectionInvite: () => undefined,
          onOpenPartnership: () => undefined,
          slotDetails: {
            outgoing: null,
            incoming: slotDetailFromPartnership(waitingRow(), "me"),
          },
        }}
      />
    );
  }

  return (
    <PartnerSearchResultCard
      partner={basePartner()}
      title="Соляник Фэмили"
      showPublishedTerms={false}
      inviteDisabled={false}
      onInvite={() => undefined}
      onDetail={() => undefined}
      directionContext={{
        audience: "business-store-r04",
        viewerSide: viewer,
        onDirectionInvite: () => undefined,
        onOpenPartnership: () => undefined,
      }}
    />
  );
}

function InviteScene() {
  const [open, setOpen] = useState(true);
  if (!open) return <p>closed</p>;
  return (
    <PartnerInviteDialog
      target={basePartner()}
      meProfile={meProfile}
      busy={false}
      onClose={() => setOpen(false)}
      onSent={() => undefined}
      showSentState
      audience="business-store-r04"
      initialDirection={inviteDirection}
    />
  );
}

function Harness() {
  const { setTheme } = useTheme();
  useEffect(() => {
    setTheme("light");
  }, [setTheme]);

  const isInvite = scene === "invite-in" || scene === "invite-out";

  return (
    <div
      style={{
        padding: 16,
        maxWidth: isInvite ? 720 : 420,
        margin: "0 auto",
        minHeight: "100vh",
        background: "var(--bg, #f6f4f1)",
      }}
      data-testid="two-way-invite-harness"
      data-scene={scene}
    >
      {isInvite ? <InviteScene /> : <CardScene />}
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <ThemeProvider>
    <Harness />
  </ThemeProvider>,
);
