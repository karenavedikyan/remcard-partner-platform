import { memberInitials } from "@/lib/repair-projects/team-logic";
import { pluralRu } from "@/lib/repair-projects/format";
import type {
  CreateRepairProjectAssignment,
  RepairProjectCreateHandoutRow,
  RepairNavigatorRef,
  RepairNavigatorStage,
  WizardWorkAssignee,
} from "@/lib/repair-projects/wizard-types";

export const WIZARD_LEAD_KEY = "__self__";

export type WizardTeamPerson =
  | {
      key: string;
      kind: "partner";
      partnerPublicId: string;
      name: string;
      city?: string | null;
    }
  | { key: string; kind: "link"; name: string; ext: true };

export function wizWhoForWork(
  workId: string,
  assignees: Record<string, WizardWorkAssignee>,
): string {
  const a = assignees[workId];
  if (!a) return WIZARD_LEAD_KEY;
  return a.kind === "partner" ? a.name : a.displayName;
}

export function wizPeopleFromAssignees(
  assignees: Record<string, WizardWorkAssignee>,
): WizardTeamPerson[] {
  const byKey = new Map<string, WizardTeamPerson>();
  for (const a of Object.values(assignees)) {
    if (a.kind === "partner") {
      const key = `p:${a.partnerPublicId}`;
      if (!byKey.has(key)) {
        byKey.set(key, {
          key,
          kind: "partner",
          partnerPublicId: a.partnerPublicId,
          name: a.name,
          city: a.city,
        });
      }
    } else {
      const key = `l:${a.displayName.trim().toLowerCase()}`;
      if (!byKey.has(key)) {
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

export type StageWhoButtonMeta = {
  label: string;
  isSet: boolean;
  avatarKind: "user" | "count" | "initials";
  avatarText: string;
  titleNames: string[];
};

export function stageWhoButtonMeta(
  pickedIds: string[],
  assignees: Record<string, WizardWorkAssignee>,
): StageWhoButtonMeta {
  const whoKeys = [...new Set(pickedIds.map((id) => wizWhoForWork(id, assignees)))];
  const others = whoKeys.filter((x) => x !== WIZARD_LEAD_KEY);
  let label: string;
  if (!others.length) label = "Я сам";
  else if (whoKeys.length > 2) {
    label = `${whoKeys.length} ${pluralRu(whoKeys.length, "исполнитель", "исполнителя", "исполнителей")}`;
  } else {
    label = `${others[0]}${whoKeys.length > 1 ? " и я" : ""}`;
  }
  const titleNames = whoKeys.map((x) => (x === WIZARD_LEAD_KEY ? "Я" : x));
  let avatarKind: StageWhoButtonMeta["avatarKind"] = "user";
  let avatarText = "";
  if (others.length) {
    if (whoKeys.length > 2) {
      avatarKind = "count";
      avatarText = String(whoKeys.length);
    } else {
      avatarKind = "initials";
      avatarText = memberInitials(others[0]!);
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
  const match = (workId: string) => {
    const a = assignees[workId];
    if (personKey === WIZARD_LEAD_KEY) return !a;
    if (!a) return false;
    if (a.kind === "partner") return `p:${a.partnerPublicId}` === personKey;
    return `l:${a.displayName.trim().toLowerCase()}` === personKey;
  };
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
    st.works.some((w) => works.has(w.id) && wizWhoForWork(w.id, assignees) !== WIZARD_LEAD_KEY),
  ).length;
}

export function buildWizardCreateAssignments(
  works: Iterable<string>,
  assignees: Record<string, WizardWorkAssignee>,
): CreateRepairProjectAssignment[] {
  const grouped = new Map<string, CreateRepairProjectAssignment>();
  for (const workId of works) {
    const a = assignees[workId];
    if (!a) continue;
    const key =
      a.kind === "partner" ? `p:${a.partnerPublicId}` : `l:${a.displayName.trim()}`;
    let row = grouped.get(key);
    if (!row) {
      row =
        a.kind === "partner"
          ? { workIds: [], partnerPublicId: a.partnerPublicId }
          : { workIds: [], linkMaster: { displayName: a.displayName.trim() } };
      grouped.set(key, row);
    }
    row.workIds.push(workId);
  }
  return [...grouped.values()];
}

export function hasWizardAssignments(assignees: Record<string, WizardWorkAssignee>): boolean {
  return Object.keys(assignees).length > 0;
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

export function handoutDialogTitle(handout: RepairProjectCreateHandoutRow[]): string {
  const links = handout.some((m) => m.kind === "link" && m.workerUrl);
  return links
    ? "Проект создан. Отправьте ссылки мастерам"
    : "Проект создан. Поручения отправлены";
}

export function whoSubLabel(person: WizardTeamPerson): string {
  if (person.kind === "link") return "внешний мастер · по ссылке";
  return person.city ? `${person.city} · партнёр RemCard` : "партнёр RemCard";
}

export type WizardWhoRecipientValue =
  | { kind: "self" }
  | { kind: "person"; personKey: string; name: string; ext?: boolean }
  | { kind: "link" }
  | { kind: "find" };

export function personKeyFromAssignee(a: WizardWorkAssignee): string {
  return a.kind === "partner"
    ? `p:${a.partnerPublicId}`
    : `l:${a.displayName.trim().toLowerCase()}`;
}