import { durationRange, formatIsoDateRu, pluralRu } from "@/lib/repair-projects/format";
import type {
  RepairProjectAction,
  RepairProjectCalculatorAnswers,
  RepairProjectDetailTab,
  RepairProjectRoute,
  RepairProjectRouteStage,
  RepairProjectRouteState,
  RepairProjectStageStatus,
  RepairProjectViewer,
} from "@/lib/repair-projects/detail-types";
import type { RepairCalculatorRef, RepairNavigatorRef } from "@/lib/repair-projects/wizard-types";
import {
  repairProjectRouteProgressPercent,
  repairProjectStageProgressPercent,
} from "@/lib/repair-projects/repair-project-progress-logic";
import {
  repairProjectCustomerViewPath,
  repairProjectPath,
  repairProjectStagePath,
  type RepairProjectStageTab,
} from "@/lib/repair-projects/routes";

export const PROJECT_STATE_LABELS: Record<
  RepairProjectRouteState,
  { label: string; tone: "" | "accent" | "good" }
> = {
  draft: { label: "Подготовка", tone: "" },
  waiting: { label: "Смета у заказчика", tone: "" },
  active: { label: "В работе", tone: "accent" },
  done: { label: "Сдан", tone: "good" },
};

export const STAGE_STATUS_LABELS: Record<
  RepairProjectStageStatus,
  { label: string; tone: "" | "accent" | "good" }
> = {
  todo: { label: "Не начат", tone: "" },
  active: { label: "В работе", tone: "accent" },
  review: { label: "На приёмке у заказчика", tone: "accent" },
  done: { label: "Принят", tone: "good" },
};

export function repairProjectTabFromParam(value: string | null): RepairProjectDetailTab {
  if (value === "stages") return "stages";
  if (value === "calcs") return "calcs";
  if (value === "buy") return "buy";
  if (value === "team") return "team";
  if (value === "money") return "money";
  if (value === "files") return "files";
  return "overview";
}

export function repairProjectStageTabFromParam(value: string | null): RepairProjectStageTab {
  if (value === "photos" || value === "expenses" || value === "extras" || value === "buy") {
    return value;
  }
  return "tasks";
}

/** archivedAt / deletedAt с бэкенда; без полей — как активный проект (до выката API). */
export function repairProjectInTrash(r: Pick<RepairProjectRoute, "deletedAt">): boolean {
  return Boolean(r.deletedAt);
}

export function repairProjectArchived(r: Pick<RepairProjectRoute, "archivedAt">): boolean {
  return Boolean(r.archivedAt);
}

export function repairProjectActionHref(projectId: string, act: string): string | null {
  if (act.startsWith("stage:")) {
    const parts = act.split(":");
    const stageL1Id = parts[1];
    if (!stageL1Id) return null;
    const tabPart = parts[2];
    const tab =
      tabPart === "photos" || tabPart === "expenses" || tabPart === "buy"
        ? tabPart
        : undefined;
    return repairProjectStagePath(projectId, stageL1Id, tab);
  }
  if (act === "view:cust") return repairProjectCustomerViewPath(projectId, "overview");
  if (act === "tab:overview") return repairProjectPath(projectId, "overview");
  if (act === "tab:stages") return repairProjectPath(projectId, "stages");
  if (act === "tab:calcs") return repairProjectPath(projectId, "calcs");
  if (act === "tab:buy") return repairProjectPath(projectId, "buy");
  if (act === "tab:team") return repairProjectPath(projectId, "team");
  if (act === "tab:money") return repairProjectPath(projectId, "money");
  if (act === "tab:files") return repairProjectPath(projectId, "files");
  return null;
}

export function activeTasks(stage: RepairProjectRouteStage) {
  return stage.tasks.filter((t) => !t.skipped);
}

export function countStagesDone(stages: RepairProjectRouteStage[]): number {
  return stages.filter((s) => s.status === "done").length;
}

