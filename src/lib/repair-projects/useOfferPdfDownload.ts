"use client";

import { useCallback, useState } from "react";
import { downloadOfferSheetPdf } from "@/lib/repair-projects/offer-pdf";
import { LOGO_PDF_ERROR } from "@/lib/repair-projects/offer-logo-pdf";

type DownloadArgs = {
  source: HTMLElement | null;
  sheetNumber: string;
  beforeDownload?: () => Promise<void>;
};

export function useOfferPdfDownload() {
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState("");

  const downloadOfferPdf = useCallback(async ({ source, sheetNumber, beforeDownload }: DownloadArgs) => {
    setPdfError("");
    setPdfLoading(true);
    try {
      await beforeDownload?.();
      await downloadOfferSheetPdf(source, sheetNumber);
    } catch (caught) {
      const msg = caught instanceof Error ? caught.message : "";
      setPdfError(msg === LOGO_PDF_ERROR ? msg : "Не удалось скачать PDF");
    } finally {
      setPdfLoading(false);
    }
  }, []);

  return { pdfLoading, pdfError, downloadOfferPdf, clearPdfError: () => setPdfError("") };
}