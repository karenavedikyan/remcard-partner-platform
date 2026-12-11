"use client";

import { useEffect, useState } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtDialog } from "@/components/repair-projects/RtDialog";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RepairProjectCopyScopeNotices } from "@/components/repair-projects/lifecycle/RepairProjectCopyScopeNotices";
import { RepairProjectLinkShareBlock } from "@/components/repair-projects/shared/RepairProjectLinkShareBlock";
import { RtSpreadsheetFileButton } from "@/components/repair-projects/shared/RtSpreadsheetFileButton";
import type { RepairProjectTeamMemberRow } from "@/lib/repair-projects/team-types";
import {
  formatRepairProjectImportFileSize,
  repairProjectImportTooLargeMessage,
} from "@/lib/repair-projects/transfer-logic";

export type RepairProjectXferMode = "member" | "link";

type CopyDialogProps = {
  open: boolean;
  projectName: string;
  busy?: boolean;
  onClose: () => void;
  onConfirm: () => void;
  layoutInline?: boolean;
};

export function RepairProjectCopyDialog({
  open,
  projectName,
  busy,
  onClose,
  onConfirm,
  layoutInline,
}: CopyDialogProps) {
  return (
    <RtDialog
      open={open}
      title="Копия проекта"
      onClose={onClose}
      busy={busy}
      testId="rt-copy-dialog"
      layoutInline={layoutInline}
    >
      <div className="stack rt-dialog">
        <p className="small">
          Создадим новый проект «{projectName} (копия)» как черновик. Подходит для повторяющегося ремонта:
          структура и расчёты уже готовы.
        </p>
        <RepairProjectCopyScopeNotices />
        <div className="rt-dialog-foot">
          <RtButton type="button" onClick={onClose} disabled={busy}>
            Отмена
          </RtButton>
          <RtButton
            type="button"
            variant="primary"
            data-testid="rt-copy-yes"
            disabled={busy}
            onClick={onConfirm}
          >
            <RtIconByName name="copy" />
            Создать копию
          </RtButton>
        </div>
      </div>
    </RtDialog>
  );
}

type ImportDialogProps = {
  open: boolean;
  busy?: boolean;
  errorMessage?: string | null;
  onClose: () => void;
  onImport: (file: File) => void;
  /** Только для playwright-layout: подпись выбранного файла без интерактива. */
  layoutPreviewImportLabel?: string;
  layoutInline?: boolean;
};

export function RepairProjectImportDialog({
  open,
  busy,
  errorMessage,
  onClose,
  onImport,
  layoutPreviewImportLabel,
  layoutInline,
}: ImportDialogProps) {
  const [file, setFile] = useState<File | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setFile(null);
      setLocalError(null);
    }
  }, [open]);

  const pick = (next: File) => {
    setLocalError(null);
    if (next.size > 50 * 1024 * 1024) {
      setFile(null);
      setLocalError(repairProjectImportTooLargeMessage());
      return;
    }
    setFile(next);
  };

  const notice = localError ?? errorMessage;

  return (
    <RtDialog
      open={open}
      title="Загрузить проект из файла"
      onClose={onClose}
      busy={busy}
      testId="rt-import-dialog"
      layoutInline={layoutInline}
    >
      <div className="stack rt-dialog">
        <p className="small">
          Выберите ZIP-архив, скачанный из RemCard через «Скачать проект» в версии «Полная». Из него создадим
          новый проект-черновик, где вы ведущий.
        </p>
        <div className="rt-import" data-testid="rt-import-drop">
          <span className="rt-ico" aria-hidden>
            <RtIconByName name="file-archive" />
          </span>
          <div className="rt-import-text">
            <strong>ZIP-архив проекта</strong>
            <small data-rt-import-name>
              {file
                ? `${file.name} · ${formatRepairProjectImportFileSize(file.size)}`
                : layoutPreviewImportLabel ?? "Версия «Полная», до 50 МБ"}
            </small>
          </div>
          <div className="rt-import-acts">
            <RtSpreadsheetFileButton
              label="Выбрать файл"
              accept=".zip,application/zip"
              testId="rt-import-file"
              onPick={pick}
            />
          </div>
        </div>
        {notice ? (
          <div className="notice rt-note rt-import-err" role="alert">
            <RtIconByName name="info" />
            <span>{notice}</span>
          </div>
        ) : null}
        <RepairProjectCopyScopeNotices />
        <div className="rt-dialog-foot">
          <RtButton type="button" onClick={onClose} disabled={busy}>
            Отмена
          </RtButton>
          <RtButton
            type="button"
            variant="primary"
            data-testid="rt-import-yes"
            disabled={busy || !file}
            onClick={() => file && onImport(file)}
          >
            <RtIconByName name="upload" />
            Загрузить
          </RtButton>
        </div>
      </div>
    </RtDialog>
  );
}