export function countTasksProgress(stages: RepairProjectRouteStage[]): { done: number; total: number } {
  let done = 0;
  let total = 0;
  for (const st of stages) {
    for (const t of st.tasks) {
      if (t.skipped) continue;
      total += 1;
      if (t.done) done += 1;
    }
  }
  return { done, total };
}

export function currentProjectStage(
  stages: RepairProjectRouteStage[],
): RepairProjectRouteStage | null {
  if (!stages.length) return null;
  return (
    stages.find((s) => s.status === "active" || s.status === "review") ??
    stages.find((s) => s.status === "todo") ??
    stages[stages.length - 1] ??
    null
  );
}

export function stageMapByL1(stages: RepairProjectRouteStage[]) {
  return new Map(stages.map((s) => [s.stageL1Id, s]));
}

export type StagePathStep = { title: string; subtitle: string };

export function stagePathSteps(
  stage: RepairProjectRouteStage,
): { at: number; fillPercent: number; steps: StagePathStep[] } {
  const tasks = activeTasks(stage);
  const n = tasks.length;
  const d = tasks.filter((t) => t.done).length;
  const at =
    stage.status === "done"
      ? 3
      : stage.status === "review"
        ? 2
        : stage.status === "active" && n && d === n
          ? 1
          : 0;

  const steps: StagePathStep[] = [
    {
      title: "Выполнить задачи",
      subtitle:
        at > 0
          ? n
            ? `${n} из ${n}`
            : "готово"
          : stage.status === "todo"
            ? "после старта этапа"
            : n
              ? `${d} из ${n}`
              : "задач пока нет",
    },
    {
      title: "Сдать заказчику",
      subtitle:
        at > 1 ? "сдан" : at === 1 ? "пора сдавать" : "когда всё выполнено",
    },
    {
      title: "Заказчик принимает",
      subtitle:
        at > 2
          ? `принят${stage.finishDate ? ` ${formatDateShortRu(stage.finishDate)}` : ""}`
          : at === 2
            ? "ждём ответа"
            : "этап закрыт",
    },
  ];

  const fillPercent =
    at === 0 && stage.status === "active" ? repairProjectStageProgressPercent(stage) : 0;
  return { at, fillPercent, steps };
}

function parseIsoDay(iso: string | null): Date | null {
  if (!iso) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso.trim());
  if (!m) return null;
  return new Date(+m[1]!, +m[2]! - 1, +m[3]!);
}

export type RoutePace = {
  day: number;
  total: number;
  label: string;
  tone: "" | "good" | "warn";
};

export function routePace(
  r: Pick<RepairProjectRoute, "start" | "finish" | "state">,
  projectProgress: number,
  now: Date,
): RoutePace | null {
  const a = parseIsoDay(r.start);
  const b = parseIsoDay(r.finish);
  if (!a || !b || b.getTime() <= a.getTime()) return null;
  const total = Math.round((b.getTime() - a.getTime()) / 86_400_000) + 1;
  const raw = Math.floor((now.getTime() - a.getTime()) / 86_400_000) + 1;
  const day = Math.min(total, Math.max(0, raw));
  const timelinePct = Math.round((day / total) * 100);
  const delta = projectProgress - timelinePct;

  if (r.state === "done") {
    return { day: total, total, label: "Сдан в срок", tone: "good" };
  }
  if (raw < 1) {
    return { day: 0, total, label: "Старт впереди", tone: "" };
  }
  if (delta >= 5) {
    return { day, total, label: "С опережением графика", tone: "good" };
  }
  if (delta <= -10) {
    return { day, total, label: "Отстаёте от графика", tone: "warn" };
  }
  return { day, total, label: "По графику", tone: "" };
}

export function formatDateShortRu(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const full = formatIsoDateRu(iso);
  if (!full) return null;
  const [dd, mm] = full.split(".");
  return dd && mm ? `${dd}.${mm}` : full;
}

