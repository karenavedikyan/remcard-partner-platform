const REPAIR_OFFER_LOGO_PATH = /^\/api\/files\/repair-offer-logos\/([^/?#]+)$/;

/** Путь API файла логотипа КП (для BFF /api/remcard…), независимо от домена в абсолютном URL. */
export function repairOfferLogoApiPath(logoUrl: string): string | null {
  try {
    const { pathname } = new URL(logoUrl);
    const match = pathname.match(REPAIR_OFFER_LOGO_PATH);
    if (!match) return null;
    return `/api/files/repair-offer-logos/${match[1]}`;
  } catch {
    return null;
  }
}

function isEmbeddedImageSrc(src: string): boolean {
  return src.startsWith("data:") || src.startsWith("blob:");
}

const LOGO_PDF_ERROR = "Не удалось загрузить логотип для PDF";

/**
 * Заменяет внешние URL логотипа на blob: через same-origin BFF (307/S3 без CORS не читаются html2canvas).
 */
export async function inlineRepairOfferLogos(sheetRoot: HTMLElement): Promise<void> {
  const imgs = sheetRoot.querySelectorAll<HTMLImageElement>(".rt-kp-logo.is-file img");
  const revoke: string[] = [];
  for (const img of imgs) {
    const src = (img.currentSrc || img.getAttribute("src") || "").trim();
    if (!src || isEmbeddedImageSrc(src)) continue;
    const apiPath = repairOfferLogoApiPath(src);
    if (!apiPath) throw new Error(LOGO_PDF_ERROR);
    const res = await fetch(`/api/remcard${apiPath}`, {
      credentials: "include",
      cache: "no-store",
    });
    if (!res.ok) throw new Error(LOGO_PDF_ERROR);
    const blob = await res.blob();
    if (!blob.type.startsWith("image/")) throw new Error(LOGO_PDF_ERROR);
    const blobUrl = URL.createObjectURL(blob);
    revoke.push(blobUrl);
    img.src = blobUrl;
    await img.decode().catch(() => undefined);
  }
  if (revoke.length) {
    sheetRoot.dataset.offerPdfLogoBlobs = revoke.join("\n");
  }
}

export function revokeInlinedRepairOfferLogos(sheetRoot: HTMLElement): void {
  const raw = sheetRoot.dataset.offerPdfLogoBlobs;
  if (!raw) return;
  for (const url of raw.split("\n")) {
    if (url) URL.revokeObjectURL(url);
  }
  delete sheetRoot.dataset.offerPdfLogoBlobs;
}

export { LOGO_PDF_ERROR };