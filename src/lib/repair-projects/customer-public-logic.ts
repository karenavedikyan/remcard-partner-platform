import type {
  PublicRepairProjectSheet,
  PublicRepairProjectSheetExtra,
  PublicRepairProjectSheetStage,
} from "@/lib/repair-projects/customer-types";
import { formatIsoDateRu, pluralRu } from "@/lib/repair-projects/format";
import { repairProjectPublicCityLabel } from "@/lib/repair-projects/repair-project-public-city";

/** Вступление на /p (как project/project.js). */
export function publicCustomerIntro(sheet: PublicRepairProjectSheet): string {
  const leadName =
    sheet.lead?.name?.trim() ||
    (typeof sheet.project.leadName === "string" ? sheet.project.leadName.trim() : "");
  const who = leadName ? `Исполнитель ${leadName}` : "Исполнитель";
  return `${who} делится с вами ходом работ. Регистрация не нужна: вы видите этапы, фото и расходы, которые он открыл для вас.`;
}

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

function publicLeadName(sheet: PublicRepairProjectSheet): string {
  return (
    sheet.lead?.name?.trim() ||
    (typeof sheet.project.leadName === "string" ? sheet.project.leadName.trim() : "")
  );
}

export function publicCustomerKpiTasks(sheet: PublicRepairProjectSheet): string {
  const kpi = sheet.customerKpi;
  if (kpi && kpi.tasksTotal > 0) {
    return `${kpi.tasksDone} из ${kpi.tasksTotal}`;
  }
  return "—";
}

export function publicCustomerKpiFinish(sheet: PublicRepairProjectSheet): string {
  const raw = sheet.customerKpi?.finishUntil?.trim();
  if (!raw) return "—";
  if (/^до\s/i.test(raw)) return raw;
  const d = formatIsoDateRu(raw.slice(0, 10));
  return d ? `до ${d}` : raw;
}

export function publicCustomerStageReviewIntro(
  sheet: PublicRepairProjectSheet,
  stage: PublicRepairProjectSheetStage,
): string {
  const lead = publicLeadName(sheet);
  const who = lead || "Исполнитель";
  const brief = stage.reviewBrief;
  if (brief?.submittedAt) {
    const date = formatIsoDateRu(brief.submittedAt.slice(0, 10)) ?? "";
    const total = brief.tasksTotal;
    const done = brief.tasksDone;
    const tasksPhrase =
      total > 0
        ? `выполнено ${done} ${pluralRu(total, "задача", "задачи", "задач")} из ${total}`
        : "работы сданы";
    return `${who} сдал этап ${date}: ${tasksPhrase}. Посмотрите фото и расходы ниже и примите этап или верните его с замечаниями.`;
  }
  return "Посмотрите фото и расходы ниже и примите этап или верните его с замечаниями.";
}

export function publicCustomerExtraMeta(
  _sheet: PublicRepairProjectSheet,
  extra: PublicCustomerExtra,
): string {
  const date = formatIsoDateRu(extra.sentAt.slice(0, 10)) ?? "";
  return `Предложил исполнитель ${date} · этап «${extra.stageName}»`;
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