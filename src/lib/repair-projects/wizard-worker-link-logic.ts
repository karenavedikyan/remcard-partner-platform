import { buildWizardOfferWireBody, type PostWizardOfferInput } from "@/lib/repair-projects/draft-api";
import type { RepairProjectMemberSees } from "@/lib/repair-projects/team-types";
import { repairProjectWorkerPublicUrl } from "@/lib/repair-projects/worker-public-ui";
import {
  personKeyFromAssignee,
  type WizardTeamPerson,
} from "@/lib/repair-projects/wizard-assignment-logic";
import type { WizardWorkAssignee } from "@/lib/repair-projects/wizard-types";

export type WizardLinkMemberRecord = {
  memberId: string;
  workerUrl: string;
};

export type PostWizardWorkerLinkResponse = {
  projectId: string;
  memberId: string;
  name: string;
  workerUrl: string;
};

export type WizardDraftWorkerLinkWire = {
  memberId: string;
  name: string;
  workerUrl: string;
};

export type WizardWorkerLinkSees = {
  customer: boolean;
  amount: boolean;
};

export function publicTokenFromWorkerApiUrl(workerUrl: string): string {
  const trimmed = workerUrl.trim();
  if (!trimmed) return "";
  const path = trimmed.includes("://") ? new URL(trimmed).pathname : trimmed;
  const segment = path.replace(/\/+$/, "").split("/").filter(Boolean).pop();
  return segment ?? "";
}

export function wizardLinkMasterPublicUrl(workerUrl: string): string {
  const token = publicTokenFromWorkerApiUrl(workerUrl);
  return token ? repairProjectWorkerPublicUrl(token) : "";
}

export function personKeyFromLinkDisplayName(displayName: string): string {
  return personKeyFromAssignee({ kind: "link", displayName });
}

export function buildWizardWorkerLinkWireBody(
  input: PostWizardOfferInput & {
    linkMaster: { displayName: string };
    sees: WizardWorkerLinkSees;
  },
): Record<string, unknown> {
  const base = buildWizardOfferWireBody(input);
  return {
    ...base,
    linkMaster: { displayName: input.linkMaster.displayName.trim() },
    sees: input.sees,
  };
}

export function mergeWizardLinkMembers(
  current: Record<string, WizardLinkMemberRecord>,
  displayName: string,
  row: Pick<PostWizardWorkerLinkResponse, "memberId" | "workerUrl">,
): Record<string, WizardLinkMemberRecord> {
  const key = personKeyFromLinkDisplayName(displayName);
  return {
    ...current,
    [key]: { memberId: row.memberId, workerUrl: row.workerUrl },
  };
}

export function linkMembersFromDraftWorkerLinks(
  workerLinks: WizardDraftWorkerLinkWire[] | undefined,
  workAssignees: Record<string, WizardWorkAssignee>,
): Record<string, WizardLinkMemberRecord> {
  const links = workerLinks ?? [];
  if (!links.length) return {};
  const byName = new Map(links.map((l) => [l.name.trim().toLowerCase(), l]));
  const out: Record<string, WizardLinkMemberRecord> = {};
  for (const a of Object.values(workAssignees)) {
    if (a.kind !== "link") continue;
    const wire = byName.get(a.displayName.trim().toLowerCase());
    if (!wire) continue;
    const key = personKeyFromAssignee(a);
    out[key] = { memberId: wire.memberId, workerUrl: wire.workerUrl };
  }
  return out;
}

/** Восстановление linkMembers из ответа GET drafts/:id (источник истины — workerLinks). */
export function linkMembersFromWorkerLinksForRestore(
  workAssignees: Record<string, WizardWorkAssignee>,
  snapshotLinkMembers: Record<string, WizardLinkMemberRecord>,
  workerLinks: WizardDraftWorkerLinkWire[],
): Record<string, WizardLinkMemberRecord> {
  const byMemberId = new Map(workerLinks.map((l) => [l.memberId, l]));
  const byName = new Map(workerLinks.map((l) => [l.name.trim().toLowerCase(), l]));
  const out: Record<string, WizardLinkMemberRecord> = {};
  const seenKeys = new Set<string>();
  for (const a of Object.values(workAssignees)) {
    if (a.kind !== "link") continue;
    const key = personKeyFromAssignee(a);
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);
    const snap = snapshotLinkMembers[key];
    let wire =
      snap?.memberId && byMemberId.has(snap.memberId) ? byMemberId.get(snap.memberId)! : undefined;
    if (!wire) {
      wire = byName.get(a.displayName.trim().toLowerCase());
    }
    if (!wire) continue;
    out[key] = { memberId: wire.memberId, workerUrl: wire.workerUrl };
  }
  return out;
}

export function wizardLinkRecordForPerson(
  linkMembers: Record<string, WizardLinkMemberRecord>,
  person: WizardTeamPerson | { kind: "link"; name: string },
): WizardLinkMemberRecord | null {
  if (person.kind !== "link") return null;
  return linkMembers[personKeyFromLinkDisplayName(person.name)] ?? null;
}

export function serializeWorkAssigneesForDraft(
  assignees: Record<string, WizardWorkAssignee>,
): Record<string, WizardWorkAssignee> {
  return Object.fromEntries(
    Object.entries(assignees).map(([id, a]) => {
      if (a.kind === "partner") {
        return [id, { kind: "partner", partnerPublicId: a.partnerPublicId, name: a.name, city: a.city }];
      }
      if (a.kind === "employee") {
        return [
          id,
          {
            kind: "employee",
            employeePublicId: a.employeePublicId,
            name: a.name,
            roleLabel: a.roleLabel,
          },
        ];
      }
      return [id, { kind: "link", displayName: a.displayName }];
    }),
  );
}

export function parseWorkAssigneesFromDraft(
  raw: unknown,
): Record<string, WizardWorkAssignee> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: Record<string, WizardWorkAssignee> = {};
  for (const [workId, value] of Object.entries(raw)) {
    if (!value || typeof value !== "object") continue;
    const v = value as Record<string, unknown>;
    if (v.kind === "partner" && typeof v.partnerPublicId === "string" && typeof v.name === "string") {
      out[workId] = {
        kind: "partner",
        partnerPublicId: v.partnerPublicId,
        name: v.name,
        city: typeof v.city === "string" ? v.city : null,
      };
    } else if (
      v.kind === "employee" &&
      typeof v.employeePublicId === "string" &&
      typeof v.name === "string"
    ) {
      out[workId] = {
        kind: "employee",
        employeePublicId: v.employeePublicId,
        name: v.name,
        roleLabel: typeof v.roleLabel === "string" ? v.roleLabel : null,
      };
    } else if (v.kind === "link" && typeof v.displayName === "string") {
      out[workId] = { kind: "link", displayName: v.displayName };
    }
  }
  return out;
}

export function parseAssigneeSeesFromDraft(raw: unknown): Record<string, RepairProjectMemberSees> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: Record<string, RepairProjectMemberSees> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (!value || typeof value !== "object") continue;
    const v = value as Record<string, unknown>;
    if (typeof v.customer === "boolean" && typeof v.amount === "boolean") {
      out[key] = { customer: v.customer, amount: v.amount };
    }
  }
  return out;
}

export function parseLinkMembersFromDraft(
  raw: unknown,
): Record<string, WizardLinkMemberRecord> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: Record<string, WizardLinkMemberRecord> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (!value || typeof value !== "object") continue;
    const v = value as Record<string, unknown>;
    if (typeof v.memberId === "string" && typeof v.workerUrl === "string") {
      out[key] = { memberId: v.memberId, workerUrl: v.workerUrl };
    }
  }
  return out;
}