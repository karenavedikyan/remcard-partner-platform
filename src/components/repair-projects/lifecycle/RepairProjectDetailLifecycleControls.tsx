"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import {
  deleteRepairProjectPurge,
  deleteRepairProjectTransfer,
  postRepairProjectArchive,
  fetchRepairProjectDetail,
  postRepairProjectCopy,
  postRepairProjectExport,
  postRepairProjectRestore,
  postRepairProjectTransfer,
  postRepairProjectTrash,
  postRepairProjectUnarchive,
} from "@/lib/repair-projects/api";
import type { RepairProjectDetailResponse } from "@/lib/repair-projects/detail-types";
import { repairProjectCanDownload } from "@/lib/repair-projects/lifecycle-logic";
import { repairProjectExportAllowsFull } from "@/lib/repair-projects/repair-project-viewer-rights";
import {
  repairProjectArchived,
  repairProjectInTrash,
} from "@/lib/repair-projects/project-route-logic";
import { REPAIR_PROJECTS_HREF, repairProjectPathWithSay } from "@/lib/repair-projects/routes";
import { repairProjectExportFallbackFilename } from "@/lib/repair-projects/export-filename";
import { remcardApiErrorCode } from "@/lib/repair-projects/remcard-api-error-code";
import { repairProjectApiErrorMessage } from "@/lib/repair-projects/m9-error-messages";
import { repairProjectTransferUrl, repairProjectXferMateCandidates } from "@/lib/repair-projects/transfer-logic";
import {
  RepairProjectArchiveDialog,
  RepairProjectDeleteDialog,
  RepairProjectExportDialog,
  RepairProjectPurgeDialog,
} from "@/components/repair-projects/lifecycle/RepairProjectLifecycleDialogs";
import {
  RepairProjectCopyDialog,
  RepairProjectTransferDialog,
  RepairProjectTransferLinkDialog,
  buildRepairProjectHeadMoreItems,
} from "@/components/repair-projects/lifecycle/RepairProjectM9Dialogs";
import { RtMoreMenu } from "@/components/repair-projects/shared/RtMoreMenu";
type Props = {
  projectId: string;
  detail: RepairProjectDetailResponse;
  onDetailChange: (next: RepairProjectDetailResponse) => void;
  onSay: (message: string | null) => void;
  /** Только для playwright-layout: меню «Ещё» открыто на первом кадре. */
  initialHeadMoreOpen?: boolean;
};

