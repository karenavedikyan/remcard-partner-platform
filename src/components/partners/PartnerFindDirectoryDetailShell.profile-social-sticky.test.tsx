import { readFileSync } from "node:fs";
import path from "node:path";
import { render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { PartnerFindDirectoryDetailShell } from "./PartnerFindDirectoryDetailShell";
import type { PartnerPublicProfile, PartnerSearchResult } from "@/lib/types";
import * as inlineTerms from "./partnerSearchResultInlineTerms";

vi.mock("./partnerSearchResultInlineTerms", async (importOriginal) => {
  const actual = await importOriginal<typeof inlineTerms>();
  return {
    ...actual,
    readPartnerCertificateProgramForSearchCard: vi.fn(),
  };
});

const readMock = vi.mocked(inlineTerms.readPartnerCertificateProgramForSearchCard);

const profileCss = readFileSync(
  path.join(__dirname, "PartnerFindDirectoryDetailShell.module.css"),
  "utf8",
);

const partner = (overrides: Partial<PartnerSearchResult> = {}): PartnerSearchResult => ({
  id: "profile-partner-1",
  displayName: "Студия света",
  city: "Краснодар",
  photoUrl: null,
  description: null,
  specializations: [],
  badges: [],
  storeCategories: [],
  branches: [],
  rating: 4.6,
  ratingCount: 23,
  partnershipStatus: null,
  partnerType: "STORE",
  partnerTypeLabel: "Магазин",
  ...overrides,
});

const profileWithSocial = (): PartnerPublicProfile => ({
  partner: partner(),
  about: null,
  workingHours: null,
  areas: [],
  legal: { form: null, innProvided: false },
  portfolio: { count: 0, items: [] },
  reviews: {
    rating: 4.6,
    count: 23,
    items: [],
  },
  recommendedBy: {
    count: 7,
    mutualCount: 2,
    mutual: [
      { id: "m1", name: "Дом материалов" },
      { id: "m2", name: "Мастерская интерьера" },
    ],
  },
});

describe("PartnerFindDirectoryDetailShell profile social layout", () => {
  it("declares column layout for score meta and recommendation lines", () => {
    expect(profileCss).toMatch(/\.scoreMeta\s*\{[^}]*flex-direction:\s*column;/s);
    expect(profileCss).toMatch(/\.scoreMeta\s*\{[^}]*gap:\s*6px;/s);
    expect(profileCss).toMatch(/\.recsInner\s*\{[^}]*flex-direction:\s*column;/s);
    expect(profileCss).toMatch(/\.recsInner\s*\{[^}]*gap:\s*3px;/s);
    expect(profileCss).toMatch(/\.recsInner\s*>\s*\.mutual\s*\{[^}]*display:\s*block;/s);
  });

  it("stacks score stars and review count on separate lines", () => {
    render(
      <PartnerFindDirectoryDetailShell
        partner={partner()}
        onBack={() => {}}
        onInvite={() => {}}
        profile={profileWithSocial()}
        profileLoadState="loaded"
      />,
    );
    const meta = screen.getByTestId("partner-find-directory-detail-score-meta");
    expect(meta.className).toContain("scoreMeta");
    expect(meta.children).toHaveLength(2);
    expect(within(meta).getByText("★★★★★").tagName).toBe("SPAN");
    expect(within(meta).getByText(/23 отзыва клиентов/).tagName).toBe("SPAN");
  });

  it("stacks recommendation headline, names and mutual line vertically", () => {
    render(
      <PartnerFindDirectoryDetailShell
        partner={partner()}
        onBack={() => {}}
        onInvite={() => {}}
        profile={profileWithSocial()}
        profileLoadState="loaded"
      />,
    );
    const recs = screen.getByTestId("partner-find-directory-detail-recs");
    const inner = recs.firstElementChild as HTMLElement;
    expect(inner.className).toContain("recsInner");
    expect(inner.children).toHaveLength(3);
    expect(inner.children[0]?.tagName).toBe("B");
    expect(inner.children[1]?.textContent).toContain("Дом материалов");
    expect(inner.children[2]?.textContent).toContain("2 из них ваши партнёры");
  });
});

describe("PartnerFindDirectoryDetailShell sticky percent sync", () => {
  beforeEach(() => {
    readMock.mockReset();
  });

  it("uses deal card loaded percent without agentTermsSnapshot", async () => {
    readMock.mockResolvedValue({
      status: "loaded",
      items: [{ category: "light", categoryLabel: "Свет", poolPercent: 10 }],
    });
    render(
      <PartnerFindDirectoryDetailShell
        partner={partner()}
        onBack={() => {}}
        onInvite={() => {}}
        showPublicCertificatePolicy
      />,
    );
    await waitFor(() =>
      expect(screen.getByTestId("partner-find-directory-detail-pool-percent")).toHaveTextContent(
        "10%",
      ),
    );
    expect(screen.getByTestId("partner-find-directory-detail-sticky-percent")).toHaveTextContent(
      "10%",
    );
  });

  it("still uses snapshot as initial percent before fetch completes", () => {
    readMock.mockResolvedValue({ status: "empty" });
    render(
      <PartnerFindDirectoryDetailShell
        partner={partner()}
        onBack={() => {}}
        onInvite={() => {}}
        showAgentTerms
        agentTermsSnapshot={{
          status: "loaded",
          items: [{ category: "a", categoryLabel: "A", poolPercent: 15 }],
        }}
      />,
    );
    expect(screen.getByTestId("partner-find-directory-detail-sticky-percent")).toHaveTextContent(
      "15%",
    );
  });
});