export function repairProjectCityLabel(
  cityId: string,
  obj: RepairProjectCalculatorAnswers,
  calc: Pick<RepairCalculatorRef, "cities" | "locality">,
): string {
  const otherId = calc.locality?.otherCityId ?? "other";
  if (cityId === otherId || obj.city === "__custom__") {
    const name = String(obj.localityName ?? "").trim();
    return name || "Другой населённый пункт";
  }
  return calc.cities.find((c) => c.id === cityId)?.label ?? cityId;
}

export function repairProjectAddressLine(
  r: Pick<RepairProjectRoute, "address" | "city" | "obj">,
  cityLabel: string,
): string {
  const addr = r.address?.trim();
  if (addr) return `${cityLabel}, ${addr}`;
  return `${cityLabel} · адрес не указан`;
}

export function repairProjectScheduleLine(
  r: Pick<RepairProjectRoute, "start" | "finish" | "estimate">,
): { start: string; finish: string } {
  const start = r.start ? (formatIsoDateRu(r.start) ?? "не задано") : "не задано";
  const finish = r.finish
    ? (formatIsoDateRu(r.finish) ?? r.finish)
    : `по расчёту ${durationRange(r.estimate.dmin, r.estimate.dmax)}`;
  return { start, finish };
}

export function customerKindLabel(customer: RepairProjectRoute["customer"]): string {
  if (!customer) return "";
  if (customer.kind === "group") {
    const n = customer.members.length;
    return `Группа · ${n} ${pluralRu(n, "человек", "человека", "человек")}`;
  }
  if (customer.kind === "org") return "Организация";
  return "Один заказчик";
}

export function visibleRouteActions(actions: RepairProjectAction[]): RepairProjectAction[] {
  return actions.filter((a) => !a.text.startsWith("Ваша задача"));
}

export type RouteMilestone = { icon: string; label: string; got: boolean };

export function routeMilestones(r: RepairProjectRoute): RouteMilestone[] {
  const projectProgress = repairProjectRouteProgressPercent(r.stages);
  const milestones: RouteMilestone[] = [
    { icon: "flag", label: "Проект создан", got: true },
    { icon: "user-round-check", label: "Заказчик в проекте", got: !!r.customer },
    { icon: "file-check-2", label: "Смета согласована", got: false },
    { icon: "camera", label: "Скрытые работы сняты", got: false },
    {
      icon: "circle-check-big",
      label: "Первый этап принят",
      got: r.stages.some((s) => s.status === "done"),
    },
    { icon: "milestone", label: "Половина пути", got: projectProgress >= 50 },
  ];
  if (r.scope === "whole") {
    milestones.push({
      icon: "users-round",
      label: "Команда собрана",
      got: r.members.length >= 2,
    });
  }
  milestones.push({
    icon: "trophy",
    label: r.scope === "part" ? "Моя часть сдана" : "Объект сдан",
    got: r.state === "done",
  });
  return milestones;
}

export function trackStationFill(
  projectStage: RepairProjectRouteStage | undefined,
  prevProjectStage: RepairProjectRouteStage | undefined,
): number | null {
  if ((!projectStage || projectStage.status === "todo") && prevProjectStage) {
    if (prevProjectStage.status === "review") return 100;
    if (prevProjectStage.status === "active") {
      return repairProjectStageProgressPercent(prevProjectStage);
    }
  }
  return null;
}

export function trackStationSubtitle(stage: RepairProjectRouteStage): string {
  if (stage.status === "review") return "На приёмке";
  if (stage.status === "done" && stage.finishDate) {
    const d = formatDateShortRu(stage.finishDate);
    return d ? `Принят ${d}` : STAGE_STATUS_LABELS.done.label;
  }
  if (stage.status === "todo" && stage.startDate) {
    const d = formatDateShortRu(stage.startDate);
    return d ? `Старт ${d}` : STAGE_STATUS_LABELS.todo.label;
  }
  const base = STAGE_STATUS_LABELS[stage.status].label;
  if (stage.status === "active") {
    return `${base} · ${repairProjectStageProgressPercent(stage)}%`;
  }
  return base;
}

