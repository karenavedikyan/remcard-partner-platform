/** Фикстуры только в test или при NEXT_PUBLIC_PARTNER_TRIM_FIXTURE=1. */
export function partnerTrimUseFixtures(): boolean {
  if (process.env.NEXT_PUBLIC_PARTNER_TRIM_FIXTURE === "1") return true;
  if (process.env.NEXT_PUBLIC_PARTNER_TRIM_FIXTURE === "0") return false;
  return process.env.NODE_ENV === "test";
}

export const TRIM_KITS_LIST_PATH = "/api/pro/organization/partner-products/trim-kits";

export function trimKitDetailPath(id: string): string {
  return `${TRIM_KITS_LIST_PATH}/${encodeURIComponent(id)}`;
}