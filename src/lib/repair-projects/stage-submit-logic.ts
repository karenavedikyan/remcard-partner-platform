import { RemcardApiError } from "@/lib/api-client";
import type { PostRepairProjectStageSubmitBody } from "@/lib/repair-projects/customer-types";
import { formatDayMonthRu } from "@/lib/repair-projects/stage-extras-logic";
import type {
  RepairProjectRoute,
  RepairProjectRouteStage,
  RepairProjectViewer,
} from "@/lib/repair-projects/detail-types";
import type { RepairStageExtraWork } from "@/lib/repair-projects/customer-types";
import { formatRub } from "@/lib/repair-projects/format";

export type StageSubmitDialogResult = { ok: true } | { ok: false; error: string };
export type SubmitCheckTone = "ok" | "warn";

export type SubmitCheckRow = {
  id: string;
  tone: SubmitCheckTone;
  text: string;
};

export function openTasksCount(stage: RepairProjectRouteStage): number {
  return stage.tasks.filter((t) => !t.skipped && !t.done).length;
}

/** Тело POST `…/stages/:id/submit`: при открытых задачах — явное подтверждение. */
export function buildStageSubmitBody(
  stage: RepairProjectRouteStage,
  comment: string | null,
): PostRepairProjectStageSubmitBody {
  const body: PostRepairProjectStageSubmitBody = { comment: comment || null };
  if (openTasksCount(stage) > 0) body.confirmOpenTasks = true;
  return body;
}

export function repairProjectApiErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof RemcardApiError) {
    const msg = err.message?.trim();
    if (msg) return msg;
  }
  return fallback;
}

export function stageSubmitApiMessage(err: unknown): string {
  return repairProjectApiErrorMessage(err, "Не удалось сдать этап.");
}

export function customerVisiblePhotosCount(stage: RepairProjectRouteStage): number {
  return (stage.photos ?? []).filter((p) => p.showToCustomer).length;
}

export function hiddenWorksPhotosCount(stage: RepairProjectRouteStage): number {
  return (stage.photos ?? []).filter((p) => p.category === "hidden").length;
}

export function stageNeedsHiddenPhotos(stage: RepairProjectRouteStage): boolean {
  return stage.tasks.some((t) => !t.skipped && t.stepId);
}

export function runningPauseLabels(stage: RepairProjectRouteStage): string[] {
  const now = Date.now();
  return (stage.timers ?? [])
    .filter((tm) => tm.state === "running" && tm.endsAt && new Date(tm.endsAt).getTime() > now)
    .map((tm) => {
      const when = formatDayMonthRu(tm.endsAt);
      return when ? `${tm.title} до ${when}` : tm.title;
    });
}

export function submitChecklist(stage: RepairProjectRouteStage): SubmitCheckRow[] {
  const left = openTasksCount(stage);
  const shown = customerVisiblePhotosCount(stage);
  const needHid = stageNeedsHiddenPhotos(stage);
  const hid = hiddenWorksPhotosCount(stage);
  const pauses = runningPauseLabels(stage);

  const rows: SubmitCheckRow[] = [
    {
      id: "tasks",
      tone: left ? "warn" : "ok",
      text: left ? `Не закрыто задач: ${left}` : "Все задачи выполнены",
    },
    {
      id: "photos",
      tone: shown ? "ok" : "warn",
      text: shown
        ? `Фото для заказчика: ${shown}`
        : "Нет фото, которые видит заказчик",
    },
  ];
  if (needHid) {
    rows.push({
      id: "hidden",
      tone: hid ? "ok" : "warn",
      text: hid ? `Фото скрытых работ: ${hid}` : "Нет фото скрытых работ",
    });
  }
  for (const p of pauses) {
    rows.push({
      id: `pause:${p}`,
      tone: "warn",
      text: `Идёт технологическая пауза: ${p}`,
    });
  }
  rows.push({
    id: "expenses",
    tone: "ok",
    text: "Расходы с отметкой «Показать заказчику» войдут в отчёт",
  });
  return rows;
}

export function submitTargetLabel(route: RepairProjectRoute, viewer: RepairProjectViewer): string {
  if (viewer.isLead) return "заказчику";
  const lead = route.members.find((m) => m.role === "lead")?.displayName;
  return lead ? lead : "ведущему";
}

export function submitNoticeText(route: RepairProjectRoute, viewer: RepairProjectViewer): string {
  if (viewer.isLead) {
    return "Заказчик получит уведомление и сможет принять этап или вернуть его с замечаниями. Принимает главный заказчик.";
  }
  const lead =
    route.members.find((m) => m.role === "lead")?.displayName ?? "Ведущий";
  return `${lead} проверит вашу часть и сдаст этап заказчику.`;
}

export function canSubmitStage(
  viewer: RepairProjectViewer,
  stage: RepairProjectRouteStage,
): boolean {
  if (viewer.role === "observer") return false;
  if (stage.status !== "active") return false;
  return true;
}

export function canRecallStage(
  viewer: RepairProjectViewer,
  stage: RepairProjectRouteStage,
): boolean {
  if (viewer.role === "observer") return false;
  return stage.status === "review";
}

export function nextOpenStage(
  route: RepairProjectRoute,
  stage: RepairProjectRouteStage,
): RepairProjectRouteStage | null {
  const i = route.stages.findIndex((s) => s.id === stage.id);
  if (i < 0) return null;
  const after = route.stages.slice(i + 1).find((s) => s.status !== "done");
  if (after) return after;
  return route.stages.find((s) => s.id !== stage.id && s.status !== "done") ?? null;
}

export function extraStatusPill(
  status: RepairStageExtraWork["status"],
): [label: string, tone: "" | "accent" | "good"] {
  if (status === "accepted") return ["Согласовано", "good"];
  if (status === "declined") return ["Отклонено", ""];
  return ["Ждёт ответа заказчика", "accent"];
}

export function sumAcceptedExtras(extras: RepairStageExtraWork[] | undefined): number {
  return (extras ?? [])
    .filter((x) => x.status === "accepted")
    .reduce((a, x) => a + x.sum, 0);
}

export function extrasTotalsLine(extras: RepairStageExtraWork[] | undefined): string | null {
  const accepted = sumAcceptedExtras(extras);
  const pending = (extras ?? []).filter((x) => x.status === "sent").length;
  if (!accepted && !pending) return null;
  const parts: string[] = [];
  if (accepted) parts.push(`согласовано ${formatRub(accepted)}`);
  if (pending) parts.push(`ждут ответа: ${pending}`);
  return parts.join(" · ");
}

export function canEditExtra(extra: RepairStageExtraWork): boolean {
  return extra.status === "sent";
}

export function customerRemarksNotice(stage: RepairProjectRouteStage): string | null {
  const text = stage.returnComment?.trim();
  if (!text) return null;
  if (stage.status === "review") return null;
  return text;
}