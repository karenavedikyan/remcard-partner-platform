/** Разбиение листа КП на страницы A4 без разрыва внутри блоков (как break-inside: avoid при печати). */

export type OfferPdfRect = { top: number; bottom: number };

export const OFFER_PDF_AVOID_BREAK_SELECTORS = [
  ".rt-kp-head",
  ".rt-kp-exec",
  ".rt-kp-hero",
  ".rt-kp-table tr",
  ".rt-kp-two",
  ".rt-kp-note",
  ".rt-kp-rc",
  ".rt-kp-fine",
  ".rt-kp-foot",
] as const;

export function measureOfferPdfAvoidBlocks(sheet: HTMLElement): OfferPdfRect[] {
  const sheetTop = sheet.getBoundingClientRect().top;
  const blocks: OfferPdfRect[] = [];
  for (const selector of OFFER_PDF_AVOID_BREAK_SELECTORS) {
    sheet.querySelectorAll(selector).forEach((el) => {
      const r = el.getBoundingClientRect();
      const top = r.top - sheetTop;
      const bottom = r.bottom - sheetTop;
      if (bottom > top + 0.5) blocks.push({ top, bottom });
    });
  }
  return blocks.sort((a, b) => a.top - b.top);
}

/**
 * Границы срезов по высоте листа (px в координатах DOM листа), первая 0, последняя totalHeight.
 */
export function computeOfferPdfSliceBounds(
  totalHeight: number,
  pageHeight: number,
  blocks: OfferPdfRect[],
): number[] {
  if (totalHeight <= 0) return [0, 0];
  if (pageHeight <= 0) return [0, totalHeight];

  const bounds = [0];
  let start = 0;
  const eps = 0.5;

  while (start < totalHeight - eps) {
    let end = Math.min(start + pageHeight, totalHeight);
    if (end >= totalHeight - eps) {
      bounds.push(totalHeight);
      break;
    }

    for (const b of blocks) {
      if (b.bottom <= start + eps) continue;
      if (b.top >= end - eps) break;
      const cutsThrough = end > b.top + eps && end < b.bottom - eps;
      if (cutsThrough) {
        if (b.top > start + eps) {
          end = b.top;
        } else {
          end = Math.min(b.bottom, start + pageHeight);
        }
        break;
      }
      const blockH = b.bottom - b.top;
      const spaceLeft = end - b.top;
      if (
        b.top > start + eps &&
        blockH <= pageHeight + eps &&
        blockH > spaceLeft + eps
      ) {
        end = b.top;
        break;
      }
    }

    if (end <= start + eps) {
      end = Math.min(start + pageHeight, totalHeight);
    }
    bounds.push(end);
    start = end;
  }

  if (bounds.at(-1)! < totalHeight - eps) bounds.push(totalHeight);
  return mergeTinyTailSlice(bounds, pageHeight);
}

/** Убирает «хвост» последней страницы — узкую полоску с обрезанной строкой. */
function mergeTinyTailSlice(bounds: number[], pageHeight: number, minRatio = 0.18): number[] {
  if (bounds.length < 3) return bounds;
  const lastH = bounds[bounds.length - 1]! - bounds[bounds.length - 2]!;
  if (lastH < pageHeight * minRatio) {
    return [...bounds.slice(0, -2), bounds[bounds.length - 1]!];
  }
  return bounds;
}

export function offerPdfPageCountFromSliceBounds(bounds: number[]): number {
  return Math.max(1, bounds.length - 1);
}