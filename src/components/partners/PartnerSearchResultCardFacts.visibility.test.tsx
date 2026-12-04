import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { PartnerSearchResultCardFacts } from "./PartnerSearchResultCardFacts";
import {
  readPartnerCertificateProgramForSearchCard,
  resetPartnerSearchInlineTermsCache,
} from "./partnerSearchResultInlineTerms";

vi.mock("./partnerSearchResultInlineTerms", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./partnerSearchResultInlineTerms")>();
  return {
    ...actual,
    readPartnerCertificateProgramForSearchCard: vi.fn(),
  };
});

const readMock = vi.mocked(readPartnerCertificateProgramForSearchCard);

describe("PartnerSearchResultCardFacts visibility (certificate program summary)", () => {
  beforeEach(() => {
    resetPartnerSearchInlineTermsCache();
    readMock.mockReset();
  });

  it("shows discount cell for agent-financial when summary errors", async () => {
    readMock.mockResolvedValue({ status: "error", message: "Ошибка" });
    render(
      <PartnerSearchResultCardFacts
        partnerUserId="p-agent"
        variant="agent-financial"
        showDiscountCell
        showCertificateCell
        agentOnRequestOnly={false}
      />,
    );
    await waitFor(() =>
      expect(screen.getByTestId("agent-partner-search-result-terms")).toHaveTextContent(
        "Нет данных",
      ),
    );
  });

  it("hides discount cell for public-certificate viewer when summary errors but keeps certificate row", async () => {
    readMock.mockResolvedValue({ status: "error", message: "Ошибка" });
    render(
      <PartnerSearchResultCardFacts
        partnerUserId="p-store"
        variant="public-certificate"
        showDiscountCell
        showCertificateCell
        agentOnRequestOnly={false}
      />,
    );
    await waitFor(() => expect(readMock).toHaveBeenCalled());
    const terms = screen.getByTestId("agent-partner-search-result-terms");
    expect(terms).not.toHaveTextContent("Скидка + бонус");
    expect(terms).toHaveTextContent("Сертификат");
  });

  it("shows discount and certificate when summary loads for public-certificate viewer", async () => {
    readMock.mockResolvedValue({
      status: "loaded",
      items: [{ category: "a", categoryLabel: "Свет", poolPercent: 11 }],
      policy: { validityDays: 30, purchaseLimit: 1 },
    });
    render(
      <PartnerSearchResultCardFacts
        partnerUserId="p-store"
        variant="public-certificate"
        showDiscountCell
        showCertificateCell
        agentOnRequestOnly={false}
      />,
    );
    await waitFor(() => {
      const terms = screen.getByTestId("agent-partner-search-result-terms");
      expect(terms).toHaveTextContent("11%");
      expect(terms).toHaveTextContent("30 дней");
    });
  });
});