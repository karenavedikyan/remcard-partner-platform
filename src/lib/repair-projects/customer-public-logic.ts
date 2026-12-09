import type {
  PublicRepairProjectSheet,
  PublicRepairProjectSheetExtra,
  PublicRepairProjectSheetStage,
} from "@/lib/repair-projects/customer-types";

export function publicStageAwaitingCustomer(
  sheet: PublicRepairProjectSheet,
): PublicRepairProjectSheetStage | undefined {
  return sheet.stages.find((st) => st.status === "review" && st.reviewTarget === "customer");
}

export type PublicPendingExtra = PublicRepairProjectSheetExtra & {
  stageId: string;
  stageName: string;
};

/** Доп. работы в статусе sent — ждут первого ответа заказчика. */
export function publicPendingExtras(sheet: PublicRepairProjectSheet): PublicPendingExtra[] {
  const out: PublicPendingExtra[] = [];
  for (const st of sheet.stages) {
    for (const extra of st.extras) {
      if (extra.status === "sent") {
        out.push({ ...extra, stageId: st.id, stageName: st.name });
      }
    }
  }
  return out;
}