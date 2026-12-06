"use client";

import { useLayoutEffect, useState } from "react";
import { WorkingProfilePartnerPublicStep } from "@/components/profile/shared/WorkingProfilePartnerPublicStep";
import { normalizePartnerPublicTerms } from "@/lib/partner-public-profile/fields";
import type { ProfileDraft } from "@/lib/profile-save";
import type { PartnerPortfolioItem } from "@/lib/partner-portfolio-api";

const MOCK_PORTFOLIO: PartnerPortfolioItem[] = [
  { id: "shot-1", imageUrl: "https://placehold.co/800x600/e46f78/ffffff?text=1" },
  { id: "shot-2", imageUrl: "https://placehold.co/800x600/2d6a9f/ffffff?text=2" },
  { id: "shot-3", imageUrl: "https://placehold.co/800x600/4caf50/ffffff?text=3" },
];

function baseDraft(): ProfileDraft {
  return {
    displayName: "Керамика Юг",
    catalogCity: "Краснодар",
    city: "Краснодар",
    description: "Поставки плитки и керамогранита для частных и коммерческих объектов.",
    partnerType: "STORE",
    specializations: ["tiles"],
    storeCategories: ["tiles"],
    organizationName: "Керамика Юг",
    branchAddress: "",
    website: "",
    telegram: "",
    publicEmail: "",
    publicPhone: "",
    catalogPublicName: "Керамика Юг",
    showFullName: false,
    catalogImageUrl: "https://placehold.co/128x128/333/fff?text=LOGO",
    productCategoryIds: ["tiles"],
    serviceSpecializationIds: [],
    navigatorStageIds: [],
    primaryDirection: { kind: "product", id: "tiles" },
    partnerSearchOptIn: false,
    partnerWorkMode: "BOTH",
    areas: [],
    partnershipContactName: "",
    partnershipContactPhone: "",
    partnershipContactEmail: "",
    partnerActivities: ["STORE"],
    tagline: "Плитка и керамогранит со склада",
    experience: "3–5 лет",
    team: "2–5 человек",
    segment: "Средний",
    brands: ["Kerama Marazzi", "Italon"],
    partnerWorkingHours: "Пн–Сб, 9:00–19:00",
    partnerPublicTerms: normalizePartnerPublicTerms(null),
  };
}

function installPortfolioFetchMock(items: PartnerPortfolioItem[]) {
  const original = globalThis.fetch.bind(globalThis);
  globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.includes("/api/remcard/api/pro/portfolio")) {
      if ((init?.method ?? "GET").toUpperCase() === "GET") {
        return new Response(JSON.stringify({ items }), { status: 200 });
      }
      return new Response(JSON.stringify({ items }), { status: 200 });
    }
    return original(input, init);
  };
  return () => {
    globalThis.fetch = original;
  };
}

export function PartnerPublicStepFixtureClient({ mode }: { mode: "empty" | "filled" }) {
  const [draft, setDraft] = useState(baseDraft);

  useLayoutEffect(() => {
    const items = mode === "filled" ? MOCK_PORTFOLIO : [];
    return installPortfolioFetchMock(items);
  }, [mode]);

  return (
    <div className="wpp-fixture-root" data-testid={`wpp-screenshot-fixture-${mode}`}>
      <WorkingProfilePartnerPublicStep
        draft={draft}
        role="store"
        partnerType="STORE"
        onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))}
      />
    </div>
  );
}