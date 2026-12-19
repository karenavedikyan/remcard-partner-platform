import { seesDefault } from "@/lib/repair-projects/sees-logic";
import { memberInitials } from "@/lib/repair-projects/team-logic";
import type { RepairProjectMemberSees } from "@/lib/repair-projects/team-types";
import { pluralRu } from "@/lib/repair-projects/format";
import { workerLinkPublicUrl } from "@/lib/repair-projects/worker-link-flow";
import type { RepairProjectWorkerLink } from "@/lib/repair-projects/worker-types";
import { repairProjectStaffSubLabel } from "@/lib/repair-projects/staff-logic";
import type { RepairProjectStaffRow } from "@/lib/repair-projects/staff-types";
import type {
  CreateRepairProjectAssignment,
  RepairProjectCreateHandoutRow,
  RepairNavigatorRef,
  RepairNavigatorStage,
  WizardWorkAssignee,
} from "@/lib/repair-projects/wizard-types";

export const WIZARD_LEAD_KEY = "__self__";

export const WIZARD_WHO_SELECT_RECIPIENT = "Выберите, кому поручаете.";
export const WIZARD_WHO_LINK_NAME_REQUIRED =
  "Укажите имя мастера — так он будет подписан в проекте.";

export type WizardTeamPerson =
  | {
      key: string;
      kind: "partner";
      partnerPublicId: string;
      name: string;
      city?: string | null;
    }
  | {
      key: string;
      kind: "employee";
      employeePublicId: string;
      name: string;
      roleLabel?: string | null;
    }
  | { key: string; kind: "link"; name: string; ext: true };

export function personKeyFromAssignee(a: WizardWorkAssignee): string {
  if (a.kind === "partner") return `p:${a.partnerPublicId}`;
  if (a.kind === "employee") return `e:${a.employeePublicId}`;
  return `l:${a.displayName.trim().toLowerCase()}`;
}

export function assigneeDisplayName(a: WizardWorkAssignee): string {
  if (a.kind === "partner" || a.kind === "employee") return a.name;
  return a.displayName;
}

export function wizWhoKeyForWork(
  workId: string,
  assignees: Record<string, WizardWorkAssignee>,
): string {
  const a = assignees[workId];
  if (!a) return WIZARD_LEAD_KEY;
  return personKeyFromAssignee(a);
}

export function wizPeopleWithStaff(
  assignees: Record<string, WizardWorkAssignee>,
  staff: RepairProjectStaffRow[],
): WizardTeamPerson[] {
  const fromAssignees = wizPeopleFromAssignees(assignees);
  const keys = new Set(fromAssignees.map((p) => p.key));
  const extra: WizardTeamPerson[] = staff
    .filter((row) => !keys.has(`e:${row.employeePublicId}`))
    .map((row) => ({
      key: `e:${row.employeePublicId}`,
      kind: "employee" as const,
      employeePublicId: row.employeePublicId,
      name: row.name,
      roleLabel: row.roleLabel,
    }));
  return [...fromAssignees, ...extra].sort((a, b) => a.name.localeCompare(b.name, "ru"));
}

export function wizPeopleFromAssignees(
  assignees: Record<string, WizardWorkAssignee>,
): WizardTeamPerson[] {
  const byKey = new Map<string, WizardTeamPerson>();
  for (const a of Object.values(assignees)) {
    const key = personKeyFromAssignee(a);
    if (!byKey.has(key)) {
      if (a.kind === "partner") {
        byKey.set(key, {
          key,
          kind: "partner",
          partnerPublicId: a.partnerPublicId,
          name: a.name,
          city: a.city,
        });
      } else if (a.kind === "employee") {
        byKey.set(key, {
          key,
          kind: "employee",
          employeePublicId: a.employeePublicId,
          name: a.name,
          roleLabel: a.roleLabel,
        });
      } else {
        byKey.set(key, { key, kind: "link", name: a.displayName, ext: true });
      }
    }
  }
  return [...byKey.values()].sort((x, y) => x.name.localeCompare(y.name, "ru"));
}

export function pruneWorkAssignees(
  assignees: Record<string, WizardWorkAssignee>,
  works: Set<string>,
): Record<string, WizardWorkAssignee> {
  const next: Record<string, WizardWorkAssignee> = {};
  for (const [workId, value] of Object.entries(assignees)) {
    if (works.has(workId)) next[workId] = value;
  }
  return next;
}

export function pruneAssigneeSees(
  assigneeSees: Record<string, RepairProjectMemberSees>,
  assignees: Record<string, WizardWorkAssignee>,
): Record<string, RepairProjectMemberSees> {
  const keysInUse = new Set(Object.values(assignees).map((a) => personKeyFromAssignee(a)));
  const next: Record<string, RepairProjectMemberSees> = {};
  for (const [key, value] of Object.entries(assigneeSees)) {
    if (keysInUse.has(key)) next[key] = value;
  }
  return next;
}

