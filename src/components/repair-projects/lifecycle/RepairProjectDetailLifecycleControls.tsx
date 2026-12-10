"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RtPill } from "@/components/repair-projects/RtPill";
import {
  deleteRepairProjectPurge,
  postRepairProjectArchive,
  postRepairProjectExport,
  postRepairProjectRestore,
  postRepairProjectTrash,
  postRepairProjectUnarchive,
} from "@/lib/repair-projects/api";
import type { RepairProjectDetailResponse } from "@/lib/repair-projects/detail-types";
import { repairProjectCanDownload } from "@/lib/repair-projects/lifecycle-logic";
import {
  RepairProjectArchiveDialog,
  RepairProjectDeleteDialog,
  RepairProjectExportDialog,
  RepairProjectPurgeDialog,
} from "@/components/repair-projects/lifecycle/RepairProjectLifecycleDialogs";
import { REPAIR_PROJECTS_HREF } from "@/lib/repair-projects/routes";

type Props = {
  projectId: string;
  detail: RepairProjectDetailResponse;
  onDetailChange: (next: RepairProjectDetailResponse) => void;
  onSay: (message: string | null) => void;
};

export function RepairProjectDetailLifecycleControls({
  projectId,
  detail,
  onDetailChange,
  onSay,
}: Props) {
  const router = useRouter();
  const { r, viewer } = detail;
  const isLead = viewer.isLead;
  const inTrash = Boolean(r.deletedAt);
  const archived = Boolean(r.archivedAt);
  const [busy, setBusy] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [purgeOpen, setPurgeOpen] = useState(false);

  const canDownload = repairProjectCanDownload({
    viewerRole: viewer.role ?? "observer",
    downloadForWorkers: r.downloadForWorkers ?? false,
  });

  const run = async (fn: () => Promise<RepairProjectDetailResponse | void>, ok: string) => {
    setBusy(true);
    try {
      const next = await fn();
      if (next) onDetailChange(next);
      onSay(ok);
    } catch {
      onSay("Не удалось выполнить действие. Повторите.");
    } finally {
      setBusy(false);
      setArchiveOpen(false);
      setDeleteOpen(false);
      setPurgeOpen(false);
      setExportOpen(false);
    }
  };

  const downloadExport = async (body: Parameters<typeof postRepairProjectExport>[1]) => {
    setBusy(true);
    try {
      const { blob, filename } = await postRepairProjectExport(projectId, body);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename ?? `${r.name}.${body.format === "zip" ? "zip" : "pdf"}`;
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

  return (
    <>
      {canDownload ? (
        <RtButton
          type="button"
          variant="ghost"
          className="rt-btn-sm"
          data-testid="rt-export"
          disabled={busy}
          onClick={() => setExportOpen(true)}
        >
          <RtIconByName name="download" />
          Скачать проект
        </RtButton>
      ) : null}
      {isLead && !inTrash ? (
        <RtButton
          type="button"
          variant="ghost"
          className="rt-btn-sm"
          data-testid="rt-delete"
          disabled={busy}
          onClick={() => setDeleteOpen(true)}
        >
          <RtIconByName name="trash-2" />
          Удалить
        </RtButton>
      ) : null}
      {isLead ? (
        archived ? (
          <RtButton
            type="button"
            variant="ghost"
            className="rt-btn-sm"
            data-testid="rt-restore"
            disabled={busy}
            onClick={() =>
              void run(() => postRepairProjectUnarchive(projectId), "Проект возвращён из архива.")
            }
          >
            Вернуть из архива
          </RtButton>
        ) : inTrash ? (
          <>
            <RtButton
              type="button"
              variant="ghost"
              className="rt-btn-sm"
              disabled={busy}
              onClick={() =>
                void run(() => postRepairProjectRestore(projectId), "Проект восстановлен из корзины.")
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
        ) : (
          <RtButton
            type="button"
            variant="ghost"
            className="rt-btn-sm"
            data-testid="rt-archive"
            disabled={busy}
            onClick={() => setArchiveOpen(true)}
          >
            <RtIconByName name="archive" />
            Архивировать
          </RtButton>
        )
      ) : null}

      <RepairProjectExportDialog
        open={exportOpen}
        projectName={r.name}
        viewerRole={viewer.role ?? "observer"}
        busy={busy}
        onClose={() => setExportOpen(false)}
        onDownload={(body) => void downloadExport(body)}
      />
      <RepairProjectArchiveDialog
        open={archiveOpen}
        projectName={r.name}
        busy={busy}
        onClose={() => setArchiveOpen(false)}
        onConfirm={() =>
          void run(async () => {
            const next = await postRepairProjectArchive(projectId);
            router.push(REPAIR_PROJECTS_HREF);
            return next;
          }, "Проект в архиве. Вернуть его можно во вкладке «Архив».")
        }
      />
      <RepairProjectDeleteDialog
        open={deleteOpen}
        names={[r.name]}
        busy={busy}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() =>
          void run(async () => {
            const next = await postRepairProjectTrash(projectId);
            router.push(REPAIR_PROJECTS_HREF);
            return next;
          }, "Проект в корзине. Его можно восстановить в течение 7 дней.")
        }
      />
      <RepairProjectPurgeDialog
        open={purgeOpen}
        count={1}
        busy={busy}
        onClose={() => setPurgeOpen(false)}
        onConfirm={() =>
          void run(async () => {
            await deleteRepairProjectPurge(projectId);
            router.push(REPAIR_PROJECTS_HREF);
          }, "Проект удалён безвозвратно.")
        }
      />
    </>
  );
}