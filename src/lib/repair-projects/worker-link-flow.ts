import {
  mergeWorkerLinkIntoDetail,
  postRepairProjectAssign,
  postRepairProjectWorkerLink,
} from "@/lib/repair-projects/api";
import { RemcardApiError } from "@/lib/api-client";
import type { RepairProjectDetailResponse } from "@/lib/repair-projects/detail-types";
import { repairProjectApiErrorMessage } from "@/lib/repair-projects/m9-error-messages";
import { remcardApiErrorCode } from "@/lib/repair-projects/remcard-api-error-code";
import type { PostRepairProjectAssignBody } from "@/lib/repair-projects/team-types";
import { repairProjectWorkerPublicUrl } from "@/lib/repair-projects/worker-public-ui";
import type { RepairProjectWorkerLink } from "@/lib/repair-projects/worker-types";

export const ASSIGN_LINK_MASTER_DUPLICATE_MESSAGE =
  "Такой мастер уже в команде. Выберите его в списке выше или назовите иначе.";

export const WORKER_LINK_AFTER_ASSIGN_BANNER =
  "Задачи поручены. Отправьте ссылку мастеру - без неё он не попадёт в проект.";

const LINK_DUPLICATE_CODES = new Set([
  "link_master_duplicate",
  "link_master_exists",
  "assign_link_master_duplicate",
  "repair_project_link_master_duplicate",
]);

export function workerLinkHasActiveToken(link: RepairProjectWorkerLink | null | undefined): boolean {
  return Boolean(link?.publicToken && !link.tokenRevokedAt);
}

export function workerLinkExplicitlyRevoked(link: RepairProjectWorkerLink | null | undefined): boolean {
  return Boolean(link?.tokenRevokedAt);
}

export function workerLinkPublicUrl(link: RepairProjectWorkerLink | null | undefined): string {
  if (!workerLinkHasActiveToken(link) || !link?.publicToken) return "";
  return repairProjectWorkerPublicUrl(link.publicToken);
}

export function isAssignLinkMasterDuplicateError(caught: unknown): boolean {
  const code = remcardApiErrorCode(caught);
  if (code && LINK_DUPLICATE_CODES.has(code)) return true;
  if (!(caught instanceof RemcardApiError)) return false;
  const msg = caught.message.toLowerCase();
  return msg.includes("мастер") && msg.includes("уже") && msg.includes("команд");
}

export function findNewLinkMasterMember(
  beforeMemberIds: Set<string>,
  detail: RepairProjectDetailResponse,
  displayName: string,
) {
  const target = displayName.trim().toLowerCase();
  const members = detail.r.team?.members ?? [];
  const added = members.filter((m) => !beforeMemberIds.has(m.id) && m.access === "by_link");
  const byName = added.find((m) => m.name.trim().toLowerCase() === target);
  return byName ?? added[0] ?? null;
}

export type RepairProjectAssignSubmitResult =
  | {
      ok: true;
      sayMessage: string;
      workerLinkTarget?: { memberId: string; memberName: string };
    }
  | { ok: false; linkDuplicate?: boolean; message?: string };

export type RepairProjectAssignFlowResult =
  | {
      ok: true;
      detail: RepairProjectDetailResponse;
      workerLinkTarget?: { memberId: string; memberName: string };
      sayMessage: string;
    }
  | { ok: false; linkDuplicate: true }
  | { ok: false; linkDuplicate?: false; message: string };

export async function runRepairProjectAssignFlow(
  projectId: string,
  before: RepairProjectDetailResponse,
  body: PostRepairProjectAssignBody,
): Promise<RepairProjectAssignFlowResult> {
  const beforeIds = new Set((before.r.team?.members ?? []).map((m) => m.id));
  try {
    let detail = await postRepairProjectAssign(projectId, body);
    let workerLinkTarget: { memberId: string; memberName: string } | undefined;
    const linkName = body.linkMaster?.displayName?.trim();
    if (linkName) {
      const member =
        findNewLinkMasterMember(beforeIds, detail, linkName) ??
        detail.r.team?.members.find(
          (m) => m.access === "by_link" && m.name.trim().toLowerCase() === linkName.toLowerCase(),
        ) ??
        null;
      if (member) {
        const issued = await postRepairProjectWorkerLink(projectId, member.id);
        detail = mergeWorkerLinkIntoDetail(detail, member.id, issued);
        workerLinkTarget = { memberId: member.id, memberName: member.name };
      }
    }
    const sayMessage = workerLinkTarget
      ? WORKER_LINK_AFTER_ASSIGN_BANNER
      : "Задачи поручены. Исполнитель увидит их в «Моих задачах».";
    return { ok: true, detail, workerLinkTarget, sayMessage };
  } catch (caught) {
    if (isAssignLinkMasterDuplicateError(caught)) {
      return { ok: false, linkDuplicate: true };
    }
    return {
      ok: false,
      message: repairProjectApiErrorMessage(caught, "Не удалось поручить задачи."),
    };
  }
}

export async function ensureWorkerLinkOnDetail(
  projectId: string,
  detail: RepairProjectDetailResponse,
  memberId: string,
): Promise<{ detail: RepairProjectDetailResponse; publicUrl: string }> {
  const issued = await postRepairProjectWorkerLink(projectId, memberId);
  const next = mergeWorkerLinkIntoDetail(detail, memberId, issued);
  const url = workerLinkPublicUrl(
    next.r.team?.members.find((m) => m.id === memberId)?.workerLink ??
      next.r.members.find((m) => m.id === memberId)?.workerLink,
  );
  return { detail: next, publicUrl: url };
}