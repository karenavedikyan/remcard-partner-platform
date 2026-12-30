"use client";

import { useEffect, useId, useRef } from "react";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";
import {
  doorPurchaseDeskCardHeadMeta,
  doorPurchaseDeskCardHeadTitle,
  doorPurchaseDeskLinePartsLabel,
  doorPurchaseDeskShowLineParts,
  doorPurchaseLineUnitSum,
  doorPurchaseUnavailableCount,
} from "@/lib/organization-door-purchases/desk-logic";
import {
  doorPurchaseDeskPrimaryAction,
  doorPurchaseDeskRowActions,
  doorPurchaseDeskShowCopyLink,
  doorPurchaseDeskStatusHint,
} from "@/lib/organization-door-purchases/desk-actions";
import {
  organizationDoorPurchaseAvailabilityLabel,
  organizationDoorPurchaseStatusLabel,
  organizationDoorPurchaseStatusTone,
} from "@/lib/organization-door-purchases/status";
import type {
  OrganizationDoorPurchaseListItem,
  OrganizationDoorPurchaseStatusAction,
} from "@/lib/organization-door-purchases/types";
import { doorPurchasePublicUrl } from "@/lib/organization-door-purchases/public-url";
import { formatIsoDateRu, formatRub } from "@/lib/repair-projects/format";
import { Button } from "@/components/ui/Button";
import { CopyButton } from "@/components/ui/CopyButton";
import { DealActionButton } from "./DoorQuoteDealRow";
import { DoorOrderDialogClose } from "./DoorOrderDialogClose";
import styles from "./door-quotes-desk.module.css";

function invoiceShortLabel(at: string): string | null {
  const full = formatIsoDateRu(at);
  if (!full) return null;
  const parts = full.split(".");
  if (parts.length < 2) return null;
  return `${parts[0]}.${parts[1]}`;
}

type Props = {
  open: boolean;
  item: OrganizationDoorPurchaseListItem | null;
  quotesById: Map<string, OrganizationDoorQuoteListItem>;
  busyId: string | null;
  onClose: () => void;
  onAction: (id: string, action: OrganizationDoorPurchaseStatusAction) => void;
  onOpenCalc: (item: OrganizationDoorPurchaseListItem) => void;
  onOpenDoc: (item: OrganizationDoorPurchaseListItem) => void;
};

