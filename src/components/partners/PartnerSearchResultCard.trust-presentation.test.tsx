import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PartnerSearchResultCard } from "./PartnerSearchResultCard";
import type { PartnerSearchResult } from "@/lib/types";

vi.mock("@/components/partners/PartnerSearchResultCardFacts", () => ({
  PartnerSearchResultCardFacts: () => null,
}));

const base = (overrides: Partial<PartnerSearchResult> = {}): PartnerSearchResult => ({
  id: "p1",
  displayName: "Партнёр",
  city: "Краснодар",
  photoUrl: null,
  description: "Длинное описание. Второе предложение.",
  specializations: [],
  badges: [],
  storeCategories: [],
  branches: [],
  rating: null,
  ratingCount: 0,
  partnershipStatus: null,
  partnerType: "STORE",
  partnerTypeLabel: "Магазин",
  workingProductLabels: [],
  workingServiceLabels: [],
  workingStageLabels: [],
  ...overrides,
});

describe("PartnerSearchResultCard trust and bio presentation", () => {
  it("prefers tagline over description snippet", () => {
    render(
      <PartnerSearchResultCard
        partner={base({ tagline: "Со склада", description: "Игнор." })}
        title="Партнёр"
        showPublishedTerms={false}
        inviteDisabled={false}
        onInvite={() => {}}
      />,
    );
    expect(screen.getByTestId("agent-partner-search-result-tagline")).toHaveTextContent("Со склада");
  });

  it("shows rating line and partner pluralization", () => {
    render(
      <PartnerSearchResultCard
        partner={base({ rating: 4.5, ratingCount: 2, recommendedByCount: 5 })}
        title="П"
        showPublishedTerms={false}
        inviteDisabled={false}
        onInvite={() => {}}
      />,
    );
    expect(screen.getByTestId("agent-partner-search-result-trust")).toHaveTextContent("4,5");
    expect(screen.getByTestId("agent-partner-search-result-trust")).toHaveTextContent("2 отзыва");
    expect(screen.getByTestId("agent-partner-search-result-trust")).toHaveTextContent("5 партнёров");
  });

  it("shows agent-only since line without review wording", () => {
    render(
      <PartnerSearchResultCard
        partner={base({
          canReceiveCertificates: false,
          registeredAt: "2026-05-01T00:00:00.000Z",
          partnerType: "AGENT",
          partnerTypeLabel: "Агент",
        })}
        title="Агент"
        showPublishedTerms={false}
        inviteDisabled={false}
        onInvite={() => {}}
      />,
    );
    const trust = screen.getByTestId("agent-partner-search-result-trust");
    expect(trust).toHaveTextContent("На RemCard с мая 2026");
    expect(trust).not.toHaveTextContent("отзыв");
  });
});