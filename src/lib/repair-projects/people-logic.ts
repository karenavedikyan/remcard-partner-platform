import type { LoadQuantities } from "@/lib/repair-projects/load-logic";
import { stageLoadBusy } from "@/lib/repair-projects/load-logic";
import { formatIsoDateRu, pluralRu } from "@/lib/repair-projects/format";
import type {
  RepairProjectPersonLoad,
  RepairProjectPersonRow,
  RepairProjectPersonStageItem,
} from "@/lib/repair-projects/people-types";
import type { RepairProjectCard } from "@/lib/repair-projects/types";

export function stagesRu(n: number): string {
  return `${n} ${pluralRu(n, "этап", "этапа", "этапов")}`;
}

export function repairProjectsShowPeopleTab(projects: RepairProjectCard[]): boolean {
  return projects.some(
    (p) => p.viewerRole === "lead" && !p.archivedAt && !p.deletedAt,
  );
}

export function personLoadBarQuantities(load: RepairProjectPersonLoad): LoadQuantities {
  return {
    stages: load.stages,
    active: load.active,
    todo: load.todo,
    done: load.done,
    tasks: load.tasks,
    left: load.left,
  };
}

export function personRoleLabel(person: RepairProjectPersonRow): string {
  const raw = person.roleLabel?.trim();
  if (!raw) return "Исполнитель";
  return raw[0]!.toUpperCase() + raw.slice(1);
}

export function personListSubtitle(person: RepairProjectPersonRow): string {
  if (person.isMe) return "Ваши этапы во всех проектах";
  const role = personRoleLabel(person);
  if (person.isStaff) return `${role} · ваш сотрудник`;
  const access = person.hasAccount ? "в RemCard" : "по ссылке";
  return `${role} · ${access}`;
}

export function personDetailSubtitle(person: RepairProjectPersonRow): string {
  if (person.isMe) return personListSubtitle(person);
  const role = personRoleLabel(person);
  if (person.isStaff) return `${role} · ваш сотрудник`;
  const access = person.hasAccount ? "в RemCard" : "по ссылке";
  return access ? `${role} · ${access}` : role;
}

/** Сотрудники без этапов остаются кликабельной строкой со статусом, не «свободной». */
export function personRowIsFree(person: RepairProjectPersonRow): boolean {
  return !person.load.stages && !person.isStaff;
}

export function personStatePill(load: RepairProjectPersonLoad): {
  label: string;
  tone: "" | "accent" | "good";
} {
  if (load.active) {
    return { label: `В работе · ${load.active}`, tone: "accent" };
  }
  if (load.stages && load.done === load.stages) {
    return { label: "Всё принято", tone: "good" };
  }
  return { label: "Не начато", tone: "" };
}

export function personActiveNowItems(
  items: RepairProjectPersonStageItem[],
): RepairProjectPersonStageItem[] {
  return items.filter((item) => stageLoadBusy(item.status));
}

export function groupPersonItemsByProject(
  items: RepairProjectPersonStageItem[],
): Array<{
  projectId: string;
  projectName: string;
  projectFinishDate: string | null;
  projectStagesTotal: number;
  stages: RepairProjectPersonStageItem[];
}> {
  const order: string[] = [];
  const map = new Map<
    string,
    {
      projectId: string;
      projectName: string;
      projectFinishDate: string | null;
      projectStagesTotal: number;
      stages: RepairProjectPersonStageItem[];
    }
  >();
  for (const item of items) {
    let group = map.get(item.projectId);
    if (!group) {
      group = {
        projectId: item.projectId,
        projectName: item.projectName,
        projectFinishDate: item.projectFinishDate,
        projectStagesTotal: item.projectStagesTotal,
        stages: [],
      };
      map.set(item.projectId, group);
      order.push(item.projectId);
    }
    group.stages.push(item);
  }
  return order.map((id) => map.get(id)!);
}

export function personStageMetaLine(item: RepairProjectPersonStageItem): string {
  const parts: string[] = [];
  if (item.tasks) {
    parts.push(`задачи: ${item.tasksDone} из ${item.tasks}`);
  }
  const start = item.startDate ? formatIsoDateRu(item.startDate) : null;
  const finish = item.finishDate ? formatIsoDateRu(item.finishDate) : null;
  if (start && finish) {
    parts.push(`${start} — ${finish}`);
  } else if (start) {
    parts.push(start);
  } else if (finish) {
    parts.push(`до ${finish}`);
  }
  return parts.join(" · ") || "сроки не заданы";
}

export function personNowStageLine(item: RepairProjectPersonStageItem): string {
  const parts = [item.projectName];
  const finish = item.finishDate ? formatIsoDateRu(item.finishDate) : null;
  if (finish) {
    parts.push(`до ${finish}`);
  }
  return parts.join(" · ");
}

export type RepairProjectCardGivenParts = {
  mineN: number;
  team: number;
};

export function repairProjectCardGivenParts(
  ownStages: RepairProjectCard["ownStages"],
): RepairProjectCardGivenParts | null {
  if (!ownStages || !ownStages.team) return null;
  return { mineN: ownStages.me + ownStages.mix, team: ownStages.team };
}