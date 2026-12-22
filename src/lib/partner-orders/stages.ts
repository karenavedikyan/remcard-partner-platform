import type { CabinetVariant } from "@/lib/cabinet-variants/types";
import { CABINET_VARIANTS } from "@/lib/cabinet-variants/variants";
import type { PartnerOrderVariantId, PartnerOrderWire } from "@/lib/partner-orders/types";

export function stageCountForVariant(variantId: PartnerOrderVariantId): number {
  return CABINET_VARIANTS[variantId].path.length;
}

export function lastStageIndex(variantId: PartnerOrderVariantId): number {
  return stageCountForVariant(variantId) - 1;
}

export function canAdvanceStage(order: Pick<PartnerOrderWire, "stageIndex" | "closedAt" | "variantId">): boolean {
  if (order.closedAt) return false;
  return order.stageIndex < lastStageIndex(order.variantId);
}

export function canRetreatStage(order: Pick<PartnerOrderWire, "stageIndex" | "closedAt">): boolean {
  if (order.closedAt) return false;
  return order.stageIndex > 0;
}

export type PartnerOrderStepState = "done" | "current" | "upcoming";

export function stepState(order: PartnerOrderWire, index: number): PartnerOrderStepState {
  if (order.closedAt != null || index < order.stageIndex) return "done";
  if (index === order.stageIndex) return "current";
  return "upcoming";
}

export function stepPathLabel(variantId: PartnerOrderVariantId, index: number): string {
  return CABINET_VARIANTS[variantId].path[index] ?? "";
}

export function currentTodoLabel(order: PartnerOrderWire): string {
  const variant = CABINET_VARIANTS[order.variantId];
  return variant.todo?.[order.stageIndex] ?? variant.path[order.stageIndex] ?? "";
}

export function waitHint(order: PartnerOrderWire): string | null {
  if (!order.waitingCustomer) return null;
  const variant = CABINET_VARIANTS[order.variantId];
  const hint = variant.wait?.[order.stageIndex];
  return hint ?? null;
}

export function doneLabel(variantId: PartnerOrderVariantId, index: number): string {
  const variant = CABINET_VARIANTS[variantId];
  return variant.done?.[index] ?? variant.path[index] ?? "";
}

export type PartnerOrderNextFoot = {
  /** Текст строки «Дальше» (с префиксом или статус ожидания). */
  line: string;
  /** Есть действие продвижения шага (как кнопка в карточке прототипа). */
  actionable: boolean;
};

/** Подпись нижней строки карточки заказа в списке и на главной. */
export function partnerOrderNextFoot(order: PartnerOrderWire, variant: CabinetVariant): PartnerOrderNextFoot {
  if (order.closedAt) {
    return { line: "Закрыт", actionable: false };
  }
  if (order.waitingCustomer) {
    const wait = waitHint(order);
    return { line: wait ?? "Ждём ответа", actionable: false };
  }
  if (!canAdvanceStage(order)) {
    return { line: "Закрыт", actionable: false };
  }
  const raw = partnerOrderNextActionLabel(order, variant);
  return { line: formatPartnerOrderNextLine(raw), actionable: true };
}

/** Строка «Дальше: …»; аббревиатуры вроде «КП» не понижаем. */
export function formatPartnerOrderNextLine(action: string): string {
  if (!action) return "Дальше: следующий шаг";
  const tail = lowerFirstLetterUnlessAbbreviation(action);
  return `Дальше: ${tail}`;
}

function lowerFirstLetterUnlessAbbreviation(text: string): string {
  if (text.length < 2) return text.toLowerCase();
  const second = text.charAt(1);
  if (second === second.toUpperCase() && second !== second.toLowerCase()) {
    return text;
  }
  return `${text.charAt(0).toLowerCase()}${text.slice(1)}`;
}

/** Действие, которое предстоит на текущем шаге (todo), иначе — следующий этап пути. */
export function partnerOrderNextActionLabel(order: PartnerOrderWire, variant: CabinetVariant): string {
  const todo = variant.todo?.[order.stageIndex];
  if (todo) return todo;
  return variant.path[order.stageIndex + 1] ?? variant.path[order.stageIndex] ?? "";
}