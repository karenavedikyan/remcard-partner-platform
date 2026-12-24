import { formatIsoDateRu, formatRub, moneyShort } from "@/lib/repair-projects/format";
import { repairProjectTrashDaysLeftLabel } from "@/lib/repair-projects/lifecycle-logic";
import type { RepairProjectCard, RepairProjectState } from "@/lib/repair-projects/types";

export type RepairProjectStatePill = {
  label: string;
  tone: "" | "accent" | "good";
};

const STATE_PILLS: Record<RepairProjectState, RepairProjectStatePill> = {
  active: { label: "В работе", tone: "accent" },
  waiting: { label: "Смета у заказчика", tone: "" },
  done: { label: "Сдан", tone: "good" },
  draft: { label: "Подготовка", tone: "" },
};

export function repairProjectRoleLine(project: RepairProjectCard): string {
  if (project.viewerRole !== "lead" && project.leadName) {
    return `${project.roleLabel} · ведёт ${project.leadName}`;
  }
  return project.customerTitle
    ? `${project.roleLabel} · ${project.customerTitle}`
    : project.roleLabel;
}

export function repairProjectStageLine(project: RepairProjectCard): string {
  if (project.state === "done") {
    return "Все этапы приняты";
  }
  const stage = project.currentStage;
  if (!stage) return "—";
  if (project.scope === "part") {
    return stage.name;
  }
  return `${stage.name} · этап ${stage.index} из ${stage.total}`;
}

export function repairProjectPlanFactLine(project: RepairProjectCard): string | null {
  if (!project.canSeeMoney) return null;
  if (project.viewerRole !== "lead") return null;
  if (!project.plan && !project.spent) return null;
  return `План ${formatRub(project.plan)} · факт ${formatRub(project.spent)}`;
}

export function repairProjectSumLine(project: RepairProjectCard): string | null {
  if (!project.canViewQuotes) return null;
  if (project.total != null && project.total > 0) {
    return formatRub(project.total);
  }
  if (
    project.totalKind === "estimate" &&
    project.estimateRange &&
    project.scope === "whole"
  ) {
    const { min, max } = project.estimateRange;
    return `${moneyShort(min)} – ${moneyShort(max)}`;
  }
  return "Без расчёта";
}

export function repairProjectCardShowsSumColumn(project: Pick<RepairProjectCard, "canViewQuotes">): boolean {
  return project.canViewQuotes;
}

export function repairProjectDeadlineLine(project: RepairProjectCard): string {
  if (project.state === "done") {
    const done = formatIsoDateRu(project.doneAt);
    return done ? `сдан ${done}` : "сдан";
  }
  const until = formatIsoDateRu(project.finishDate);
  if (until) return `до ${until}`;
  if (project.finishLabel) return project.finishLabel;
  return "";
}

export function repairProjectStatePill(project: RepairProjectCard): RepairProjectStatePill {
  return STATE_PILLS[project.state] ?? STATE_PILLS.draft;
}

export function repairProjectShowsYourMove(project: RepairProjectCard): boolean {
  return project.state !== "done" && project.myMoves > 0;
}

export function repairProjectCardLifecyclePill(
  project: RepairProjectCard,
): RepairProjectStatePill | null {
  const trashLabel = repairProjectTrashDaysLeftLabel(project.daysLeft);
  if (trashLabel) return { label: trashLabel, tone: "" };
  if (project.archivedAt) return { label: "В архиве", tone: "" };
  return null;
}

export function filterRepairProjects(
  projects: RepairProjectCard[],
  filter: "all" | "action" | "active" | "done",
): RepairProjectCard[] {
  return projects.filter((project) => {
    if (filter === "all") return true;
    if (filter === "done") return project.state === "done";
    if (filter === "active") return project.state !== "done";
    return repairProjectShowsYourMove(project);
  });
}