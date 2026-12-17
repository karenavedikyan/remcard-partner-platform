import { offerStatusListPhrase } from "@/lib/repair-projects/offer-ui";
import type { RepairProjectDraftListItem } from "@/lib/repair-projects/types";

const STEP_LABELS = ["Объект", "Расчёт", "Мои этапы", "Заказчик"];

export function draftStepLabel(step: number): string {
  const idx = Math.max(0, Math.min(3, step - 1));
  return STEP_LABELS[idx] ?? STEP_LABELS[0]!;
}

export function draftRowOfferSuffix(draft: Pick<
  RepairProjectDraftListItem,
  "offerNumber" | "offerStatus" | "offerId"
>): string {
  if (!draft.offerNumber?.trim()) return "";
  const phrase = offerStatusListPhrase(draft.offerStatus);
  if (phrase) return ` · КП № ${draft.offerNumber}, ${phrase}`;
  return ` · КП № ${draft.offerNumber}`;
}

export function draftRowWorkerLinksSuffix(count: number | undefined): string {
  if (!count || count < 1) return "";
  return ` · ссылки мастерам: ${count}`;
}

/** Текстовая часть строки черновика без «Черновик:» и без кнопок. */
export function draftRowBodyText(draft: RepairProjectDraftListItem): string {
  return `не завершён${draftRowOfferSuffix(draft)}${draftRowWorkerLinksSuffix(draft.workerLinks)}. Продолжите с шага «${draftStepLabel(draft.wizard.step)}».`;
}