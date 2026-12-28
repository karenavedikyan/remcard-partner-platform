import { partnerOwnCatalogKindLabel } from "./constants";
import type { PartnerOwnCatalogUploadRow } from "./types";

export function ownCatalogUploadRowMeta(row: PartnerOwnCatalogUploadRow): string {
  const kind = row.kind?.trim();
  const color = row.color?.trim();
  const coating = row.coating?.trim();
  const metaParts: string[] = [];
  if (kind) metaParts.push(partnerOwnCatalogKindLabel(kind));
  if (color) metaParts.push(color);
  if (coating) metaParts.push(coating);
  return metaParts.join(" · ");
}

export function ownCatalogUploadSkipHint(row: PartnerOwnCatalogUploadRow): string {
  const text = row.message?.trim();
  if (!text) return "пропуск";
  return text.toLocaleLowerCase("ru");
}