export function RepairProjectDetailLifecycleControls({
  projectId,
  detail,
  onDetailChange,
  onSay,
  initialHeadMoreOpen,
}: Props) {
  const router = useRouter();
  const { r, viewer } = detail;
  const isLead = viewer.isLead;
  const inTrash = repairProjectInTrash(r);
  const archived = repairProjectArchived(r);
  const pendingTransfer = r.pendingTransfer ?? null;
  const [busy, setBusy] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [purgeOpen, setPurgeOpen] = useState(false);
  const [copyOpen, setCopyOpen] = useState(false);
  const [xferOpen, setXferOpen] = useState(false);
  const [xferLinkOpen, setXferLinkOpen] = useState(false);

  const canDownload = repairProjectCanDownload({
    viewerRole: viewer.role ?? "observer",
    downloadForWorkers: r.downloadForWorkers ?? false,
  });

  const xferMates = useMemo(
    () => repairProjectXferMateCandidates(r, viewer),
    [r, viewer],
  );

  const transferUrl =
    pendingTransfer?.kind === "link" && pendingTransfer.token
      ? repairProjectTransferUrl(pendingTransfer.token)
      : "";

  const closeDialogs = () => {
    setArchiveOpen(false);
    setDeleteOpen(false);
    setPurgeOpen(false);
    setExportOpen(false);
    setCopyOpen(false);
    setXferOpen(false);
  };

  const runOk = async (fn: () => Promise<void>, ok: string) => {
    setBusy(true);
    try {
      await fn();
      onSay(ok);
    } catch {
      onSay("Не удалось выполнить действие. Повторите.");
    } finally {
      setBusy(false);
      closeDialogs();
    }
  };

  const runRefetchDetail = async (mutate: () => Promise<unknown>, ok: string) => {
    setBusy(true);
    try {
      await mutate();
      onDetailChange(await fetchRepairProjectDetail(projectId));
      onSay(ok);
    } catch {
      onSay("Не удалось выполнить действие. Повторите.");
    } finally {
      setBusy(false);
      closeDialogs();
    }
  };

  const downloadExport = async (body: Parameters<typeof postRepairProjectExport>[1]) => {
    setBusy(true);
    try {
      const { blob, filename } = await postRepairProjectExport(projectId, body);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download =
        filename ?? repairProjectExportFallbackFilename(r.name, body.version, body.format);
      a.click();
      URL.revokeObjectURL(url);
      const versionLabel = body.version === "full" ? "полная версия" : "для заказчика";
      const fmtLabel = body.format === "zip" ? "ZIP" : "PDF";
      onSay(
        `Файл «${r.name}» (${versionLabel}, ${fmtLabel}) скачан. Он открывается без сайта и входа.`,
      );
      setExportOpen(false);
    } catch {
      onSay("Не удалось скачать проект.");
    } finally {
      setBusy(false);
    }
  };

  const copyProject = async () => {
    setBusy(true);
    try {
      const created = await postRepairProjectCopy(projectId);
      setCopyOpen(false);
      router.push(
        repairProjectPathWithSay(
          created.id,
          "Копия создана как черновик. Укажите заказчика и адрес.",
        ),
      );
    } catch (caught) {
      const code = remcardApiErrorCode(caught);
      if (code === "not_lead" || code === "wrong_state") {
        onSay(repairProjectApiErrorMessage(caught, "Не удалось создать копию."));
      } else {
        onSay("Не удалось создать копию.");
      }
    } finally {
      setBusy(false);
    }
  };

  const submitTransfer = async (payload: { mode: "member" | "link"; memberId?: string }) => {
    setBusy(true);
    try {
      const body =
        payload.mode === "link"
          ? ({ to: "link" } as const)
          : ({ to: "member", memberId: payload.memberId ?? "" } as const);
      const next = await postRepairProjectTransfer(projectId, body);
      onDetailChange(next);
      setXferOpen(false);
      if (payload.mode === "link") {
        setXferLinkOpen(true);
        onSay("Ссылка создана. Проект остаётся у вас, пока его не примут.");
      } else {
        const who = next.r.pendingTransfer?.toName ?? "коллеге";
        onSay(`Передача отправлена: ${who}. Проект остаётся у вас, пока её не примут.`);
      }
    } catch (caught) {
      const code = remcardApiErrorCode(caught);
      if (code === "transfer_pending" || code === "transfer_bad_member") {
        onSay(repairProjectApiErrorMessage(caught, "Не удалось отправить передачу."));
        try {
          onDetailChange(await fetchRepairProjectDetail(projectId));
        } catch {
          // ignore refresh failure
        }
      } else {
        onSay(repairProjectApiErrorMessage(caught, "Не удалось отправить передачу."));
      }
    } finally {
      setBusy(false);
    }
  };

  const cancelTransfer = async () => {
    setBusy(true);
    try {
      await deleteRepairProjectTransfer(projectId);
      onDetailChange(await fetchRepairProjectDetail(projectId));
      onSay("Передача отменена. Проект остаётся у вас.");
    } catch {
      onSay("Не удалось отменить передачу.");
    } finally {
      setBusy(false);
    }
  };

  const moreItems = buildRepairProjectHeadMoreItems({
    archived,
    inTrash,
    pendingTransfer,
    onCopy: () => setCopyOpen(true),
    onTransferLink: () => setXferLinkOpen(true),
    onTransfer: () => setXferOpen(true),
    onTransferCancel: () => void cancelTransfer(),
    onArchive: () => setArchiveOpen(true),
    onRestore: () =>
      void runRefetchDetail(
        () => postRepairProjectUnarchive(projectId),
        "Проект возвращён из архива.",
      ),
    onDelete: () => setDeleteOpen(true),
  });

  const showLeadMenu = isLead && !inTrash;
  const showTrashLeadActs = isLead && inTrash;
  if (!canDownload && !showLeadMenu && !showTrashLeadActs) {
    return null;
  }

  return (
    <>
      <div className="rt-head-acts">
        {canDownload ? (
          <RtButton
            type="button"
            data-testid="rt-export"
            disabled={busy}
            onClick={() => setExportOpen(true)}
          >
            <RtIconByName name="download" />
            Скачать проект
          </RtButton>
        ) : null}
        {showLeadMenu ? (
          <RtMoreMenu
            testId="rt-head-more"
            defaultOpen={initialHeadMoreOpen}
            className="rt-more rt-head-more"
            summaryClassName="btn"
            summaryAriaLabel="Ещё действия с проектом"
            summaryLabel={
              <>
                <RtIconByName name="ellipsis" />
                Ещё
              </>
            }
          >
            {moreItems.map((item) => (
              <button key={item.key} type="button" data-testid={item.testId} onClick={item.onClick}>
                <RtIconByName name={item.icon} />
                {item.label}
              </button>
            ))}
          </RtMoreMenu>
        ) : null}
        {showTrashLeadActs ? (
          <>
            <RtButton
              type="button"
              variant="ghost"
              className="rt-btn-sm"
              disabled={busy}
              onClick={() =>
                void runRefetchDetail(
                  () => postRepairProjectRestore(projectId),
                  "Проект восстановлен из корзины.",
                )
              }
            >
              Восстановить
            </RtButton>
            <RtButton
              type="button"
              variant="ghost"
              className="rt-btn-sm danger"
              data-testid="rt-purge"
              disabled={busy}
              onClick={() => setPurgeOpen(true)}
            >
              Удалить сейчас
            </RtButton>
          </>
        ) : null}
      </div>

      <RepairProjectExportDialog
        open={exportOpen}
        projectName={r.name}
        viewerRole={viewer.role ?? "observer"}
        canExportFull={repairProjectExportAllowsFull(viewer.role, viewer)}
        busy={busy}
        onClose={() => setExportOpen(false)}
        onDownload={(body) => void downloadExport(body)}
      />
      <RepairProjectCopyDialog
        open={copyOpen}
        projectName={r.name}
        busy={busy}
        onClose={() => setCopyOpen(false)}
        onConfirm={() => void copyProject()}
      />
      <RepairProjectTransferDialog
        open={xferOpen}
        busy={busy}
        mates={xferMates}
        onClose={() => setXferOpen(false)}
        onSubmit={(body) => void submitTransfer(body)}
      />
      <RepairProjectTransferLinkDialog
        open={xferLinkOpen}
        projectName={r.name}
        transferUrl={transferUrl}
        busy={busy}
        onClose={() => setXferLinkOpen(false)}
      />
      <RepairProjectArchiveDialog
        open={archiveOpen}
        projectName={r.name}
        busy={busy}
        onClose={() => setArchiveOpen(false)}
        onConfirm={() =>
          void runOk(async () => {
            await postRepairProjectArchive(projectId);
            router.push(REPAIR_PROJECTS_HREF);
          }, "Проект в архиве. Вернуть его можно во вкладке «Архив».")
        }
      />
      <RepairProjectDeleteDialog
        open={deleteOpen}
        names={[r.name]}
        busy={busy}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() =>
          void runOk(async () => {
            await postRepairProjectTrash(projectId);
            router.push(REPAIR_PROJECTS_HREF);
          }, "Проект в корзине. Его можно восстановить в течение 7 дней.")
        }
      />
      <RepairProjectPurgeDialog
        open={purgeOpen}
        count={1}
        busy={busy}
        onClose={() => setPurgeOpen(false)}
        onConfirm={() =>
          void runOk(async () => {
            await deleteRepairProjectPurge(projectId);
            router.push(REPAIR_PROJECTS_HREF);
          }, "Проект удалён безвозвратно.")
        }
      />
    </>
  );
}