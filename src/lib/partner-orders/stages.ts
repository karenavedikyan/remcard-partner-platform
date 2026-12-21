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