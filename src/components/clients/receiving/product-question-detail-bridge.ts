import {
  mapReceivingAppealDetailFieldsFromWire,
  mapReceivingHistoryFromWire,
  type ReceivingAppealDetailWire,
} from "@/lib/clients-parity/receiving-appeals-api";
import {
  isProductQuestionOrigin,
  parseProductQuestionWire,
  type ProductQuestionWire,
} from "@/lib/clients-parity/product-question-contract";
import type { ReceivingAppealHistoryEntry } from "./ReceivingAppealHistory";

export type ProductQuestionDetailModel = {
  appealId: string;
  clientName: string;
  productQuestion: ProductQuestionWire;
  history: ReceivingAppealHistoryEntry[];
  revision: number;
  canAnswer: boolean;
};

export function productQuestionDetailFromWire(
  wire: ReceivingAppealDetailWire,
  opts?: { readOnly?: boolean },
): ProductQuestionDetailModel | null {
  const appeal = wire.appeal;
  const origin = appeal.originKind ?? appeal.sourceKey;
  if (!isProductQuestionOrigin(origin, appeal.sourceKey)) return null;
  const pq =
    parseProductQuestionWire((appeal as { productQuestion?: unknown }).productQuestion) ??
    parseProductQuestionWire({
      status: "new",
      productTitle: appeal.interest?.trim() || "Товар",
      productPublicUrl: "https://remcard.ru/",
      summary: appeal.interest?.trim() || "—",
      thread: [],
    });
  if (!pq) return null;
  const base = mapReceivingAppealDetailFieldsFromWire(appeal);
  const readOnly = opts?.readOnly === true || wire.readOnly === true;
  const caps = wire.capabilities;
  const canManage = caps ? caps.canManageLeads : !readOnly;
  return {
    appealId: base.id,
    clientName: base.clientName,
    productQuestion: pq,
    history: mapReceivingHistoryFromWire(wire.history ?? []),
    revision: typeof wire.revision === "number" ? wire.revision : Number(wire.revision) || 0,
    canAnswer: canManage && !readOnly,
  };
}