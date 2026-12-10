import { RemcardApiError } from "@/lib/api-client";
import type {
  RepairProjectBulkResponse,
  RepairProjectBulkSkipReason,
} from "@/lib/repair-projects/lifecycle-types";
import { REPAIR_PROJECT_NOT_LEAD_CODE, REPAIR_PROJECT_UNAVAILABLE_CODE } from "@/lib/repair-projects/lifecycle-types";
import { pluralRu } from "@/lib/repair-projects/format";
import type { RepairProjectCard } from "@/lib/repair-projects/types";

export type RepairProjectListChip = "all" | "action" | "active" | "done" | "archive" | "trash";

export function repairProjectListScope(chip: RepairProjectListChip): "active" | "archive" | "trash" {
  if (chip === "archive") return "archive";
  if (chip === "trash") return "trash";
  return "active";
}

export function repairProjectListEmptyMessage(chip: RepairProjectListChip): string {
  if (chip === "trash") {
    return "Корзина пуста. Удалённые проекты лежат здесь 7 дней, затем удаляются безвозвратно.";
  }
  if (chip === "archive") {
    return "В архиве пока пусто. Архивные проекты не показываются в списках, задачах и покупках; их можно вернуть.";
  }
  return "В этом фильтре проектов нет.";
}

export function repairProjectTrashDaysLeftLabel(daysLeft: number | null | undefined): string | null {
  if (daysLeft == null || daysLeft < 0) return null;
  return `Удалится через ${daysLeft} ${pluralRu(daysLeft, "день", "дня", "дней")}`;
}

export function repairProjectCanDownload(
  project: Pick<RepairProjectCard, "viewerRole" | "downloadForWorkers">,
): boolean {
  if (project.viewerRole === "lead") return true;
  if (project.viewerRole === "executor" && project.downloadForWorkers) return true;
  return false;
}

export function repairProjectCanDownloadFull(viewerRole: RepairProjectCard["viewerRole"]): boolean {
  return viewerRole === "lead";
}

const SKIP_LABELS: Record<RepairProjectBulkSkipReason, string> = {
  not_lead: "ведущий другой",
  wrong_state: "неверное состояние",
  not_found: "не найден",
};

export function repairProjectBulkResultSay(
  response: RepairProjectBulkResponse,
  labels: {
    doneOne: string;
    doneMany: (n: number) => string;
    none: string;
    partialLead?: string;
  },
): string {
  const done = response.done.length;
  const skipped = response.skipped.length;
  if (!done && skipped) {
    const allNotLead = response.skipped.every((s) => s.reason === "not_lead");
    if (allNotLead) return labels.none;
  }
  if (!done) return labels.none;
  const base = done === 1 ? labels.doneOne : labels.doneMany(done);
  if (!skipped) return base;
  const notLead = response.skipped.filter((s) => s.reason === "not_lead").length;
  if (notLead && labels.partialLead) {
    return `${base}${labels.partialLead.replace("{n}", String(notLead))}`;
  }
  const reasons = [...new Set(response.skipped.map((s) => SKIP_LABELS[s.reason] ?? s.reason))];
  return `${base} Пропущено: ${skipped} (${reasons.join(", ")}).`;
}

export function isRepairProjectNotLeadError(err: unknown): boolean {
  return (
    err instanceof RemcardApiError &&
    err.status === 403 &&
    (err.body?.code === REPAIR_PROJECT_NOT_LEAD_CODE ||
      err.body?.errorCode === REPAIR_PROJECT_NOT_LEAD_CODE)
  );
}

export function isRepairProjectUnavailableError(err: unknown): boolean {
  return (
    err instanceof RemcardApiError &&
    (err.status === 410 ||
      err.body?.code === REPAIR_PROJECT_UNAVAILABLE_CODE ||
      err.body?.errorCode === REPAIR_PROJECT_UNAVAILABLE_CODE)
  );
}

export function repairProjectUnavailablePublicMessage(): string {
  return "Проект недоступен. Ссылка больше не открывается: проект в архиве или удалён.";
}