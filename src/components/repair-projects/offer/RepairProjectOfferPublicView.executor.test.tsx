import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RepairProjectOfferPublicView } from "@/components/repair-projects/offer/RepairProjectOfferPublicView";
import type { PublicRepairOfferSheet } from "@/lib/repair-projects/offer-public-types";
import publicFixture from "@/lib/repair-projects/fixtures/offer-kp-fit-public.snapshot.json";

const fetchPublicRepairOffer = vi.fn();

vi.mock("@/lib/repair-projects/offer-public-api", () => ({
  fetchPublicRepairOffer: (...args: unknown[]) => fetchPublicRepairOffer(...args),
  postPublicRepairOfferAnswer: vi.fn(),
}));

vi.mock("@/lib/repair-projects/offer-pdf", () => ({
  downloadOfferSheetPdf: vi.fn(),
  offerPdfDownloadFilename: (n: string) => `КП-${n}.pdf`,
  pickOfferSheetElement: () => null,
}));

vi.mock("@/lib/repair-projects/useOfferPdfDownload", () => ({
  useOfferPdfDownload: () => ({ pdfLoading: false, pdfError: "", downloadOfferPdf: vi.fn() }),
}));

describe("RepairProjectOfferPublicView executorName", () => {
  beforeEach(() => {
    fetchPublicRepairOffer.mockResolvedValue({
      sheet: {
        ...publicFixture.sheet,
        executorName: "ООО Публичное имя",
        status: "sent",
        publicToken: "t".repeat(64),
      } as PublicRepairOfferSheet,
    });
  });

  it("shows executorName in intro and on sheet", async () => {
    render(<RepairProjectOfferPublicView token="token-e2e" />);
    await waitFor(() => expect(screen.getByTestId("kp-public")).toBeTruthy());
    expect(screen.getByTestId("rt-kp-exec").textContent).toContain("ООО Публичное имя");
    expect(
      screen.getByTestId("kp-public").textContent?.includes("ООО Публичное имя"),
    ).toBe(true);
  });
});