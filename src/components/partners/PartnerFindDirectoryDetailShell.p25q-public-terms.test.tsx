import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { PartnerFindDirectoryDetailShell } from "./PartnerFindDirectoryDetailShell";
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

describe("PartnerFindDirectoryDetailShell P25q public terms (qt)", () => {
  beforeEach(() => {
    readMock.mockReset();
  });

  it("does not render or fetch terms when viewer cannot see program summary", () => {
    render(
      <PartnerFindDirectoryDetailShell partner={partner()} onBack={() => {}} onInvite={() => {}} />,
    );
    expect(readMock).not.toHaveBeenCalled();
    expect(screen.queryByTestId("partner-find-directory-detail-pool-percent")).toBeNull();
  });

  it("fetches and shows percent for store recommender via showPublicCertificatePolicy", async () => {
    readMock.mockResolvedValue({
      status: "loaded",
      items: [{ category: "light", categoryLabel: "Свет", poolPercent: 12 }],
      policy: { validityDays: 30, purchaseLimit: 1 },
    });
    render(
      <PartnerFindDirectoryDetailShell
        partner={partner()}
        onBack={() => {}}
        onInvite={() => {}}
        showPublicCertificatePolicy
      />,
    );
    expect(readMock).toHaveBeenCalledWith("frozen-demo-light-open", expect.any(Object));
    await waitFor(() => {
      expect(screen.getByTestId("partner-find-directory-detail-pool-percent")).toHaveTextContent(
        "12%",
      );
    });
    expect(screen.getByTestId("partner-find-directory-detail-general-terms-disclaimer")).toHaveTextContent(
      "скидку клиенту и бонус агенту",
    );
  });

  it("shows bare percent + disclaimer in the deal card via shared reader", async () => {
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
    expect(readMock).toHaveBeenCalledWith("frozen-demo-light-open", expect.any(Object));
    await waitFor(() => {
      expect(screen.getByTestId("partner-find-directory-detail-pool-percent")).toHaveTextContent(
        "10%",
      );
    });
    expect(screen.getByTestId("partner-find-directory-detail-general-terms-disclaimer")).toHaveTextContent(
      "скидку клиенту и бонус агенту",
    );
    expect(screen.getByTestId("partner-find-directory-detail-general-terms-disclaimer")).not.toHaveTextContent(
      "Демоусловия",
    );
  });

  it("uses agentTermsSnapshot without calling reader", async () => {
    readMock.mockResolvedValue({ status: "empty" });
    render(
      <PartnerFindDirectoryDetailShell
        partner={partner()}
        onBack={() => {}}
        onInvite={() => {}}
        showAgentTerms
        agentTermsSnapshot={{
          status: "loaded",
          items: [{ category: "z", categoryLabel: "Двери", poolPercent: 0 }],
        }}
      />,
    );
    expect(readMock).not.toHaveBeenCalled();
    expect(screen.getByTestId("partner-find-directory-detail-pool-percent")).toHaveTextContent("0%");
  });

  it("shows По запросу when pool percent is not a finite number", async () => {
    readMock.mockResolvedValue({
      status: "loaded",
      items: [{ category: "x", categoryLabel: "Свет", poolPercent: Number.NaN }],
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
      expect(screen.getByTestId("partner-find-directory-detail-pool-percent")).toHaveTextContent(
        "По запросу",
      ),
    );
  });

  it("retries after error state from shared reader", async () => {
    readMock.mockResolvedValueOnce({ status: "error", message: "Ошибка 500" });
    readMock.mockResolvedValueOnce({ status: "empty" });
    const user = userEvent.setup();
    render(
      <PartnerFindDirectoryDetailShell
        partner={partner()}
        onBack={() => {}}
        onInvite={() => {}}
        showAgentTerms
      />,
    );
    await waitFor(() =>
      expect(screen.getByTestId("partner-find-directory-detail-general-terms-error")).toHaveTextContent(
        "Ошибка 500",
      ),
    );
    await user.click(screen.getByRole("button", { name: "Повторить" }));
    expect(readMock).toHaveBeenCalledTimes(2);
  });
});