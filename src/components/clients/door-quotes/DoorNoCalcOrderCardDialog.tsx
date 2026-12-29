"use client";

import { useEffect, useId, useRef } from "react";
import {
  doorQuoteDeskStatusLabel,
  doorQuoteDeskStatusTone,
} from "@/lib/organization-door-quotes/desk-status";
import {
  DOOR_ORDER_NO_CALC_CARD_HINT,
  doorOrderCardClientLabel,
  doorOrderCardPhoneLabel,
  doorOrderCardSumLabel,
} from "@/lib/organization-door-quotes/order-logic";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { Button } from "@/components/ui/Button";
import { DealActionButton } from "./DoorQuoteDealRow";
import { DoorOrderDialogClose } from "./DoorOrderDialogClose";
import styles from "./door-quotes-desk.module.css";

type Props = {
  open: boolean;
  item: OrganizationDoorQuoteListItem;
  dateLabel: string;
  canManageOrders: boolean;
  busy?: boolean;
  onClose: () => void;
  onEdit: () => void;
  onDone: () => void;
  onReopen: () => void;
  onAddCalc: () => void;
};

export function DoorNoCalcOrderCardDialog({
  open,
  item,
  dateLabel,
  canManageOrders,
  busy,
  onClose,
  onEdit,
  onDone,
  onReopen,
  onAddCalc,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const tone = doorQuoteDeskStatusTone(item.status);
  const statusLabel = doorQuoteDeskStatusLabel(item.status);
  const pillClass =
    tone === "accent"
      ? `${styles.statusPill} ${styles.statusPillAccent}`
      : tone === "good"
        ? `${styles.statusPill} ${styles.statusPillGood}`
        : styles.statusPill;
  const sumLabel = doorOrderCardSumLabel(item);
  const clientLabel = doorOrderCardClientLabel(item);
  const phoneLabel = doorOrderCardPhoneLabel(item);
  const cardTitle = item.orderNo != null ? `Заказ № ${item.orderNo}` : "Заказ";

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
    }
    if (!open && dialog.open) {
      if (typeof dialog.close === "function") dialog.close();
      else dialog.removeAttribute("open");
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className={styles.orderCardDialog}
      aria-labelledby={titleId}
      data-testid="ch-o-order-card"
      onClose={onClose}
    >
      <div className={styles.orderCardBody}>
        <header className={styles.orderCardHead}>
          <h2 id={titleId}>{cardTitle}</h2>
          <DoorOrderDialogClose onClick={onClose} />
        </header>
        <div className={styles.orderCardSummary} data-testid="ch-o-card-summary">
          <span className={pillClass} data-testid="ch-o-card-status">
            {statusLabel}
          </span>
          <strong data-testid="ch-o-card-title">{item.title}</strong>
          <span data-testid="ch-o-card-sum">{sumLabel}</span>
        </div>
        <p className={styles.orderCardMeta} data-testid="ch-o-card-client">
          Клиент: {clientLabel}
        </p>
        {phoneLabel ? (
          <p className={styles.orderCardMeta} data-testid="ch-o-card-phone">
            Телефон: {phoneLabel}
          </p>
        ) : null}
        <p className={styles.orderCardMeta} data-testid="ch-o-card-date">
          {dateLabel}
        </p>
        <p className={styles.orderCardHint}>{DOOR_ORDER_NO_CALC_CARD_HINT}</p>
        <div className={styles.orderCardActions}>
          {canManageOrders ? (
            <>
              {item.status === "order" ? (
                <Button
                  type="button"
                  variant="primary"
                  className={styles.orderCardAddCalc}
                  data-testid="ch-o-card-calc"
                  disabled={busy}
                  onClick={onAddCalc}
                >
                  <RtIconByName name="calculator" className={styles.orderCardAddCalcIcon} aria-hidden />
                  Добавить расчёт
                </Button>
              ) : null}
              <button
                type="button"
                className={styles.orderCardEdit}
                data-testid="ch-o-card-edit"
                disabled={busy}
                onClick={onEdit}
              >
                Изменить
              </button>
              {item.status === "order" ? (
                <DealActionButton
                  testId={`ch-o-done-${item.id}`}
                  label="Выполнен"
                  onClick={onDone}
                  busy={busy}
                />
              ) : (
                <DealActionButton
                  testId={`ch-o-back-${item.id}`}
                  label="Вернуть в работу"
                  onClick={onReopen}
                  busy={busy}
                />
              )}
            </>
          ) : null}
        </div>
      </div>
    </dialog>
  );
}