export type StageWhoButtonMeta = {
  label: string;
  isSet: boolean;
  avatarKind: "user" | "count" | "initials";
  avatarText: string;
  titleNames: string[];
};

function assigneeDisplayNameForWhoKey(
  key: string,
  pickedIds: string[],
  assignees: Record<string, WizardWorkAssignee>,
): string {
  if (key === WIZARD_LEAD_KEY) return "Я";
  for (const id of pickedIds) {
    const a = assignees[id];
    if (a && personKeyFromAssignee(a) === key) return assigneeDisplayName(a);
  }
  throw new Error(`assignee missing for wizard who key ${key}`);
}

export function stageWhoButtonMeta(
  pickedIds: string[],
  assignees: Record<string, WizardWorkAssignee>,
): StageWhoButtonMeta {
  const whoKeys = [...new Set(pickedIds.map((id) => wizWhoKeyForWork(id, assignees)))];
  const others = whoKeys.filter((x) => x !== WIZARD_LEAD_KEY);
  const displayNameForKey = (key: string) =>
    assigneeDisplayNameForWhoKey(key, pickedIds, assignees);
  let label: string;
  if (!others.length) label = "Я сам";
  else if (whoKeys.length > 2) {
    label = `${whoKeys.length} ${pluralRu(whoKeys.length, "исполнитель", "исполнителя", "исполнителей")}`;
  } else {
    label = `${displayNameForKey(others[0]!)}${whoKeys.length > 1 ? " и я" : ""}`;
  }
  const titleNames = whoKeys.map(displayNameForKey);
  let avatarKind: StageWhoButtonMeta["avatarKind"] = "user";
  let avatarText = "";
  if (others.length) {
    if (whoKeys.length > 1) {
      avatarKind = "count";
      avatarText = String(whoKeys.length);
    } else {
      avatarKind = "initials";
      avatarText = memberInitials(displayNameForKey(others[0]!));
    }
  }
  return { label, isSet: others.length > 0, avatarKind, avatarText, titleNames };
}

export function wizPartsForPerson(
  stages: RepairNavigatorStage[],
  works: Set<string>,
  assignees: Record<string, WizardWorkAssignee>,
  personKey: string,
): string[] {
  const match = (workId: string) => wizWhoKeyForWork(workId, assignees) === personKey;
  return stages
    .map((st) => {
      const all = st.works.filter((w) => works.has(w.id));
      const his = all.filter((w) => match(w.id));
      if (!his.length) return "";
      const suffix =
        his.length === all.length ? "" : ` · ${his.map((w) => w.name).join(", ")}`;
      return `${st.title}${suffix}`;
    })
    .filter(Boolean);
}

export function wizDelegatedStageCount(
  stages: RepairNavigatorStage[],
  works: Set<string>,
  assignees: Record<string, WizardWorkAssignee>,
): number {
  return stages.filter((st) =>
    st.works.some((w) => works.has(w.id) && wizWhoKeyForWork(w.id, assignees) !== WIZARD_LEAD_KEY),
  ).length;
}

export function buildWizardCreateAssignments(
  works: Iterable<string>,
  assignees: Record<string, WizardWorkAssignee>,
  assigneeSees: Record<string, RepairProjectMemberSees> = {},
  linkMembers: Record<string, { memberId: string; workerUrl?: string }> = {},
): CreateRepairProjectAssignment[] {
  const grouped = new Map<string, CreateRepairProjectAssignment>();
  for (const workId of works) {
    const a = assignees[workId];
    if (!a) continue;
    const key = personKeyFromAssignee(a);
    let row = grouped.get(key);
    if (!row) {
      const sees = assigneeSees[key] ?? seesDefault(a.kind === "link");
      const linked = a.kind === "link" ? linkMembers[key]?.memberId : undefined;
      row =
        a.kind === "partner"
          ? { workIds: [], partnerPublicId: a.partnerPublicId, sees }
          : a.kind === "employee"
            ? { workIds: [], employeePublicId: a.employeePublicId, sees }
            : linked
              ? { workIds: [], memberId: linked, sees }
              : {
                  workIds: [],
                  linkMaster: { displayName: a.displayName.trim() },
                  sees,
                };
      grouped.set(key, row);
    }
    row.workIds.push(workId);
  }
  return [...grouped.values()];
}

export function hasWizardAssignments(assignees: Record<string, WizardWorkAssignee>): boolean {
  return Object.keys(assignees).length > 0;
}

