import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi, beforeEach } from "vitest";
import {
  PARTNER_FIND_DIRECTORY_DETAIL_PUBLISHED_TERMS_DISCLAIMER,
  PartnerFindDirectoryDetailShell,
} from "./PartnerFindDirectoryDetailShell";
import type { PartnerSearchResult } from "@/lib/types";
import * as inlineTerms from "./partnerSearchResultInlineTerms";

vi.mock("./partnerSearchResultInlineTerms", async (importOriginal) => {
  const actual = await importOriginal<typeof inlineTerms>();
  return {
    ...actual,
    readPartnerCertificateProgramForSearchCard: vi.fn(),
  };
});

const readMock = vi.mocked(inlineTerms.readPartnerCertificateProgramForSearchCard);

const partner = (overrides: Partial<PartnerSearchResult> = {}): PartnerSearchResult => ({
  id: "frozen-demo-light-open",
  displayName: "Студия света",
  city: "Краснодар",
  photoUrl: null,
  description: null,
  specializations: [],
  badges: [],
  storeCategories: [],
  branches: [],
  rating: null,
  ratingCount: 0,
  partnershipStatus: null,
  partnerType: "STORE",
  partnerTypeLabel: "Магазин",
  ...overrides,
});

describe("PartnerFindDirectoryDetailShell P25r deal card geometry", () => {
  beforeEach(() => {
    readMock.mockReset();
  });

  it("shows disclaimer in the deal card when agent terms load", async () => {
    readMock.mockResolvedValue({
      status: "loaded",
      items: [{ category: "topic-light", categoryLabel: "Освещение", poolPercent: 10 }],
    });
    render(
      <PartnerFindDirectoryDetailShell
        partner={partner()}
        onBack={() => {}}
        onInvite={() => {}}
        showAgentTerms
      />,
    );
    await waitFor(() => {
      expect(screen.getByTestId("partner-find-directory-detail-general-terms-disclaimer")).toBeVisible();
    });
    expect(
      screen.getByTestId("partner-find-directory-detail-general-terms-disclaimer"),
    ).toHaveTextContent(PARTNER_FIND_DIRECTORY_DETAIL_PUBLISHED_TERMS_DISCLAIMER.slice(0, 24));
  });

  it("shows category row when multiple agent term categories are loaded", async () => {
    readMock.mockResolvedValue({
      status: "loaded",
      items: [
        { category: "topic-light", categoryLabel: "Освещение", poolPercent: 10 },
        { category: "doors", categoryLabel: "Двери", poolPercent: 8 },
      ],
    });
    render(
      <PartnerFindDirectoryDetailShell
        partner={partner()}
        onBack={() => {}}
        onInvite={() => {}}
        showAgentTerms
      />,
    );
    await waitFor(() => {
      expect(screen.getByText("Освещение")).toBeInTheDocument();
      expect(screen.getByText("Двери")).toBeInTheDocument();
    });
  });

  it("shows По запросу pool headline when reader returns empty program", async () => {
    readMock.mockResolvedValue({ status: "empty" });
    render(
      <PartnerFindDirectoryDetailShell
        partner={partner()}
        onBack={() => {}}
        onInvite={() => {}}
        showAgentTerms
      />,
    );
    await waitFor(() => {
      expect(screen.getByTestId("partner-find-directory-detail-pool-percent")).toHaveTextContent(
        "По запросу",
      );
    });
  });

  it("shows empty-program copy path when snapshot is empty", () => {
    render(
      <PartnerFindDirectoryDetailShell
        partner={partner()}
        onBack={() => {}}
        onInvite={() => {}}
        showAgentTerms
        agentTermsSnapshot={{ status: "empty" }}
      />,
    );
    expect(screen.getByTestId("partner-find-directory-detail-pool-percent")).toHaveTextContent(
      "По запросу",
    );
  });
});