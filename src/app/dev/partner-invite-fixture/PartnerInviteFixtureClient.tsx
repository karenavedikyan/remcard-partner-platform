"use client";

import { useMemo } from "react";
import { PartnerInviteDialog } from "@/components/partners/PartnerInviteDialog";
import type { PartnerSearchResult, ProProfileResponse } from "@/lib/types";
import type { PartnersHubAudience } from "@/lib/partners-hub-presentation";
import type { InviteDirection } from "@/lib/partner-directions/direction";

const target = {
  id: "fixture-partner",
  displayName: "Опт Групп",
  partnerType: "COMPANY",
  city: "Казань",
  storeCategories: ["doors", "flooring"],
  specializations: [],
  organizationName: null,
  canReceiveCertificates: true,
} as unknown as PartnerSearchResult;

function meProfile(): ProProfileResponse {
  return {
    user: {
      id: "me",
      partnerType: "STORE",
      partnerActivities: ["STORE"],
      displayName: "Мой магазин",
      storeCategories: ["doors", "flooring"],
      specializations: [],
    },
    organization: { id: "org", name: "Студия дверей", catalogStatus: "APPROVED" },
    programs: [],
  } as unknown as ProProfileResponse;
}

export type InviteFixtureScene =
  | "receive"
  | "issue"
  | "issue-terms"
  | "issue-terms-sent"
  | "error"
  | "restrictions";

type Props = {
  scene: InviteFixtureScene;
  theme: "light" | "dark";
};

export function PartnerInviteFixtureClient({ scene, theme }: Props) {
  const direction: InviteDirection =
    scene === "issue" || scene === "issue-terms" || scene === "issue-terms-sent"
      ? "INVITER_ISSUES"
      : "INVITER_RECEIVES";
  const audience: PartnersHubAudience = "business-store-r04";
  const key = useMemo(() => `${scene}-${theme}-${direction}`, [scene, theme, direction]);

  return (
    <div
      data-theme={theme}
      data-testid={`partner-invite-fixture-${scene}-${theme}`}
      style={{
        minHeight: "100vh",
        background: theme === "dark" ? "#171a17" : "#f6f5f3",
        color: theme === "dark" ? "#f0f1ec" : "#252923",
        position: "relative",
      }}
    >
      <PartnerInviteDialog
        key={key}
        target={target}
        meProfile={meProfile()}
        busy={false}
        onClose={() => undefined}
        onSent={() => undefined}
        showSentState
        audience={audience}
        initialDirection={direction}
      />
    </div>
  );
}