export function applyWizardWhoSave(
  assignees: Record<string, WizardWorkAssignee>,
  input: {
    assignee: WizardWorkAssignee | typeof WIZARD_LEAD_KEY;
    checked: Set<string>;
    primaryWorkIds: Set<string>;
  },
): Record<string, WizardWorkAssignee> {
  const next = { ...assignees };
  const assigneeKey =
    input.assignee === WIZARD_LEAD_KEY
      ? WIZARD_LEAD_KEY
      : personKeyFromAssignee(input.assignee);

  for (const workId of input.checked) {
    if (assigneeKey === WIZARD_LEAD_KEY) delete next[workId];
    else if (input.assignee !== WIZARD_LEAD_KEY) next[workId] = input.assignee;
  }

  if (assigneeKey !== WIZARD_LEAD_KEY) {
    for (const workId of input.primaryWorkIds) {
      if (input.checked.has(workId)) continue;
      const cur = assignees[workId];
      if (cur && personKeyFromAssignee(cur) === assigneeKey) delete next[workId];
    }
  }

  return next;
}

export function wizardWhoSaveSayMessage(
  assignee: WizardWorkAssignee | typeof WIZARD_LEAD_KEY,
  stages: RepairNavigatorStage[],
  works: Set<string>,
  assignees: Record<string, WizardWorkAssignee>,
): string {
  if (assignee === WIZARD_LEAD_KEY) return "Работы остаются за вами.";
  const key = personKeyFromAssignee(assignee);
  const name = assigneeDisplayName(assignee);
  const parts = wizPartsForPerson(stages, works, assignees, key);
  if (parts.length) return `${name}: ${parts.join("; ")}.`;
  return `${name}: поручений нет.`;
}

export type WizardWhoSaveFeedback =
  | { say: string }
  | { openLinkPreview: { name: string; partsLine: string } };

/** Эталон wiz-who save: для link-мастера с поручениями — только окно ссылки, иначе say. */
export function wizardWhoSaveFeedback(
  assignee: WizardWorkAssignee | typeof WIZARD_LEAD_KEY,
  stages: RepairNavigatorStage[],
  works: Set<string>,
  assignees: Record<string, WizardWorkAssignee>,
): WizardWhoSaveFeedback {
  if (assignee !== WIZARD_LEAD_KEY && assignee.kind === "link") {
    const parts = wizPartsForPerson(
      stages,
      works,
      assignees,
      personKeyFromAssignee(assignee),
    );
    if (parts.length) {
      return {
        openLinkPreview: {
          name: assignee.displayName,
          partsLine: parts.join("; "),
        },
      };
    }
  }
  return { say: wizardWhoSaveSayMessage(assignee, stages, works, assignees) };
}

export function formatHandoutPartsLine(
  parts: RepairProjectCreateHandoutRow["parts"],
  navigator: RepairNavigatorRef,
): string {
  const stageByL1 = new Map(navigator.stages.map((s) => [s.id, s]));
  const workName = (stage: RepairNavigatorStage | undefined, workId: string) =>
    stage?.works.find((w) => w.id === workId)?.name ?? workId;
  return parts
    .map((p) => {
      const st = stageByL1.get(p.stageL1Id);
      const title = st?.title ?? p.stageL1Id;
      const allIds = st?.works.map((w) => w.id) ?? p.workIds;
      const suffix =
        p.workIds.length > 0 && p.workIds.length < allIds.length
          ? ` · ${p.workIds.map((id) => workName(st, id)).join(", ")}`
          : "";
      return `${title}${suffix}`;
    })
    .join("; ");
}

export type CreateProjectRouteWire = {
  team?: { members?: Array<{ id: string; workerLink?: RepairProjectWorkerLink | null }> };
  members?: Array<{ id: string; workerLink?: RepairProjectWorkerLink | null }>;
};

function workerLinkForCreateMember(
  r: CreateProjectRouteWire,
  memberId: string,
): RepairProjectWorkerLink | null | undefined {
  return (
    r.team?.members?.find((m) => m.id === memberId)?.workerLink ??
    r.members?.find((m) => m.id === memberId)?.workerLink
  );
}

/** Страница мастера `/w/:token` из `workerLink` участника, не `handout[].workerUrl` бэкенда. */
export function mapHandoutWorkerPublicUrls(
  handout: RepairProjectCreateHandoutRow[] | undefined,
  r: CreateProjectRouteWire,
): RepairProjectCreateHandoutRow[] | undefined {
  if (!handout?.length) return handout;
  return handout.map((row) => {
    if (row.kind !== "link") return row;
    const publicUrl = workerLinkPublicUrl(workerLinkForCreateMember(r, row.memberId));
    return { ...row, workerUrl: publicUrl || null };
  });
}

export function handoutDialogTitle(handout: RepairProjectCreateHandoutRow[]): string {
  const links = handout.some((m) => m.kind === "link" && m.workerUrl);
  return links
    ? "Проект создан. Отправьте ссылки мастерам"
    : "Проект создан. Поручения отправлены";
}

export function whoSubLabel(person: WizardTeamPerson): string {
  if (person.kind === "link") return "внешний мастер · по ссылке";
  if (person.kind === "employee") return repairProjectStaffSubLabel(person.roleLabel);
  return person.city ? `${person.city} · партнёр RemCard` : "партнёр RemCard";
}