type TransferDialogProps = {
  open: boolean;
  busy?: boolean;
  mates: RepairProjectTeamMemberRow[];
  onClose: () => void;
  onSubmit: (body: { mode: RepairProjectXferMode; memberId?: string }) => void;
  layoutInline?: boolean;
};

export function RepairProjectTransferDialog({
  open,
  busy,
  mates,
  onClose,
  onSubmit,
  layoutInline,
}: TransferDialogProps) {
  const matesAvailable = mates.length > 0;
  const [mode, setMode] = useState<RepairProjectXferMode>(() => (matesAvailable ? "member" : "link"));
  const [memberId, setMemberId] = useState(() => mates[0]?.id ?? "");

  useEffect(() => {
    if (!open) return;
    const nextMode: RepairProjectXferMode = matesAvailable ? "member" : "link";
    setMode(nextMode);
    setMemberId(mates[0]?.id ?? "");
  }, [open, mates, matesAvailable]);

  const linkMode = mode === "link";

  return (
    <RtDialog
      open={open}
      title="Передать проект"
      onClose={onClose}
      busy={busy}
      testId="rt-xfer-dialog"
      layoutInline={layoutInline}
    >
      <div className="stack rt-dialog">
        <p className="small">
          Новый ведущий получит проект целиком: команду, деньги, ссылки и журнал. Пока он не принял передачу,
          проект остаётся у вас.
        </p>
        <div className="stack">
          <b>Кому</b>
          <div className="rt-picks rt-picks--2">
            <button
              type="button"
              className={`rt-pick${mode === "member" ? " is-on" : ""}`}
              aria-pressed={mode === "member"}
              disabled={!matesAvailable || busy}
              data-testid="rt-xfer-team"
              onClick={() => matesAvailable && setMode("member")}
            >
              <strong>Коллега из команды</strong>
              <small>
                {matesAvailable
                  ? "участник проекта с аккаунтом RemCard"
                  : "в команде нет специалистов с аккаунтом RemCard"}
              </small>
            </button>
            <button
              type="button"
              className={`rt-pick${mode === "link" ? " is-on" : ""}`}
              aria-pressed={mode === "link"}
              disabled={busy}
              data-testid="rt-xfer-link"
              onClick={() => setMode("link")}
            >
              <strong>По ссылке</strong>
              <small>специалист RemCard не из команды</small>
            </button>
          </div>
        </div>
        {!linkMode && matesAvailable ? (
          <label className="field">
            Коллега
            <select
              data-testid="rt-xfer-mate"
              value={memberId}
              disabled={busy}
              onChange={(event) => setMemberId(event.target.value)}
            >
              {mates.map((mate) => (
                <option key={mate.id} value={mate.id}>
                  {mate.name} · {mate.roleLabel ?? "Исполнитель"}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <div className="notice rt-note">
          <RtIconByName name="info" />
          <span>
            {linkMode ? "Ссылка одноразовая и действует 7 дней. " : ""}
            После принятия вы станете исполнителем по своим задачам. Вернуть проект сможет только новый
            ведущий.
          </span>
        </div>
        <div className="rt-dialog-foot">
          <RtButton type="button" onClick={onClose} disabled={busy}>
            Отмена
          </RtButton>
          <RtButton
            type="button"
            variant="primary"
            data-testid="rt-xfer-yes"
            disabled={busy || (!linkMode && !memberId)}
            onClick={() =>
              onSubmit(linkMode ? { mode: "link" } : { mode: "member", memberId })
            }
          >
            <RtIconByName name={linkMode ? "link" : "send"} />
            {linkMode ? "Создать ссылку" : "Отправить"}
          </RtButton>
        </div>
      </div>
    </RtDialog>
  );
}

type TransferLinkDialogProps = {
  open: boolean;
  projectName: string;
  transferUrl: string;
  busy?: boolean;
  onClose: () => void;
  layoutInline?: boolean;
};

export function RepairProjectTransferLinkDialog({
  open,
  projectName,
  transferUrl,
  busy,
  onClose,
  layoutInline,
}: TransferLinkDialogProps) {
  return (
    <RtDialog
      open={open}
      title="Ссылка для передачи проекта"
      onClose={onClose}
      busy={busy}
      testId="rt-xfer-link-dialog"
      layoutInline={layoutInline}
    >
      <div className="stack rt-dialog">
        <p className="small">
          Отправьте ссылку специалисту RemCard. Он войдёт в свой кабинет, увидит проект «{projectName}» и
          примет его. Ссылка одноразовая и действует 7 дней.
        </p>
        <RepairProjectLinkShareBlock
          publicUrl={transferUrl}
          inputId="rt-xfer-url"
          busy={busy}
          testIdCopy="rt-xfer-copy"
          showMail={false}
          copyWithIcon
          messengerShareText={`Передаю вам проект «${projectName}» в RemCard`}
        />
        <small>Пока проект не принят, он остаётся у вас. Отменить передачу можно в меню «Ещё».</small>
      </div>
    </RtDialog>
  );
}

type TransferIncomingDialogProps = {
  open: boolean;
  fromName: string;
  projectName: string;
  busy?: boolean;
  onClose: () => void;
  onDecline: () => void;
  onAccept: () => void;
  layoutInline?: boolean;
};

export function RepairProjectTransferIncomingDialog({
  open,
  fromName,
  projectName,
  busy,
  onClose,
  onDecline,
  onAccept,
  layoutInline,
}: TransferIncomingDialogProps) {
  return (
    <RtDialog
      open={open}
      title="Вам передают проект"
      onClose={onClose}
      busy={busy}
      testId="rt-xfer-in-dialog"
      layoutInline={layoutInline}
    >
      <div className="stack rt-dialog">
        <p className="small">
          {fromName} передаёт вам проект «{projectName}». После принятия вы станете ведущим.
        </p>
        <div className="notice rt-note">
          <RtIconByName name="info" />
          <span>
            <b>Перейдёт к вам:</b> команда, деньги, ссылки и журнал проекта. Прежний ведущий останется
            исполнителем по своим задачам.
          </span>
        </div>
        <div className="rt-dialog-foot">
          <RtButton type="button" data-testid="rt-xfer-in-no" disabled={busy} onClick={onDecline}>
            Отказаться
          </RtButton>
          <RtButton type="button" variant="primary" data-testid="rt-xfer-in-yes" disabled={busy} onClick={onAccept}>
            <RtIconByName name="check" />
            Принять
          </RtButton>
        </div>
      </div>
    </RtDialog>
  );
}

type TransferInvalidDialogProps = {
  open: boolean;
  message: string;
  onClose: () => void;
  layoutInline?: boolean;
};

export function RepairProjectTransferInvalidDialog({
  open,
  message,
  onClose,
  layoutInline,
}: TransferInvalidDialogProps) {
  return (
    <RtDialog
      open={open}
      title="Ссылка недействительна"
      onClose={onClose}
      testId="rt-xfer-invalid-dialog"
      layoutInline={layoutInline}
    >
      <div className="stack rt-dialog">
        <p className="small">{message}</p>
        <div className="rt-dialog-foot">
          <RtButton type="button" variant="primary" data-testid="rt-xfer-invalid-ok" onClick={onClose}>
            Понятно
          </RtButton>
        </div>
      </div>
    </RtDialog>
  );
}

type HeadMoreMenuItem = {
  key: string;
  icon: string;
  label: string;
  testId: string;
  onClick: () => void;
};

export function buildRepairProjectHeadMoreItems(input: {
  archived: boolean;
  inTrash: boolean;
  pendingTransfer: { kind: "member" | "link" } | null;
  onCopy: () => void;
  onTransferLink: () => void;
  onTransfer: () => void;
  onTransferCancel: () => void;
  onArchive: () => void;
  onRestore: () => void;
  onDelete: () => void;
}): HeadMoreMenuItem[] {
  const items: HeadMoreMenuItem[] = [];
  if (!input.archived && !input.inTrash) {
    items.push({
      key: "copy",
      icon: "copy",
      label: "Создать копию",
      testId: "rt-copy",
      onClick: input.onCopy,
    });
    if (input.pendingTransfer?.kind === "link") {
      items.push({
        key: "xfer-link",
        icon: "link",
        label: "Ссылка для передачи",
        testId: "rt-xfer-link-open",
        onClick: input.onTransferLink,
      });
    }
    if (input.pendingTransfer) {
      items.push({
        key: "xfer-cancel",
        icon: "undo-2",
        label: "Отменить передачу",
        testId: "rt-xfer-cancel",
        onClick: input.onTransferCancel,
      });
    } else {
      items.push({
        key: "xfer",
        icon: "send",
        label: "Передать проект",
        testId: "rt-xfer",
        onClick: input.onTransfer,
      });
    }
  }
  if (input.archived) {
    items.push({
      key: "restore",
      icon: "archive-restore",
      label: "Вернуть из архива",
      testId: "rt-restore",
      onClick: input.onRestore,
    });
  } else if (!input.inTrash) {
    items.push({
      key: "archive",
      icon: "archive",
      label: "Архивировать",
      testId: "rt-archive",
      onClick: input.onArchive,
    });
  }
  if (!input.inTrash) {
    items.push({
      key: "delete",
      icon: "trash-2",
      label: "Удалить",
      testId: "rt-delete",
      onClick: input.onDelete,
    });
  }
  return items;
}
