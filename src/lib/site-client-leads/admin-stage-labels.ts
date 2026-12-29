/**
 * Русские названия этапов заявки с сайта — как remcard-navigator `adminStageLabels.ts`.
 */
const STAGE_LABELS_CANONICAL: Record<string, string> = {
  planning: "Планирование",
  rough: "Черновые работы",
  engineering: "Инженерные",
  finishing: "Чистовая отделка",
  furniture: "Мебель и декор",
  full: "Полный ремонт",
};

/** Одна часть кода этапа (регистр не важен); неизвестное значение без изменений. */
export function siteAdminStagePartLabel(part: string): string {
  const trimmed = part.trim();
  if (!trimmed) return "";
  const mapped = STAGE_LABELS_CANONICAL[trimmed.toLowerCase()];
  return mapped ?? trimmed;
}