export function workNamesForStage(
  navigator: RepairNavigatorRef,
  workIds: string[],
): string[] {
  const names: string[] = [];
  for (const id of workIds) {
    for (const st of navigator.stages) {
      const w = st.works.find((x) => x.id === id);
      if (w) {
        names.push(w.name);
        break;
      }
    }
  }
  return names;
}

export function stageResponsibleLabels(
  stage: RepairProjectRouteStage,
  members: RepairProjectRoute["members"],
  viewer: RepairProjectViewer,
  leadMemberId: string | null,
): string[] {
  const ids = [
    ...new Set(
      activeTasks(stage)
        .map((t) => t.responsibleMemberId)
        .filter((id): id is string => !!id),
    ),
  ];
  if (!ids.length && leadMemberId) {
    return memberDisplay(leadMemberId, members, viewer);
  }
  const labels = ids.flatMap((id) => memberDisplay(id, members, viewer));
  return [...new Set(labels)];
}

function memberDisplay(
  memberId: string,
  members: RepairProjectRoute["members"],
  viewer: RepairProjectViewer,
): string[] {
  if (viewer.memberId && memberId === viewer.memberId) return ["Я"];
  const m = members.find((x) => x.id === memberId);
  return m?.displayName ? [m.displayName] : [];
}

export type NowNextLine =
  | { kind: "todo" }
  | { kind: "review" }
  | { kind: "task"; yours: boolean; title: string; responsible?: string; due?: string }
  | { kind: "all-done" };

export function routeNowNextLine(
  stage: RepairProjectRouteStage,
  viewer: RepairProjectViewer,
  members: RepairProjectRoute["members"],
): NowNextLine {
  if (stage.status === "todo") return { kind: "todo" };
  if (stage.status === "review") return { kind: "review" };
  const open = activeTasks(stage).filter((t) => !t.done);
  if (!open.length) return { kind: "all-done" };
  const mine =
    open.find((t) => t.responsibleMemberId && t.responsibleMemberId === viewer.memberId) ??
    open[0]!;
  const yours =
    !!viewer.memberId && mine.responsibleMemberId === viewer.memberId;
  const responsible =
    !yours && mine.responsibleMemberId
      ? members.find((m) => m.id === mine.responsibleMemberId)?.displayName ?? undefined
      : undefined;
  const due = mine.dueDate ? formatDateShortRu(mine.dueDate) ?? undefined : undefined;
  return { kind: "task", yours, title: mine.title, responsible, due };
}

export function routeNowEyebrow(
  stage: RepairProjectRouteStage,
  index: number,
  total: number,
): string {
  const k = index + 1;
  const suffix = ` · этап ${k} из ${total}`;
  if (stage.status === "todo") return `Следующий этап${suffix}`;
  if (stage.status === "review") return `Этап на приёмке${suffix}`;
  return `Сейчас в работе${suffix}`;
}

export function routeNowCta(
  stage: RepairProjectRouteStage,
): { label: string; icon: "play" | "arrow-right"; primary: boolean } {
  if (stage.status === "todo") {
    return { label: "Открыть и начать этап", icon: "play", primary: true };
  }
  if (stage.status === "review") {
    return { label: "Открыть этап", icon: "arrow-right", primary: false };
  }
  const tasks = activeTasks(stage);
  const open = tasks.filter((t) => !t.done);
  if (tasks.length && !open.length) {
    return { label: "Открыть этап", icon: "arrow-right", primary: false };
  }
  const doneCount = tasks.filter((t) => t.done).length;
  if (doneCount > 0) {
    return { label: "Продолжить этап", icon: "arrow-right", primary: true };
  }
  return { label: "Перейти к задачам", icon: "arrow-right", primary: true };
}

export function navigatorStageIcon(
  navigator: RepairNavigatorRef,
  stageL1Id: string,
): string {
  return navigator.stages.find((s) => s.id === stageL1Id)?.icon ?? "circle";
}

export function navigatorStageTitle(
  navigator: RepairNavigatorRef,
  stageL1Id: string,
): string {
  return navigator.stages.find((s) => s.id === stageL1Id)?.title ?? stageL1Id;
}