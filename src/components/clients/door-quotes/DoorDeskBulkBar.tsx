"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import type { DoorDeskBucket } from "@/lib/organization-door-desk-lifecycle/types";
import styles from "./door-quotes-desk.module.css";

type Props = {
  bucket: DoorDeskBucket;
  selectedCount: number;
  rowCount: number;
  allSelected: boolean;
  canManageArchive: boolean;
  canDelete: boolean;
  busy?: boolean;
  onToggleAll: () => void;
  onClear: () => void;
  onArchive?: () => void;
  onUnarchive?: () => void;
  onTrash?: () => void;
  onRestore?: () => void;
  onPurge?: () => void;
  /** Доп. массовые действия (ответственный, состояние и т.д.) — в одной панели с кнопками. */
  trailingActs?: ReactNode;
};

export function DoorDeskBulkBar({
  bucket,
  selectedCount,
  rowCount,
  allSelected,
  canManageArchive,
  canDelete,
  busy,
  onToggleAll,
  onClear,
  onArchive,
  onUnarchive,
  onTrash,
  onRestore,
  onPurge,
  trailingActs,
}: Props) {
  if (!rowCount) return null;

  const head = (
    <div className={styles.bulkHead}>
      <label className={styles.bulkAll}>
        <input
          type="checkbox"
          checked={allSelected && selectedCount > 0}
          onChange={onToggleAll}
          data-testid="cd-all"
          aria-label="Выбрать все"
        />
        <span data-testid="cd-count">
          {selectedCount ? `Выбрано: ${selectedCount}` : "Выбрать все"}
        </span>
      </label>
      {selectedCount ? (
        <button type="button" className={styles.bulkClear} data-testid="cd-bulk-clear" onClick={onClear}>
          Сбросить
        </button>
      ) : null}
    </div>
  );

  if (!selectedCount) {
    return (
      <div className={styles.bulk} data-testid="cd-bulk">
        {head}
      </div>
    );
  }

  const btn = (
    testId: string,
    label: string,
    icon: string,
    onClick: (() => void) | undefined,
    primary?: boolean,
  ) =>
    onClick ? (
      <Button
        key={testId}
        type="button"
        variant={primary ? "primary" : "secondary"}
        data-testid={testId}
        disabled={busy}
        onClick={onClick}
      >
        <RtIconByName name={icon as "archive"} aria-hidden />
        <span>{label}</span>
      </Button>
    ) : null;

  let acts: ReactNode = null;
  if (bucket === "trash") {
    acts = (
      <>
        {btn("cd-bulk-restore", "Восстановить", "rotate-ccw", onRestore, true)}
        {canDelete ? btn("cd-bulk-purge", "Удалить навсегда", "trash-2", onPurge) : null}
      </>
    );
  } else if (bucket === "arch") {
    acts = (
      <>
        {btn("cd-bulk-unarch", "Вернуть из архива", "rotate-ccw", onUnarchive, true)}
        {canDelete ? btn("cd-bulk-del", "Удалить", "trash-2", onTrash) : null}
      </>
    );
  } else {
    acts = (
      <>
        {canManageArchive ? btn("cd-bulk-arch", "В архив", "archive", onArchive) : null}
        {canDelete ? btn("cd-bulk-del", "Удалить", "trash-2", onTrash) : null}
      </>
    );
  }

  return (
    <div className={`${styles.bulk} ${styles.bulkOn}`} data-testid="cd-bulk">
      {head}
      <div className={styles.bulkActs}>
        {acts}
        {trailingActs}
      </div>
    </div>
  );
}