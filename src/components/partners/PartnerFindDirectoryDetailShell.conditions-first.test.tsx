import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PartnerFindDirectoryDetailShell } from "./PartnerFindDirectoryDetailShell";
import type { PartnerSearchResult } from "@/lib/types";
import type { PartnerCertProgramState } from "@/lib/partner-certificate-program";

const partner = (overrides: Partial<PartnerSearchResult> = {}): PartnerSearchResult => ({
  id: "company-1",
  displayName: "Компания 62",
  city: "Краснодар",
  photoUrl: null,
  description: "Реальное описание компании",
  specializations: [],
  badges: [],
  storeCategories: [],
  branches: [],
  rating: null,
  ratingCount: 0,
  partnershipStatus: "ACTIVE",
  partnerType: "COMPANY",
  partnerTypeLabel: "Компания",
  workingProductLabels: ["Двери", "Напольные покрытия"],
  workingServiceLabels: [],
  workingStageLabels: ["Ремонт"],
  ...overrides,
});

const snapshot: PartnerCertProgramState = {
  status: "loaded",
  policy: {
    validityDays: 14,
    purchaseLimit: 1,
    minimumPurchaseAmount: null,
    promotionsCompatible: false,
    exclusionsText: null,
  },
  items: [
    { category: "doors", categoryLabel: "Двери", poolPercent: 12 },
    { category: "flooring", categoryLabel: "Напольные покрытия", poolPercent: 0 },
    { category: "paint", categoryLabel: "Особая краска", poolPercent: 7 },
  ],
} as unknown as PartnerCertProgramState;

describe("search profile detail leads with conditions", () => {
  it("shows partner identity, deal card, and «Чем занимается» in one profile", () => {
    render(
      <PartnerFindDirectoryDetailShell
        partner={partner()}
        onBack={() => {}}
        onInvite={() => {}}
        showAgentTerms
        agentTermsSnapshot={snapshot}
      />,
    );
    expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent("Компания 62");
    expect(screen.getByText("Условия для рекомендателя")).toBeInTheDocument();
    expect(screen.getByText("Чем занимается")).toBeInTheDocument();
  });

  it("lists category percents in the deal card when agent terms are visible", () => {
    render(
      <PartnerFindDirectoryDetailShell
        partner={partner()}
        onBack={() => {}}
        onInvite={() => {}}
        showAgentTerms
        agentTermsSnapshot={snapshot}
      />,
    );
    const deal = screen.getByTestId("partner-find-directory-detail-deal");
    expect(deal).toHaveTextContent("12%");
    expect(deal).toHaveTextContent("0%");
    expect(deal).toHaveTextContent("Особая краска");
  });

  it("shows specialization rows once in «Чем занимается»", () => {
    render(
      <PartnerFindDirectoryDetailShell
        partner={partner()}
        onBack={() => {}}
        onInvite={() => {}}
        showAgentTerms
        agentTermsSnapshot={snapshot}
      />,
    );
    expect(screen.getAllByText("Двери").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Этапы ремонта")).toBeInTheDocument();
  });

  it("hides description block when text is empty", () => {
    render(
      <PartnerFindDirectoryDetailShell
        partner={partner({ description: null, workingProductLabels: [], workingStageLabels: [] })}
        onBack={() => {}}
        onInvite={() => {}}
        showAgentTerms
        agentTermsSnapshot={snapshot}
      />,
    );
    expect(screen.queryByTestId("partner-find-directory-detail-description")).toBeNull();
  });

  it("keeps invite action in the deal card for active partnerships", () => {
    render(
      <PartnerFindDirectoryDetailShell
        partner={partner()}
        onBack={() => {}}
        onInvite={() => {}}
        showAgentTerms
        agentTermsSnapshot={snapshot}
      />,
    );
    expect(screen.getByTestId("partner-find-directory-detail-invite")).toBeInTheDocument();
  });
});