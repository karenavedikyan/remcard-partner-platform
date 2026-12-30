"use client";

import { useEffect, useId, useRef } from "react";
import {
  calcCrewTaskDeskPrimaryAction,
  calcCrewTaskDeskRowActions,
} from "@/lib/organization-calc-crew-tasks/desk-actions";
import {
} from "@/lib/organization-calc-crew-tasks/desk-logic";
import {
  organizationCalcCrewTaskStatusLabel,
  organizationCalcCrewTaskStatusTone,
} from "@/lib/organization-calc-crew-tasks/status";
import type {
  OrganizationCalcCrewTaskListItem,
  OrganizationCalcCrewTaskStatusAction,
} from "@/lib/organization-calc-crew-tasks/types";
import { calcCrewTaskPublicUrl } from "@/lib/organization-calc-crew-tasks/public-url";
import { formatIsoDateRu, formatRub } from "@/lib/repair-projects/format";
import { Button } from "@/components/ui/Button";
import { CopyButton } from "@/components/ui/CopyButton";
import { DealActionButton } from "./DoorQuoteDealRow";
import { DoorOrderDialogClose } from "./DoorOrderDialogClose";
import styles from "./door-quotes-desk.module.css";

type Props = {
  open: boolean;
  item: OrganizationCalcCrewTaskListItem | null;
  busyId: string | null;
  onClose: () => void;
  onAction: (id: string, action: OrganizationCalcCrewTaskStatusAction) => void;
  onOpenCalc?: (quoteId: string) => void;
  onOpenDoc: (item: OrganizationCalcCrewTaskListItem) => void;
};

export function DoorCrewTaskCardDialog({
  open,
  item,
  busyId,
  onClose,
  onAction,
  onOpenCalc,
  onOpenDoc,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && item && !dialog.open) {
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
    }
    if ((!open || !item) && dialog.open) {
      if (typeof dialog.close === "function") dialog.close();
      else dialog.removeAttribute("open");
    }
  }, [open, item]);

  if (!item) return null;

  const busy = busyId === item.id;
  const tone = organizationCalcCrewTaskStatusTone(item.status);
  const pillClass =
    tone === "accent"
      ? `${styles.statusPill} ${styles.statusPillAccent}`
      : tone === "good"
        ? `${styles.statusPill} ${styles.statusPillGood}`
        : styles.statusPill;
  const dateLabel = formatIsoDateRu(item.createdAt) ?? item.createdAt;
  const primary = calcCrewTaskDeskPrimaryAction(item.status);
  const metaLine = [item.context, dateLabel].filter(Boolean).join(" · ");
  const executorName = item.executor.trim();

  return (
    <dialog
      ref={dialogRef}
      className={`${styles.orderCardDialog} ${styles.orderCardDialogWide}`}
      aria-labelledby={titleId}
      data-testid="cd-task-card"
      onClose={onClose}
    >
      <div className={styles.orderCardBody} data-ch-embed>
        <header className={styles.orderCardHead}>
          <div className={styles.orderCardHeadMain}>
            <h2 id={titleId} data-testid="cd-task-detail-title">
              Задание · {executorName || "исполнитель не назначен"}
            </h2>
          </div>
          <DoorOrderDialogClose onClick={onClose} testId="cd-task-detail-close" />
        </header>

        <p className={styles.cdSum} data-testid="cd-task-detail-head">
          <span className={pillClass} data-testid="cd-task-detail-status">
            {organizationCalcCrewTaskStatusLabel(item.status)}
          </span>
          <span data-testid="cd-task-detail-meta">
            <strong>{item.title}</strong>
            {metaLine ? ` · ${metaLine}` : ""}
          </span>
        </p>

        <p className={styles.buyMeta}>
          Исполнитель: <strong>{item.executor.trim() || "не назначен"}</strong>
        </p>

        <section className={`${styles.chBt} ${styles.cdWorks}`} data-testid="cd-works">
          <div className={`${styles.chBtRow} ${styles.chBtHead} ${styles.chBtRowWorks}`} aria-hidden="true">
            <span>Работа</span>
            <span>Объём</span>
            <span>Оплата за ед.</span>
            <span>Сумма</span>
          </div>
          {item.works.map((w) => (
            <div key={`${w.name}-${w.qty}`} className={`${styles.chBtRow} ${styles.chBtRowWorks}`}>
              <strong>{w.name}</strong>
              <span>{`${w.qty} ${w.unit}`}</span>
              <span>{formatRub(w.price)}</span>
              <b>{formatRub(Math.round(w.qty * w.price))}</b>
            </div>
          ))}
          <div className={styles.chBtFoot} data-testid="cd-task-total">
            <span>Монтажникам итого</span>
            <strong>{formatRub(item.total)}</strong>
          </div>
        </section>

        <div className={styles.orderCardActions}>
          {item.quoteId && onOpenCalc ? (
            <button
              type="button"
              className={styles.chLink}
              data-testid="cd-task-calc"
              onClick={() => onOpenCalc(item.quoteId!)}
            >
              Открыть расчёт
            </button>
          ) : null}
          {item.token ? (
            <CopyButton
              value={calcCrewTaskPublicUrl(item.token)}
              label="Скопировать ссылку"
              variant="secondary"
              data-testid="cd-task-link"
            />
          ) : null}
          <Button
            type="button"
            variant="secondary"
            data-testid="cd-task-doc"
            onClick={() => onOpenDoc(item)}
          >
            Открыть задание
          </Button>
          {calcCrewTaskDeskRowActions(item.status)
            .filter((a) => a.action !== primary?.action)
            .map((def) => (
              <DealActionButton
                key={def.action}
                testId={`cd-task-action-${def.action}`}
                label={def.label}
                busy={busy}
                onClick={() => onAction(item.id, def.action)}
              />
            ))}
          {primary ? (
            <DealActionButton
              testId="cd-task-action-primary"
              label={primary.label}
              variant="primary"
              busy={busy}
              onClick={() => onAction(item.id, primary.action)}
            />
          ) : null}
        </div>
      </div>
    </dialog>
  );
}