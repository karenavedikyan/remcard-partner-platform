import type {
  RepairProjectPeopleResponse,
  RepairProjectPersonLoad,
  RepairProjectPersonRow,
  RepairProjectPersonStageItem,
} from "@/lib/repair-projects/people-types";

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

const STAGE_STATUSES = new Set(["todo", "active", "review", "done"]);

function assertLoad(raw: unknown, ctx: string): RepairProjectPersonLoad {
  if (!isRecord(raw)) throw new Error(`${ctx}: load`);
  if (typeof raw.tasksLeft !== "number") {
    throw new Error(`${ctx}.load.tasksLeft`);
  }
  const tasksLeft = raw.tasksLeft;
  const out: RepairProjectPersonLoad = {
    projects: Number(raw.projects),
    stages: Number(raw.stages),
    active: Number(raw.active),
    todo: Number(raw.todo),
    done: Number(raw.done),
    tasks: Number(raw.tasks),
    left: tasksLeft,
  };
  for (const [k, v] of Object.entries(out)) {
    if (!Number.isFinite(v)) throw new Error(`${ctx}.load.${k}`);
  }
  return out;
}

function assertItem(raw: unknown, ctx: string): RepairProjectPersonStageItem {
  if (!isRecord(raw)) throw new Error(`${ctx}: item`);
  const status = raw.status;
  if (typeof status !== "string" || !STAGE_STATUSES.has(status)) {
    throw new Error(`${ctx}.status`);
  }
  if (typeof raw.stageName !== "string") throw new Error(`${ctx}.stageName`);
  if (typeof raw.stageIcon !== "string") throw new Error(`${ctx}.stageIcon`);
  return {
    projectId: String(raw.projectId),
    projectName: String(raw.projectName),
    projectFinishDate:
      raw.projectFinishDate === null || raw.projectFinishDate === undefined
        ? null
        : String(raw.projectFinishDate),
    projectStagesTotal: Number(raw.projectStagesTotal),
    stageId: String(raw.stageId),
    stageL1Id: String(raw.stageL1Id),
    stageName: raw.stageName,
    stageIcon: raw.stageIcon,
    status: status as RepairProjectPersonStageItem["status"],
    startDate:
      raw.startDate === null || raw.startDate === undefined ? null : String(raw.startDate),
    finishDate:
      raw.finishDate === null || raw.finishDate === undefined ? null : String(raw.finishDate),
    tasks: Number(raw.tasks),
    tasksDone: Number(raw.tasksDone),
  };
}

function assertPerson(raw: unknown, i: number): RepairProjectPersonRow {
  const ctx = `people[${i}]`;
  if (!isRecord(raw)) throw new Error(`${ctx}: not object`);
  if (typeof raw.key !== "string") throw new Error(`${ctx}.key`);
  if (typeof raw.isMe !== "boolean") throw new Error(`${ctx}.isMe`);
  if (typeof raw.name !== "string") throw new Error(`${ctx}.name`);
  if (raw.roleLabel !== null && typeof raw.roleLabel !== "string") {
    throw new Error(`${ctx}.roleLabel`);
  }
  if (typeof raw.hasAccount !== "boolean") throw new Error(`${ctx}.hasAccount`);
  if (typeof raw.isStaff !== "boolean") throw new Error(`${ctx}.isStaff`);
  if (!Array.isArray(raw.items)) throw new Error(`${ctx}.items`);
  return {
    key: raw.key,
    isMe: raw.isMe,
    isStaff: raw.isStaff,
    name: raw.name,
    roleLabel: raw.roleLabel as string | null,
    hasAccount: raw.hasAccount,
    load: assertLoad(raw.load, ctx),
    items: raw.items.map((item, j) => assertItem(item, `${ctx}.items[${j}]`)),
  };
}

export function mapRepairProjectPeopleResponse(body: unknown): RepairProjectPeopleResponse {
  if (!isRecord(body) || !Array.isArray(body.people)) {
    throw new Error("people: response");
  }
  return { people: body.people.map((p, i) => assertPerson(p, i)) };
}