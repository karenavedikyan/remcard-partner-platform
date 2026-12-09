"use client";

import { useCallback, useEffect, useState } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RepairProjectFileUploadDialog } from "@/components/repair-projects/files/RepairProjectFileUploadDialog";
import { RepairProjectShowCustomerToggle } from "@/components/repair-projects/shared/RepairProjectShowCustomerToggle";
import {
  deleteRepairProjectFile,
  fetchRepairProjectFiles,
  patchRepairProjectFile,
  postRepairProjectFile,
} from "@/lib/repair-projects/api";
import type { RepairProjectDetailResponse } from "@/lib/repair-projects/detail-types";
import { formatIsoDateRu } from "@/lib/repair-projects/format";
import { moneyCanMutate } from "@/lib/repair-projects/money-logic";
import type { RepairProjectFilesResponse } from "@/lib/repair-projects/files-types";

type Props = {
  projectId: string;
  detail: RepairProjectDetailResponse;
  onSay: (message: string | null) => void;
};

export function RepairProjectDetailFilesTab({ projectId, detail, onSay }: Props) {
  const [files, setFiles] = useState<RepairProjectFilesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);

  const canMutate = moneyCanMutate(detail.viewer.isLead, detail.r.state);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setFiles(await fetchRepairProjectFiles(projectId));
    } catch {
      onSay("Не удалось загрузить вкладку «Файлы».");
      setFiles(null);
    } finally {
      setLoading(false);
    }
  }, [projectId, onSay]);

  useEffect(() => {
    void load();
  }, [load]);

  const runFiles = async (fn: () => Promise<RepairProjectFilesResponse>) => {
    setBusy(true);
    try {
      setFiles(await fn());
      return true;
    } catch {
      onSay("Не удалось сохранить изменения.");
      return false;
    } finally {
      setBusy(false);
    }
  };

  if (loading && !files) {
    return <p className="muted" data-testid="rt-files-loading">Загрузка…</p>;
  }
  if (!files) return null;

  return (
    <div className="stack rt-tabbody" data-testid="rt-tab-body-files">
      <section className="panel stack" data-testid="rt-documents">
        <div className="row between">
          <h3>Документы</h3>
          {canMutate ? (
            <RtButton
              className="rt-btn-sm"
              variant="ghost"
              disabled={busy}
              data-testid="rt-file-add"
              onClick={() => setUploadOpen(true)}
            >
              <RtIconByName name="plus" />
              Добавить файл
            </RtButton>
          ) : null}
        </div>
        {files.documents.length ? (
          files.documents.map((f) => (
            <div key={f.id} className="rt-row">
              <div className="rt-row-main">
                <strong>
                  <RtIconByName name="file-text" /> {f.name}
                </strong>
                <small>
                  {f.kind} · {formatIsoDateRu(f.date) ?? f.date}
                </small>
              </div>
              <a className="linkbtn rt-btn-sm" href={f.url} target="_blank" rel="noopener noreferrer">
                Открыть
              </a>
              {canMutate ? (
                <>
                  <RepairProjectShowCustomerToggle
                    checked={f.showToCustomer}
                    disabled={busy}
                    onChange={(showToCustomer) =>
                      void runFiles(() => patchRepairProjectFile(projectId, f.id, { showToCustomer }))
                    }
                  />
                  <RtButton
                    className="rt-btn-sm"
                    variant="ghost"
                    disabled={busy}
                    onClick={() => {
                      if (!window.confirm(`Удалить «${f.name}»?`)) return;
                      void runFiles(() => deleteRepairProjectFile(projectId, f.id));
                    }}
                  >
                    Удалить
                  </RtButton>
                </>
              ) : null}
            </div>
          ))
        ) : (
          <p className="muted">Файлов пока нет: договор, планировка, акты.</p>
        )}
      </section>

      <section className="panel stack" data-testid="rt-stage-photos">
        <h3>Фото по этапам</h3>
        {files.stagePhotos.length ? (
          <div className="rt-photos">
            {files.stagePhotos.map((p) => (
              <figure key={p.id} className="rt-photo">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt={p.title ?? "Фото этапа"} />
                <figcaption>
                  {p.title ?? "Фото"}
                  <small>
                    {p.stageName}
                    {p.showToCustomer ? " · видит заказчик" : ""}
                  </small>
                </figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <p className="muted">Фото добавляются внутри этапа: до, в процессе и после.</p>
        )}
      </section>

      <RepairProjectFileUploadDialog
        open={uploadOpen}
        busy={busy}
        onClose={() => setUploadOpen(false)}
        onSubmit={({ file, name, kind, date, showToCustomer }) => {
          const formData = new FormData();
          formData.append("file", file, file.name);
          formData.append("name", name);
          formData.append("kind", kind);
          formData.append("date", date);
          formData.append("showToCustomer", showToCustomer ? "true" : "false");
          return runFiles(() => postRepairProjectFile(projectId, formData));
        }}
      />
    </div>
  );
}