import type {
  PublicRepairProjectSheet,
  PublicRepairProjectSheetExtra,
  PublicRepairProjectSheetStage,
} from "@/lib/repair-projects/customer-types";
import { repairProjectPublicCityLabel } from "@/lib/repair-projects/repair-project-public-city";

/** Подпись под названием проекта на /p: «Краснодар · исполнитель Игорь Волков». */
export function publicCustomerHeroSubtitle(
  sheet: PublicRepairProjectSheet,
  cityLabelById?: Readonly<Record<string, string>>,
): string {
  const parts: string[] = [];
  const city = repairProjectPublicCityLabel(
    sheet.project.city,
    sheet.project.localityName,
    cityLabelById,
  );
  if (city) parts.push(city);
  const leadName =
    sheet.lead?.name?.trim() ||
    (typeof sheet.project.leadName === "string" ? sheet.project.leadName.trim() : "");
  if (leadName) parts.push(`исполнитель ${leadName}`);
  return parts.join(" · ");
}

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
export function publicStagesDoneCount(sheet: PublicRepairProjectSheet): number {
  return sheet.stages.filter((st) => st.status === "done").length;
}

export function publicStageStepSuffix(
  st: PublicRepairProjectSheetStage,
  pending: PublicRepairProjectSheetStage | undefined,
): string {
  if (st.status === "done") return "принят";
  if (pending?.id === st.id) return "ждёт вашего ответа";
  if (st.status === "review") return "на приёмке";
  if (st.status === "active") return "в работе";
  return "";
}

export type PublicCustomerExtra = PublicRepairProjectSheetExtra & {
  stageId: string;
  stageName: string;
};

/** Доп. работы, видимые заказчику (ожидают ответа или уже с ответом). */
export function publicCustomerExtras(sheet: PublicRepairProjectSheet): PublicCustomerExtra[] {
  const out: PublicCustomerExtra[] = [];
  for (const st of sheet.stages) {
    for (const extra of st.extras) {
      if (extra.status === "sent" || extra.status === "accepted" || extra.status === "declined") {
        out.push({ ...extra, stageId: st.id, stageName: st.name });
      }
    }
  }
  return out;
}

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