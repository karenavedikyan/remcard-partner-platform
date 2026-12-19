/** Сборка и скачивание PDF листа КП в браузере (тот же DOM/CSS, что при печати в #rt-print). */

import {
  computeOfferPdfSliceBounds,
  measureOfferPdfAvoidBlocks,
  offerPdfPageCountFromSliceBounds,
} from "@/lib/repair-projects/offer-pdf-slices";
import {
  inlineRepairOfferLogos,
  revokeInlinedRepairOfferLogos,
} from "@/lib/repair-projects/offer-logo-pdf";

const A4_WIDTH_MM = 210;
const A4_HEIGHT_MM = 297;
/** Как @page{margin:11mm 13mm} в repair-projects.global.css для #rt-print */
const PAGE_MARGIN_V_MM = 11;
const PAGE_MARGIN_H_MM = 13;
const PAGE_CONTENT_HEIGHT_MM = A4_HEIGHT_MM - PAGE_MARGIN_V_MM * 2;
const PAGE_CONTENT_WIDTH_MM = A4_WIDTH_MM - PAGE_MARGIN_H_MM * 2;
const CANVAS_SCALE = 2;

const INVALID_FILENAME_CHARS = /[\\/:*?"<>|]/g;
const KP_PREFIX = /^кп-/i;

/** Элемент листа КП: article.rt-kp внутри хоста или сам лист. */
export function pickOfferSheetElement(root: HTMLElement | null): HTMLElement | null {
  if (!root) return null;
  if (root.classList.contains("rt-kp")) return root;
  return root.querySelector("article.rt-kp");
}

/** Имя файла: <номер>.pdf; префикс «КП-» только если его ещё нет в номере. */
export function offerPdfDownloadFilename(sheetNumber: string): string {
  const num = sheetNumber.trim().replace(INVALID_FILENAME_CHARS, "-").replace(/\s+/g, " ");
  const base = num || "без-номера";
  const normalized = KP_PREFIX.test(base) ? base : `КП-${base}`;
  return `${normalized}.pdf`;
}

function ensurePrintRoot(): HTMLElement {
  let box = document.getElementById("rt-print");
  if (!box) {
    box = document.createElement("div");
    box.id = "rt-print";
    document.body.append(box);
  }
  return box;
}

function mountOfferForCapture(sheetEl: HTMLElement): () => void {
  const box = ensurePrintRoot();
  const clone = sheetEl.cloneNode(true) as HTMLElement;
  box.innerHTML = "";
  box.append(clone);
  box.style.width = `${A4_WIDTH_MM}mm`;
  box.style.background = "#fff";
  document.documentElement.classList.add("rt-printing", "rt-offer-pdf-capture");
  return () => {
    document.documentElement.classList.remove("rt-printing", "rt-offer-pdf-capture");
    box.innerHTML = "";
    box.style.width = "";
    box.style.background = "";
  };
}

/** @deprecated используйте offerPdfPageCountFromSliceBounds; оставлено для старых тестов высоты. */
export function offerPdfPageCountForCanvas(canvas: { width: number; height: number }): number {
  const imgHeightMm = (canvas.height * PAGE_CONTENT_WIDTH_MM) / canvas.width;
  return Math.max(1, Math.ceil(imgHeightMm / PAGE_CONTENT_HEIGHT_MM));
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

/**
 * Строит PDF А4 из листа КП.
 * Текст растровый (html2canvas @2×): векторный вывод из сложной вёрстки КП в браузере недоступен.
 */
export async function buildOfferSheetPdfBlob(source: HTMLElement | null): Promise<Blob> {
  if (typeof document === "undefined") {
    throw new Error("PDF доступен только в браузере");
  }
  const sheetEl = pickOfferSheetElement(source);
  if (!sheetEl) throw new Error("Лист КП не найден");

  const cleanup = mountOfferForCapture(sheetEl);
  let captureTarget: HTMLElement | null = null;
  try {
    await document.fonts.ready;
    captureTarget = document.querySelector("#rt-print .rt-kp") as HTMLElement | null;
    if (!captureTarget) throw new Error("Лист КП не найден");

    await inlineRepairOfferLogos(captureTarget);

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
    if (captureTarget) revokeInlinedRepairOfferLogos(captureTarget);
    cleanup();
  }
}

/** Скачивание PDF (blob → ссылка, как у сертификатов). */
export async function downloadOfferSheetPdf(
  source: HTMLElement | null,
  sheetNumber: string,
): Promise<void> {
  const blob = await buildOfferSheetPdfBlob(source);
  const filename = offerPdfDownloadFilename(sheetNumber);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}