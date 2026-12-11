"use client";

import { useCallback, useMemo, useState } from "react";
import { RepairProjectWorkerLinkDialog } from "@/components/repair-projects/worker/RepairProjectWorkerLinkDialog";
import {
  mergeWorkerLinkIntoDetail,
  postRepairProjectWorkerLink,
  postRepairProjectWorkerLinkRevoke,
} from "@/lib/repair-projects/api";
import type { RepairProjectDetailResponse } from "@/lib/repair-projects/detail-types";
import {
  ensureWorkerLinkOnDetail,
  workerLinkExplicitlyRevoked,
  workerLinkPublicUrl,
} from "@/lib/repair-projects/worker-link-flow";

type Options = {
  projectId: string;
  detail: RepairProjectDetailResponse;
  onDetailChange: (next: RepairProjectDetailResponse) => void;
  onSay: (message: string | null) => void;
  canManage?: boolean;
};

export function useRepairProjectWorkerLinkDialog({
  projectId,
  detail,
  onDetailChange,
  onSay,
  canManage = true,
}: Options) {
  const [memberId, setMemberId] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const teamMember = useMemo(
    () => (memberId ? detail.r.team?.members.find((m) => m.id === memberId) : null),
    [detail, memberId],
  );
  const routeMember = useMemo(
    () => (memberId ? detail.r.members.find((m) => m.id === memberId) : null),
    [detail, memberId],
  );

  const memberName = teamMember?.name ?? routeMember?.displayName ?? "";
  const workerLink = teamMember?.workerLink ?? routeMember?.workerLink;

  const publicUrl = workerLinkPublicUrl(workerLink);
  const linkRevoked = workerLinkExplicitlyRevoked(workerLink);

  const openForMember = useCallback((id: string, options?: { banner?: string | null }) => {
    setMemberId(id);
    setBanner(options?.banner ?? null);
  }, []);

  const close = useCallback(() => {
    setMemberId(null);
    setBanner(null);
  }, []);

  const ensureWorkerLink = useCallback(async (): Promise<string | null> => {
    if (!memberId) return null;
    try {
      const { detail: next, publicUrl: url } = await ensureWorkerLinkOnDetail(
        projectId,
        detail,
        memberId,
      );
      onDetailChange(next);
      return url || null;
    } catch {
      onSay("Не удалось выдать ссылку мастеру.");
      return null;
    }
  }, [detail, memberId, onDetailChange, onSay, projectId]);

  const dialog =
    memberId && memberName ? (
      <RepairProjectWorkerLinkDialog
        open
        busy={busy}
        memberName={memberName}
        publicUrl={publicUrl}
        banner={banner}
        linkRevoked={linkRevoked}
        autoEnsureOnOpen
        onClose={close}
        onEnsureUrl={ensureWorkerLink}
        onCopied={() => onSay("Ссылка скопирована.")}
        onReissue={
          canManage
            ? async () => {
                setBusy(true);
                try {
                  const issued = await postRepairProjectWorkerLink(projectId, memberId);
                  onDetailChange(mergeWorkerLinkIntoDetail(detail, memberId, issued));
                  onSay("Ссылка перевыпущена. Старая перестанет открываться.");
                } catch {
                  onSay("Не удалось перевыпустить ссылку.");
                } finally {
                  setBusy(false);
                }
              }
            : undefined
        }
        onRevoke={
          canManage && publicUrl
            ? async () => {
                setBusy(true);
                try {
                  const revoked = await postRepairProjectWorkerLinkRevoke(projectId, memberId);
                  onDetailChange(mergeWorkerLinkIntoDetail(detail, memberId, revoked));
                  onSay("Ссылка мастера отозвана.");
                } catch {
                  onSay("Не удалось отозвать ссылку.");
                } finally {
                  setBusy(false);
                }
              }
            : undefined
        }
      />
    ) : null;

  return { openForMember, close, dialog, busy, setBusy };
}