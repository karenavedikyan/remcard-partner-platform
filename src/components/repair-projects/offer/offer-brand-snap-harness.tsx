/**
 * Общие моки и данные для снимков блока «От кого предложение» (RepairProjectOfferWorkspace).
 */
import type { RepairOfferLogoSource, RepairProjectOfferSheet } from "@/lib/repair-projects/offer-types";

/** 1×1 PNG — без внешних запросов. */
export const OFFER_BRAND_SNAP_LOGO_DATA_URL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAD0lEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

export function offerBrandSnapSheet(
  logoSource: RepairOfferLogoSource,
  opts?: { hasProfileLogo?: boolean },
): Partial<RepairProjectOfferSheet> {
  const hasProfileLogo =
    opts?.hasProfileLogo ?? (logoSource === "profile" || logoSource === "offer");
  return {
    executorName: "ООО «Демо Ремонт»",
    logoSource,
    hasProfileLogo,
    logoUrl:
      logoSource === null
        ? null
        : logoSource === "offer"
          ? OFFER_BRAND_SNAP_LOGO_DATA_URL
          : OFFER_BRAND_SNAP_LOGO_DATA_URL,
  };
}