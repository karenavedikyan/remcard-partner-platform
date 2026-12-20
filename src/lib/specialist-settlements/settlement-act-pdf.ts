/** PDF листа акта сверки в браузере (html2canvas + jsPDF, как у КП). */

import { settlementActPdfFilename } from "@/lib/specialist-settlements/settlement-act-format";
import {
  computeOfferPdfSliceBounds,
  measureOfferPdfAvoidBlocks,
  offerPdfPageCountFromSliceBounds,
} from "@/lib/repair-projects/offer-pdf-slices";

const A4_WIDTH_MM = 210;
const A4_HEIGHT_MM = 297;
const PAGE_MARGIN_V_MM = 0;
const PAGE_MARGIN_H_MM = 0;
const PAGE_CONTENT_HEIGHT_MM = A4_HEIGHT_MM - PAGE_MARGIN_V_MM * 2;
const PAGE_CONTENT_WIDTH_MM = A4_WIDTH_MM - PAGE_MARGIN_H_MM * 2;
const CANVAS_SCALE = 2;
const PRINT_ROOT_ID = "settlement-act-print";

export function pickSettlementActCaptureRoot(root: HTMLElement | null): HTMLElement | null {
  if (!root) return null;
  if (root.dataset.testid === "settlement-act-pages") return root;
  return root.querySelector('[data-testid="settlement-act-pages"]');
}

function ensurePrintRoot(): HTMLElement {
  let box = document.getElementById(PRINT_ROOT_ID);
  if (!box) {
    box = document.createElement("div");
    box.id = PRINT_ROOT_ID;
    document.body.append(box);
  }
  return box;
}

function mountActForCapture(source: HTMLElement): () => void {
  const box = ensurePrintRoot();
  const clone = source.cloneNode(true) as HTMLElement;
  clone.querySelectorAll("[data-pdf-skip]").forEach((node) => node.remove());
  box.innerHTML = "";
  box.append(clone);
  box.style.width = `${A4_WIDTH_MM}mm`;
  box.style.background = "#fff";
  document.documentElement.classList.add("settlement-act-pdf-capture");
  return () => {
    document.documentElement.classList.remove("settlement-act-pdf-capture");
    box.innerHTML = "";
    box.style.width = "";
    box.style.background = "";
  };
}

function cropCanvasSlice(
  source: HTMLCanvasElement,
  y: number,
  height: number,
): HTMLCanvasElement {
  const slice = document.createElement("canvas");
  slice.width = source.width;
  slice.height = height;
  const ctx = slice.getContext("2d");
  if (!ctx) throw new Error("Не удалось собрать PDF");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, slice.width, slice.height);
  ctx.drawImage(source, 0, y, source.width, height, 0, 0, source.width, height);
  return slice;
}

function addCanvasSlicesToPdf(
  pdf: import("jspdf").jsPDF,
  canvas: HTMLCanvasElement,
  captureTarget: HTMLElement,
): number {
  const sheetRect = captureTarget.getBoundingClientRect();
  const sheetHeightDom = sheetRect.height;
  const sheetWidthDom = sheetRect.width;
  const domToCanvas = canvas.height / Math.max(1, sheetHeightDom);
  const pageHeightDom = sheetWidthDom * (PAGE_CONTENT_HEIGHT_MM / PAGE_CONTENT_WIDTH_MM);
  const blocks = measureOfferPdfAvoidBlocks(captureTarget);
  const boundsDom = computeOfferPdfSliceBounds(sheetHeightDom, pageHeightDom, blocks);

  for (let i = 0; i < boundsDom.length - 1; i++) {
    const y0 = Math.round(boundsDom[i]! * domToCanvas);
    const y1 = Math.round(boundsDom[i + 1]! * domToCanvas);
    const sliceH = Math.max(1, y1 - y0);
    const sliceCanvas = cropCanvasSlice(canvas, y0, sliceH);
    const sliceHmm = (sliceCanvas.height * PAGE_CONTENT_WIDTH_MM) / sliceCanvas.width;
    if (i > 0) pdf.addPage();
    pdf.addImage(
      sliceCanvas.toDataURL("image/jpeg", 0.92),
      "JPEG",
      PAGE_MARGIN_H_MM,
      PAGE_MARGIN_V_MM,
      PAGE_CONTENT_WIDTH_MM,
      sliceHmm,
    );
  }
  return offerPdfPageCountFromSliceBounds(boundsDom);
}

export async function buildSettlementActPdfBlob(source: HTMLElement | null): Promise<Blob> {
  if (typeof document === "undefined") {
    throw new Error("PDF доступен только в браузере");
  }
  const pagesEl = pickSettlementActCaptureRoot(source);
  if (!pagesEl) throw new Error("Лист акта не найден");

  const cleanup = mountActForCapture(pagesEl);
  let captureTarget: HTMLElement | null = null;
  try {
    await document.fonts.ready;
    captureTarget = document.querySelector(
      `#${PRINT_ROOT_ID} [data-testid="settlement-act-pages"]`,
    ) as HTMLElement | null;
    if (!captureTarget) throw new Error("Лист акта не найден");

    const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
      import("html2canvas"),
      import("jspdf"),
    ]);

    const canvas = await html2canvas(captureTarget, {
      scale: CANVAS_SCALE,
      backgroundColor: "#ffffff",
      useCORS: true,
      logging: false,
      windowWidth: captureTarget.scrollWidth,
    });

    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
      compress: true,
    });
    addCanvasSlicesToPdf(pdf, canvas, captureTarget);

    const blob = pdf.output("blob");
    if (!blob.type.includes("pdf")) {
      throw new Error("Не удалось собрать PDF");
    }
    return blob;
  } finally {
    cleanup();
  }
}

export async function downloadSettlementActPdf(
  source: HTMLElement | null,
  fileBaseName: string,
): Promise<void> {
  const blob = await buildSettlementActPdfBlob(source);
  const filename = settlementActPdfFilename(fileBaseName);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}