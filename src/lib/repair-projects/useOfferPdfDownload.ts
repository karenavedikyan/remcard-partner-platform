"use client";

import { useCallback, useState } from "react";
import { downloadOfferSheetPdf } from "@/lib/repair-projects/offer-pdf";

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
    } catch {
      setPdfError("Не удалось скачать PDF");
    } finally {
      setPdfLoading(false);
    }
  }, []);

  return { pdfLoading, pdfError, downloadOfferPdf, clearPdfError: () => setPdfError("") };
}