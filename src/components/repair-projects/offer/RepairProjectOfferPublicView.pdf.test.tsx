import userEvent from "@testing-library/user-event";
import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RepairProjectOfferPublicView } from "@/components/repair-projects/offer/RepairProjectOfferPublicView";
import type { PublicRepairOfferSheet } from "@/lib/repair-projects/offer-public-types";
import publicFixture from "@/lib/repair-projects/fixtures/offer-kp-fit-public.snapshot.json";

const fetchPublicRepairOffer = vi.fn();
const downloadOfferSheetPdf = vi.fn();

vi.mock("@/lib/repair-projects/offer-public-api", () => ({
  fetchPublicRepairOffer: (...args: unknown[]) => fetchPublicRepairOffer(...args),
  postPublicRepairOfferAnswer: vi.fn(),
}));

vi.mock("@/lib/repair-projects/offer-pdf", () => ({
  downloadOfferSheetPdf: (...args: unknown[]) => downloadOfferSheetPdf(...args),
  offerPdfDownloadFilename: (n: string) => `КП-${n}.pdf`,
  pickOfferSheetElement: (el: HTMLElement | null) =>
    el?.querySelector("article.rt-kp") ?? (el?.classList.contains("rt-kp") ? el : null),
}));

describe("RepairProjectOfferPublicView PDF download", () => {
  beforeEach(() => {
    downloadOfferSheetPdf.mockReset();
    downloadOfferSheetPdf.mockResolvedValue(undefined);
    fetchPublicRepairOffer.mockResolvedValue({
      sheet: publicFixture.sheet as PublicRepairOfferSheet,
    });
  });

  it("uses shared offer-pdf download instead of window.print", async () => {
    const user = userEvent.setup();
    const printSpy = vi.spyOn(window, "print").mockImplementation(() => undefined);
    render(<RepairProjectOfferPublicView token="token-e2e" />);
    await waitFor(() => expect(screen.getByTestId("kp-print")).toBeTruthy());
    await user.click(screen.getByTestId("kp-print"));
    await waitFor(() => expect(downloadOfferSheetPdf).toHaveBeenCalledTimes(1));
    const [source, number] = downloadOfferSheetPdf.mock.calls[0] as [HTMLElement, string];
    expect(source.querySelector("article.rt-kp")).toBeTruthy();
    expect(number).toBeTruthy();
    expect(printSpy).not.toHaveBeenCalled();
    printSpy.mockRestore();
  });
});