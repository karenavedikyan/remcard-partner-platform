import type { SettlementActParty } from "@/lib/specialist-settlements/settlement-act-types";

const moneyFmt = new Intl.NumberFormat("ru-RU", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function settlementActMoney(kopecks: number): string {
  return moneyFmt.format(kopecks / 100);
}

export function settlementActPartyReqLine(party: SettlementActParty): string {
  const parts = [
    party.inn?.trim() ? `ИНН ${party.inn.trim()}` : "",
    party.kpp?.trim() ? `КПП ${party.kpp.trim()}` : "",
  ].filter(Boolean);
  return parts.join(" · ");
}

export function settlementActDayFromIso(iso: string): string {
  const [y, m, d] = iso.split("-");
  if (!y || !m || !d) return iso;
  return `${d}.${m}.${y}`;
}

export function settlementActOurDisplayName(our: SettlementActParty): string {
  return our.name.trim() || "Сторона 1";
}

export type ActSumCells = {
  ourDt: number;
  ourKt: number;
  partnerDt: number;
  partnerKt: number;
};

/** Строка сумм: наша сторона и зеркально сторона партнёра. */
export function settlementActMirrorSums(dt: number, kt: number): ActSumCells {
  return { ourDt: dt, ourKt: kt, partnerDt: kt, partnerKt: dt };
}

/** Сальдо: положительное — дебет, отрицательное — кредит. */
export function settlementActSaldoCells(signedKopecks: number): ActSumCells {
  const v = Math.round(signedKopecks);
  return settlementActMirrorSums(v > 0 ? v : 0, v < 0 ? -v : 0);
}

export function settlementActPeriodLabel(from: string, to: string): string {
  return `${settlementActDayFromIso(from)} — ${settlementActDayFromIso(to)}`;
}

export function settlementActFileBaseName(
  partnerName: string,
  from: string,
  to: string,
): string {
  return `Акт сверки ${partnerName} ${settlementActDayFromIso(from)}-${settlementActDayFromIso(to)}`;
}

export function settlementActPdfFilename(base: string): string {
  const trimmed = base.trim().replace(/[\\/:*?"<>|]/g, "-").replace(/\s+/g, " ");
  return `${trimmed || "Акт сверки"}.pdf`;
}