export function DoorPurchaseCardDialog({
  open,
  item,
  quotesById,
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
  const tone = organizationDoorPurchaseStatusTone(item.status);
  const pillClass =
    tone === "accent"
      ? `${styles.statusPill} ${styles.statusPillAccent}`
      : tone === "good"
        ? `${styles.statusPill} ${styles.statusPillGood}`
        : styles.statusPill;
  const missing = doorPurchaseUnavailableCount(item);
  const primary = doorPurchaseDeskPrimaryAction(item.status);
  const hint = doorPurchaseDeskStatusHint(item.status);
  const dateLabel = formatIsoDateRu(item.date) ?? item.date;
  const withAnswer = Boolean(item.answer);
  const termLabel = item.answer?.term.trim() ? item.answer.term.trim() : "не указан";
  const headTitle = doorPurchaseDeskCardHeadTitle(item);
  const headMeta = doorPurchaseDeskCardHeadMeta(item, dateLabel, quotesById);

  return (
    <dialog
      ref={dialogRef}
      className={`${styles.orderCardDialog} ${styles.orderCardDialogWide}`}
      aria-labelledby={titleId}
      data-testid="ch-b-detail"
      onClose={onClose}
    >
      <div className={styles.orderCardBody} data-ch-embed>
        <header className={styles.orderCardHead}>
          <div className={styles.orderCardHeadMain}>
            <h2 id={titleId} data-testid="ch-b-detail-title">
              {headTitle}
            </h2>
          </div>
          <DoorOrderDialogClose onClick={onClose} testId="ch-b-detail-close" />
        </header>

        <div className={styles.orderCardSummary} data-testid="ch-b-detail-head">
          <span className={pillClass} data-testid="ch-b-detail-status">
            {organizationDoorPurchaseStatusLabel(item.status)}
          </span>
          <small data-testid="ch-b-detail-meta">{headMeta}</small>
        </div>

        {hint ? (
          <p className={styles.buyHint} data-testid="ch-b-status-hint">
            {hint}
          </p>
        ) : null}

        <section className="stack" data-testid="ch-b-detail-lines">
          <div
            className={`${styles.buyPosGrid} ${withAnswer ? styles.buyPosGridAnswered : styles.buyPosGridPlain}`}
            data-testid="ch-b-pos-table"
          >
            <div className={styles.buyPosHead} aria-hidden="true">
              <span>Позиция</span>
              <span>Кол-во</span>
              {withAnswer ? (
                <>
                  <span>Цена</span>
                  <span>Наличие</span>
                  <span>Сумма</span>
                </>
              ) : null}
            </div>
            {item.lines.map((line) => {
              const av = item.answer?.availability[line.k];
              const price = item.answer?.prices[line.k];
              const lineSum = doorPurchaseLineUnitSum(item, line);
              const qtyLabel = `${line.qty} ${line.unit}`;
              return (
                <div
                  key={`${line.k}-${line.name}`}
                  className={styles.buyPosLine}
                  data-testid={`ch-b-line-${line.k}`}
                >
                  <div className={styles.buyPosName}>
                    {line.name}
                    {doorPurchaseDeskShowLineParts(item) && line.parts?.length ? (
                      <small className={styles.cdParts}>
                        {doorPurchaseDeskLinePartsLabel(line, quotesById)}
                      </small>
                    ) : null}
                  </div>
                  <div className={styles.buyPosMetrics}>
                    <span className={styles.buyPosMetric}>
                      <span className={styles.buyPosMetricLabel}>Кол-во</span>
                      {qtyLabel}
                    </span>
                    {withAnswer ? (
                      <>
                        <span className={styles.buyPosMetric}>
                          <span className={styles.buyPosMetricLabel}>Цена</span>
                          {av === "no" || price == null ? "—" : formatRub(price)}
                        </span>
                        <span className={styles.buyPosMetric}>
                          <span className={styles.buyPosMetricLabel}>Наличие</span>
                          {av ? organizationDoorPurchaseAvailabilityLabel(av) : "—"}
                        </span>
                        <span className={styles.buyPosMetric}>
                          <span className={styles.buyPosMetricLabel}>Сумма</span>
                          {lineSum == null ? "—" : formatRub(lineSum)}
                        </span>
                      </>
                    ) : null}
                  </div>
                </div>
              );
            })}
            {withAnswer ? (
              <div className={styles.buyPosTotalRow} data-testid="ch-b-pos-total">
                <span>Итого</span>
                <span>{item.total == null ? "—" : formatRub(item.total)}</span>
              </div>
            ) : null}
          </div>
          {withAnswer ? (
            <p className={styles.buyMeta} data-testid="ch-b-term">
              Срок поставки: {termLabel}
            </p>
          ) : null}
          {withAnswer && missing > 0 ? (
            <p className={styles.buyMeta} data-testid="ch-b-unavailable-count">
              Нет в наличии: {missing}
            </p>
          ) : null}
          {item.invoice ? (
            <p className={styles.buyMeta}>
              <a
                href={item.invoice.url}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="ch-b-invoice"
              >
                {(() => {
                  const short = invoiceShortLabel(item.invoice.at);
                  return short ? `Счёт от ${short}` : item.invoice.name;
                })()}
              </a>
            </p>
          ) : null}
        </section>

        <div className={styles.orderCardActions}>
          {item.token && doorPurchaseDeskShowCopyLink(item.status) ? (
            <CopyButton
              value={doorPurchasePublicUrl(item.token)}
              label="Скопировать ссылку"
              variant="secondary"
              data-testid="ch-b-copy-link"
            />
          ) : null}
          {item.quoteId ? (
            <Button
              type="button"
              variant="secondary"
              data-testid="ch-b-open-calc"
              onClick={() => onOpenCalc(item)}
            >
              Открыть расчёт
            </Button>
          ) : (
            <Button
              type="button"
              variant="secondary"
              data-testid="ch-b-open-doc"
              onClick={() => onOpenDoc(item)}
            >
              Открыть заявку
            </Button>
          )}
          {doorPurchaseDeskRowActions(item.status)
            .filter((a) => a.action === "cancel")
            .map((def) => (
              <DealActionButton
                key={def.action}
                testId="ch-b-action-cancel"
                label={def.label}
                busy={busy}
                onClick={() => onAction(item.id, def.action)}
              />
            ))}
          {primary ? (
            <DealActionButton
              testId="ch-b-action-primary"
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