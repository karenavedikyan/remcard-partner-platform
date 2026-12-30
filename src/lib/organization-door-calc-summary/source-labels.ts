/** Эталон partner/calc-hub.js — `SRC`. */
export const DOOR_CALC_SUMMARY_SOURCE_LABELS: Record<string, string> = {
  site: "Сайт",
  master: "Мастер",
  cert: "Сертификат",
  manual: "Вручную",
  none: "Без обращения",
};

export const DOOR_CALC_SUMMARY_SOURCE_ORDER = [
  "site",
  "master",
  "cert",
  "manual",
  "none",
] as const;

export function doorCalcSummarySourceLabel(sourceId: string): string {
  return DOOR_CALC_SUMMARY_SOURCE_LABELS[sourceId] ?? sourceId;
}