"use client";

import { useMemo, useState } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtDialog } from "@/components/repair-projects/RtDialog";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import type {
  RepairProjectExportFormat,
  RepairProjectExportVersion,
} from "@/lib/repair-projects/lifecycle-types";
import { repairProjectCanDownloadFull } from "@/lib/repair-projects/lifecycle-logic";
import type { RepairProjectViewerRole } from "@/lib/repair-projects/types";

type DeleteProps = {
  open: boolean;
  names: string[];
  busy?: boolean;
  onClose: () => void;
  onConfirm: () => void;
};

export function RepairProjectDeleteDialog({ open, names, busy, onClose, onConfirm }: DeleteProps) {
  const title = names.length > 1 ? `Удалить проекты: ${names.length}?` : "Удалить проект?";
  return (
    <RtDialog open={open} title={title} onClose={onClose} busy={busy} testId="rt-delete-dialog">
      <div className="stack rt-dialog">
        <p className="small">
          Вы точно хотите удалить? Проекты попадут в корзину и через 7 дней будут удалены безвозвратно,
          вместе с этапами, расчётами, заявками, фото и файлами. Ссылки заказчикам и продавцам перестанут
          открываться. До этого срока проект можно восстановить из корзины. Чтобы сохранить данные навсегда,
          сначала скачайте проект.
        </p>
        {names.length ? (
          <ul className="rt-delist">
            {names.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
        ) : null}
        <div className="rt-dialog-foot">
          <RtButton type="button" onClick={onClose} disabled={busy}>
            Нет, оставить
          </RtButton>
          <RtButton type="button" className="danger" data-testid="rt-delete-yes" disabled={busy} onClick={onConfirm}>
            <RtIconByName name="trash-2" />
            Да, удалить
          </RtButton>
        </div>
      </div>
    </RtDialog>
  );
}

type ArchiveProps = {
  open: boolean;
  projectName: string;
  busy?: boolean;
  onClose: () => void;
  onConfirm: () => void;
};

export function RepairProjectArchiveDialog({
  open,
  projectName,
  busy,
  onClose,
  onConfirm,
}: ArchiveProps) {
  return (
    <RtDialog open={open} title="Архивировать проект?" onClose={onClose} busy={busy} testId="rt-archive-dialog">
      <div className="stack rt-dialog">
        <p className="small">
          Проект «{projectName}» уйдёт в архив: исчезнет из списка, задач и покупок. Данные, расчёты и фото
          сохранятся, ссылки заказчику и продавцам перестанут открываться. Вернуть проект можно в любой
          момент: «Проекты» → «Архив».
        </p>
        <div className="rt-dialog-foot">
          <RtButton type="button" onClick={onClose} disabled={busy}>
            Отмена
          </RtButton>
          <RtButton
            type="button"
            variant="primary"
            data-testid="rt-archive-yes"
            disabled={busy}
            onClick={onConfirm}
          >
            <RtIconByName name="archive" />
            Архивировать
          </RtButton>
        </div>
      </div>
    </RtDialog>
  );
}

type PurgeProps = {
  open: boolean;
  count: number;
  busy?: boolean;
  onClose: () => void;
  onConfirm: () => void;
};

export function RepairProjectPurgeDialog({ open, count, busy, onClose, onConfirm }: PurgeProps) {
  return (
    <RtDialog open={open} title="Удалить навсегда?" onClose={onClose} busy={busy} testId="rt-purge-dialog">
      <div className="stack rt-dialog">
        <p className="small">Проектов: {count}. Восстановить их после этого будет нельзя.</p>
        <div className="rt-dialog-foot">
          <RtButton type="button" onClick={onClose} disabled={busy}>
            Нет, оставить
          </RtButton>
          <RtButton type="button" className="danger" data-testid="rt-purge-yes" disabled={busy} onClick={onConfirm}>
            Да, удалить навсегда
          </RtButton>
        </div>
      </div>
    </RtDialog>
  );
}

type ExportProps = {
  open: boolean;
  projectName: string;
  viewerRole: RepairProjectViewerRole;
  canExportFull?: boolean;
  busy?: boolean;
  onClose: () => void;
  onDownload: (body: { version: RepairProjectExportVersion; format: RepairProjectExportFormat }) => void;
};

export function RepairProjectExportDialog({
  open,
  projectName,
  viewerRole,
  canExportFull,
  busy,
  onClose,
  onDownload,
}: ExportProps) {
  const [version, setVersion] = useState<RepairProjectExportVersion>("customer");
  const [format, setFormat] = useState<RepairProjectExportFormat>("pdf");
  const canFull =
    canExportFull !== undefined ? canExportFull : repairProjectCanDownloadFull(viewerRole);
  const client = version === "customer";
  const zip = format === "zip";

  const contentsNote = useMemo(() => {
    const customerPart = client
      ? "смета для заказчика, принятые работы, фото «для заказчика»"
      : "расчёты и смета, покупки, расходы и деньги, команда, все фото и файлы";
  const zipPart = zip
      ? "; в архиве также таблица Excel со сметой и покупками, папка с фото и файл project.json для переноса"
      : "";
    return `Войдёт: сведения о проекте, этапы и задачи, ${customerPart}${zipPart}.`;
  }, [client, zip]);

  const pick = (
    key: "ver" | "fmt",
    value: string,
    title: string,
    sub: string,
    active: boolean,
    onPick: () => void,
  ) => (
    <button
      key={`${key}-${value}`}
      type="button"
      className={`rt-pick${active ? " is-on" : ""}`}
      aria-pressed={active}
      data-testid={`rt-exp-${key}-${value}`}
      onClick={onPick}
    >
      <strong>{title}</strong>
      <small>{sub}</small>
    </button>
  );

  return (
    <RtDialog open={open} title="Скачать проект" onClose={onClose} busy={busy} testId="rt-export-dialog">
      <div className="stack rt-dialog">
        <p className="small">
          Файл можно отправить заказчику или команде. Он открывается без сайта, входа и интернета: данные
          берутся из проекта «{projectName}» на момент скачивания.
        </p>
        <div className="stack">
          <b>Версия</b>
          <div className="rt-picks rt-picks--2">
            {pick("ver", "client", "Для заказчика", "только то, что отмечено «Показать заказчику»", client, () =>
              setVersion("customer"),
            )}
            {canFull
              ? pick("ver", "full", "Полная", "всё, включая ваши расходы и закупочные цены", !client, () =>
                  setVersion("full"),
                )
              : null}
          </div>
        </div>
        <div className="stack">
          <b>Формат</b>
          <div className="rt-picks rt-picks--2">
            {pick("fmt", "pdf", "PDF", "один файл для чтения и отправки", format === "pdf", () =>
              setFormat("pdf"),
            )}
            {pick("fmt", "zip", "Архив ZIP", "PDF, таблица Excel, фото и файл данных", zip, () =>
              setFormat("zip"),
            )}
          </div>
        </div>
        <div className="notice rt-note">
          <RtIconByName name="info" />
          <span>
            <b>{contentsNote}</b>
          </span>
        </div>
        <small>
          {client
            ? "Адрес объекта и контакты заказчика включены, только если вы их указали в проекте."
            : "Полную версию не отправляйте заказчику: в ней ваши внутренние цены и расходы."}
        </small>
        <div className="rt-dialog-foot">
          <RtButton type="button" onClick={onClose} disabled={busy}>
            Отмена
          </RtButton>
          <RtButton
            type="button"
            variant="primary"
            data-testid="rt-export-go"
            disabled={busy}
            onClick={() => onDownload({ version, format })}
          >
            <RtIconByName name="download" />
            Скачать {zip ? "ZIP" : "PDF"}
          </RtButton>
        </div>
      </div>
    </RtDialog>
  );
}