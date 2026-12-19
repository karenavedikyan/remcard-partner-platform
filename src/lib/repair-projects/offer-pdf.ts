/** Сборка и скачивание PDF листа КП в браузере (тот же DOM/CSS, что при печати в #rt-print). */

const A4_WIDTH_MM = 210;
const A4_HEIGHT_MM = 297;
/** Как @page{margin:11mm 13mm} в repair-projects.global.css для #rt-print */
const PAGE_MARGIN_V_MM = 11;
const PAGE_MARGIN_H_MM = 13;
const PAGE_CONTENT_HEIGHT_MM = A4_HEIGHT_MM - PAGE_MARGIN_V_MM * 2;
const PAGE_CONTENT_WIDTH_MM = A4_WIDTH_MM - PAGE_MARGIN_H_MM * 2;
const CANVAS_SCALE = 2;

const INVALID_FILENAME_CHARS = /[\\/:*?"<>|]/g;

/** Элемент листа КП: article.rt-kp внутри хоста или сам лист. */
export function pickOfferSheetElement(root: HTMLElement | null): HTMLElement | null {
  if (!root) return null;
  if (root.classList.contains("rt-kp")) return root;
  return root.querySelector("article.rt-kp");
}

/** Имя файла: КП-<номер>.pdf без недопустимых символов Windows. */
export function offerPdfDownloadFilename(sheetNumber: string): string {
  const num = sheetNumber.trim().replace(INVALID_FILENAME_CHARS, "-").replace(/\s+/g, " ");
  const base = num || "без-номера";
  return `КП-${base}.pdf`;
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

export function offerPdfPageCountForCanvas(canvas: { width: number; height: number }): number {
  const imgHeightMm = (canvas.height * PAGE_CONTENT_WIDTH_MM) / canvas.width;
  return Math.max(1, Math.ceil(imgHeightMm / PAGE_CONTENT_HEIGHT_MM));
}

function addCanvasToPdf(
  pdf: import("jspdf").jsPDF,
  canvas: HTMLCanvasElement,
  imgData: string,
): void {
  const imgWidthMm = PAGE_CONTENT_WIDTH_MM;
  const imgHeightMm = (canvas.height * imgWidthMm) / canvas.width;
  let offsetMm = 0;
  let pageIndex = 0;
  while (offsetMm < imgHeightMm - 0.01) {
    if (pageIndex > 0) pdf.addPage();
    pdf.addImage(
      imgData,
      "JPEG",
      PAGE_MARGIN_H_MM,
      PAGE_MARGIN_V_MM - offsetMm,
      imgWidthMm,
      imgHeightMm,
    );
    offsetMm += PAGE_CONTENT_HEIGHT_MM;
    pageIndex += 1;
  }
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
  try {
    await document.fonts.ready;
    const captureTarget = document.querySelector("#rt-print .rt-kp") as HTMLElement | null;
    if (!captureTarget) throw new Error("Лист КП не найден");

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
    const imgData = canvas.toDataURL("image/jpeg", 0.92);
    addCanvasToPdf(pdf, canvas, imgData);

    const blob = pdf.output("blob");
    if (!blob.type.includes("pdf")) {
      throw new Error("Не удалось собрать PDF");
    }
    return blob;
  } finally {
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