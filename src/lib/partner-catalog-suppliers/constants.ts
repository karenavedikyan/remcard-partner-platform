export const BATCH_LIMIT = 200;

export const DEFAULT_MARKUP_PCT = 35;

/** Фикстуры только в test или при NEXT_PUBLIC_PARTNER_SUPPLIERS_FIXTURE=1. */
export function partnerSuppliersUseFixtures(): boolean {
  if (process.env.NEXT_PUBLIC_PARTNER_SUPPLIERS_FIXTURE === "1") return true;
  if (process.env.NEXT_PUBLIC_PARTNER_SUPPLIERS_FIXTURE === "0") return false;
  return process.env.NODE_ENV === "test";
}