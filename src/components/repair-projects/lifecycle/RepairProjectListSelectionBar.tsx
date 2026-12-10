"use client";

import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import type { RepairProjectListFilter } from "@/lib/repair-projects/types";

type Props = {
  filter: RepairProjectListFilter;
  selectedCount: number;
  shownCount: number;
  allSelected: boolean;
  onToggleAll: () => void;
  onArchive?: () => void;
  onUnarchive?: () => void;
  onTrash?: () => void;
  onRestore?: () => void;
  onPurge?: () => void;
};

export function RepairProjectListSelectionBar({
  filter,
  selectedCount,
  shownCount,
  allSelected,
  onToggleAll,
  onArchive,
  onUnarchive,
  onTrash,
  onRestore,
  onPurge,
}: Props) {
  const disabled = selectedCount === 0;
  const inTrash = filter === "trash";
  const inArchive = filter === "archive";

  return (
    <div className="rt-selbar" data-testid="rt-selbar">
      <label className="rt-selall">
        <input type="checkbox" checked={allSelected} onChange={onToggleAll} aria-label="Выбрать все" />
        <span>
          Выбрано: <b>{selectedCount}</b> из {shownCount}
        </span>
      </label>
      <div className="row">
        {inTrash ? (
          <>
            <RtButton type="button" disabled={disabled} data-testid="rt-bulk-undelete" onClick={onRestore}>
              Восстановить
            </RtButton>
            <RtButton
              type="button"
              className="danger"
              disabled={disabled}
              data-testid="rt-bulk-purge"
              onClick={onPurge}
            >
              <RtIconByName name="trash-2" />
              Удалить сейчас
            </RtButton>
          </>
        ) : inArchive ? (
          <>
            <RtButton type="button" disabled={disabled} onClick={onUnarchive}>
              Вернуть из архива
            </RtButton>
            <RtButton
              type="button"
              className="danger"
              disabled={disabled}
              data-testid="rt-bulk-delete"
              onClick={onTrash}
            >
              <RtIconByName name="trash-2" />
              Удалить
            </RtButton>
          </>
        ) : (
          <>
            <RtButton
              type="button"
              disabled={disabled}
              data-testid="rt-bulk-archive"
              onClick={onArchive}
            >
              <RtIconByName name="archive" />
              Архивировать
            </RtButton>
            <RtButton
              type="button"
              className="danger"
              disabled={disabled}
              data-testid="rt-bulk-delete"
              onClick={onTrash}
            >
              <RtIconByName name="trash-2" />
              Удалить
            </RtButton>
          </>
        )}
      </div>
    </div>
  );
}