import type { OfferPayload } from "@/lib/doorCalculator/types";

export function doorClientWhoToObj(
  who: string,
  base: { client: string; phone: string; address: string },
): { client: string; phone: string; address: string } {
  const w = who.trim();
  if (!w) return { ...base };
  if (/^[+\d][\d\s()-]{5,}$/.test(w)) {
    return { ...base, phone: w };
  }
  return { ...base, client: w };
}

/** Снимок КП для клиента: без закупки, прибыли и служебных документов. */
export function sanitizeDoorClientOfferSnapshot(payload: OfferPayload): OfferPayload {
  const {
    purchaseLines: _p,
    doc: _d,
    seller: _s,
    crewTaskExecutor: _e,
    crewTaskMeta: _m,
    crewTaskTitle: _t,
    hideMe: _h,
    quoteId: _q,
    showCustomerInDoc: _c,
    showPartnerInDoc: _r,
    ...rest
  } = payload;
  return rest;
}

export function doorClientOfferSnapshotForApi(payload: OfferPayload): OfferPayload {
  return sanitizeDoorClientOfferSnapshot(payload);
}