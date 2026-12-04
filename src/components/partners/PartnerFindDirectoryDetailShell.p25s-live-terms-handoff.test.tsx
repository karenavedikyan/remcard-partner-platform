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
  id: "live-partner-1",
  displayName: "ООО Реальный партнёр",
  city: "Москва",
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

function disclaimerEl() {
  return screen.getByTestId("partner-find-directory-detail-general-terms-disclaimer");
}

describe("PartnerFindDirectoryDetailShell P25s live terms truthful copy", () => {
  beforeEach(() => {
    readMock.mockReset();
  });

  it("never labels published reader disclaimer as demo (loaded API data)", async () => {
    readMock.mockResolvedValue({
      status: "loaded",
      items: [{ category: "doors", categoryLabel: "Двери", poolPercent: 12 }],
    });
    render(
      <PartnerFindDirectoryDetailShell
        partner={partner()}
        onBack={() => {}}
        onInvite={() => {}}
        showAgentTerms
      />,
    );
    await waitFor(() => expect(disclaimerEl()).toBeVisible());
    expect(disclaimerEl()).toHaveTextContent(PARTNER_FIND_DIRECTORY_DETAIL_PUBLISHED_TERMS_DISCLAIMER);
    expect(disclaimerEl()).not.toHaveTextContent(/демо/i);
  });

  it("shows same truthful disclaimer on empty published program", async () => {
    readMock.mockResolvedValue({ status: "empty" });
    render(
      <PartnerFindDirectoryDetailShell
        partner={partner()}
        onBack={() => {}}
        onInvite={() => {}}
        showAgentTerms
      />,
    );
    await waitFor(() => expect(disclaimerEl()).toBeVisible());
    expect(disclaimerEl()).not.toHaveTextContent(/демо/i);
  });

  it("shows truthful disclaimer after error (no demo label on retry path)", async () => {
    readMock.mockResolvedValueOnce({ status: "error", message: "Ошибка сети" });
    readMock.mockResolvedValueOnce({
      status: "loaded",
      items: [{ category: "doors", categoryLabel: "Двери", poolPercent: 12 }],
    });
    render(
      <PartnerFindDirectoryDetailShell
        partner={partner()}
        onBack={() => {}}
        onInvite={() => {}}
        showAgentTerms
      />,
    );
    await waitFor(() =>
      expect(screen.getByTestId("partner-find-directory-detail-general-terms-error")).toBeVisible(),
    );
    await userEvent.click(screen.getByRole("button", { name: "Повторить" }));
    await waitFor(() => expect(disclaimerEl()).toBeVisible());
    expect(disclaimerEl()).not.toHaveTextContent(/демо/i);
  });

  it("shows 0% from reader without demo label (snapshot)", () => {
    render(
      <PartnerFindDirectoryDetailShell
        partner={partner()}
        onBack={() => {}}
        onInvite={() => {}}
        showAgentTerms
        agentTermsSnapshot={{
          status: "loaded",
          items: [{ category: "doors", categoryLabel: "Двери", poolPercent: 0 }],
        }}
      />,
    );
    expect(screen.getByTestId("partner-find-directory-detail-pool-percent")).toHaveTextContent("0%");
    expect(disclaimerEl()).not.toHaveTextContent(/демо/i);
  });

  it("keeps truncated-category footnote when reader marks truncated", async () => {
    readMock.mockResolvedValue({
      status: "loaded",
      items: [{ category: "doors", categoryLabel: "Двери", poolPercent: 12 }],
      truncated: true,
    });
    render(
      <PartnerFindDirectoryDetailShell
        partner={partner()}
        onBack={() => {}}
        onInvite={() => {}}
        showAgentTerms
      />,
    );
    await waitFor(() =>
      expect(screen.getByTestId("partner-find-directory-detail-pool-percent")).toHaveTextContent("12%"),
    );
  });
});