"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { RemcardApiError } from "@/lib/api-client";
import {
  fetchOrganizationDoorPurchases,
  postOrganizationDoorPurchaseStatus,
} from "@/lib/organization-door-purchases/api";
import {
  buildDoorPurchaseBuySeedByK,
  writeDoorPurchaseBuySeed,
} from "@/lib/organization-door-purchases/buy-seed";
import { DOOR_PURCHASES_LIST_LOAD_ERROR } from "@/lib/organization-door-purchases/copy";
import {
  doorPurchaseDeskPrimaryAction,
  doorPurchaseDeskRowActions,
  doorPurchaseDeskShowCopyLink,
  doorPurchaseDeskStatusHint,
} from "@/lib/organization-door-purchases/desk-actions";
import {
  DOOR_PURCHASE_SELLER_FILTER_ALL,
  doorPurchaseDeskWhoLabel,
  doorPurchaseLineUnitSum,
  doorPurchaseUnavailableCount,
  doorPurchasesDeskFilterItems,
  doorPurchasesDeskPresentStatuses,
  doorPurchasesDeskSellerFilterCount,
  doorPurchasesDeskSellerFilterKeys,
  doorPurchasesDeskSellerLabel,
  doorPurchasesDeskStatusFilterCount,
  doorPurchasesDeskItemsForSeller,
  sellerFilterTestId,
  type DoorPurchasesDeskStatusFilter,
} from "@/lib/organization-door-purchases/desk-logic";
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
import { useReportClientsSubview } from "@/components/clients/new-partner-empty/clientsPageChrome";
import { DealActionButton } from "./DoorQuoteDealRow";
import { DoorPurchaseDeskRow } from "./DoorPurchaseDeskRow";
import styles from "./door-quotes-desk.module.css";
import detailStyles from "@/components/clients/material-requests/store-material-requests.module.css";
import "@/components/repair-projects/repair-projects.global.css";

const EMPTY_COPY =
  "Здесь будут заявки поставщикам по расчётам дверей. Откройте вид «Закупка» в калькуляторе и отправьте продавцу ссылку на позиции.";

type Props = {
  reloadToken?: number;
  onSay?: (message: string) => void;
};

function invoiceShortLabel(at: string): string | null {
  const full = formatIsoDateRu(at);
  if (!full) return null;
  const parts = full.split(".");
  if (parts.length < 2) return null;
  return `${parts[0]}.${parts[1]}`;
}

function statusActionSay(action: OrganizationDoorPurchaseStatusAction): string {
  switch (action) {
    case "send":
      return "Заявка отправлена продавцу";
    case "paid":
      return "Заявка отмечена как оплаченная";
    case "received":
      return "Заявка отмечена как полученная";
    case "cancel":
      return "Заявка отменена";
    case "restore":
      return "Заявка восстановлена";
    default:
      return "Готово";
  }
}

export function ClientsDoorPurchasesWorkspace({ reloadToken = 0, onSay }: Props) {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState<DoorPurchasesDeskStatusFilter>("all");
  const [sellerFilter, setSellerFilter] = useState(DOOR_PURCHASE_SELLER_FILTER_ALL);
  const [listState, setListState] = useState<"loading" | "ready" | "error">("loading");
  const [items, setItems] = useState<OrganizationDoorPurchaseListItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useReportClientsSubview("incoming", Boolean(selectedId));

  const load = useCallback(async () => {
    setListState("loading");
    try {
      const data = await fetchOrganizationDoorPurchases();
      setItems(data.items);
      setListState("ready");
    } catch (caught) {
      if (caught instanceof RemcardApiError && caught.status === 403) {
        setListState("error");
        return;
      }
      setListState("error");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, reloadToken]);

  const sellerKeys = useMemo(() => doorPurchasesDeskSellerFilterKeys(items), [items]);

  const itemsForSeller = useMemo(
    () => doorPurchasesDeskItemsForSeller(items, sellerFilter),
    [items, sellerFilter],
  );

  const statusOptions = useMemo(
    () => doorPurchasesDeskPresentStatuses(itemsForSeller),
    [itemsForSeller],
  );

  useEffect(() => {
    if (statusFilter !== "all" && !statusOptions.includes(statusFilter)) {
      setStatusFilter("all");
    }
  }, [statusFilter, statusOptions]);

  const rows = useMemo(
    () => doorPurchasesDeskFilterItems(items, statusFilter, sellerFilter),
    [items, statusFilter, sellerFilter],
  );

  const selected = useMemo(
    () => (selectedId ? items.find((x) => x.id === selectedId) ?? null : null),
    [items, selectedId],
  );

  const patchItem = useCallback((next: OrganizationDoorPurchaseListItem) => {
    setItems((prev) => prev.map((x) => (x.id === next.id ? next : x)));
  }, []);

  const runAction = useCallback(
    async (id: string, action: OrganizationDoorPurchaseStatusAction) => {
      setBusyId(id);
      try {
        const res = await postOrganizationDoorPurchaseStatus(id, action);
        patchItem(res.item);
        onSay?.(statusActionSay(action));
      } catch (caught) {
        const message =
          caught instanceof RemcardApiError
            ? caught.message
            : caught instanceof Error
              ? caught.message
              : "Не удалось выполнить действие";
        onSay?.(message);
      } finally {
        setBusyId(null);
      }
    },
    [onSay, patchItem],
  );

  const openCalcBuy = useCallback(
    (item: OrganizationDoorPurchaseListItem) => {
      const byK = buildDoorPurchaseBuySeedByK(item.lines, item.answer);
      writeDoorPurchaseBuySeed(item.quoteId, byK);
      router.push(`/doors-calculator?quote=${encodeURIComponent(item.quoteId)}&view=buy`);
    },
    [router],
  );

  const renderRowActions = (id: string, status: OrganizationDoorPurchaseListItem["status"]) =>
    doorPurchaseDeskRowActions(status).map((def) => (
      <DealActionButton
        key={`${id}-${def.action}`}
        testId={`ch-b-row-action-${def.action}-${id}`}
        label={def.label}
        variant={def.primary ? "primary" : undefined}
        busy={busyId === id}
        onClick={() => void runAction(id, def.action)}
      />
    ));

  if (selected) {
    const item = selected;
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
    const termLabel =
      item.answer?.term.trim() ? item.answer.term.trim() : "не указан";

    return (
      <div className={detailStyles.detail} data-testid="ch-b-detail">
        <Button
          type="button"
          variant="text"
          className={detailStyles.backBtn}
          data-testid="ch-b-detail-back"
          onClick={() => setSelectedId(null)}
        >
          ← К закупкам
        </Button>
        <section className="panel stack" data-testid="ch-b-detail-head">
          <span className={pillClass} data-testid="ch-b-detail-status">
            {organizationDoorPurchaseStatusLabel(item.status)}
          </span>
          <div className={detailStyles.cardMeta}>
            <h2>{item.title}</h2>
            <small>
              {doorPurchaseDeskWhoLabel(item)} · {dateLabel}
            </small>
          </div>
        </section>

        {hint ? (
          <p className={styles.buyHint} data-testid="ch-b-status-hint">
            {hint}
          </p>
        ) : null}

        <section className="panel stack" data-testid="ch-b-detail-lines">
          <h3>Позиции</h3>
          <table className={styles.buyPosTable} data-testid="ch-b-pos-table">
            <thead>
              <tr>
                <th scope="col">Позиция</th>
                <th scope="col">Кол-во</th>
                {withAnswer ? (
                  <>
                    <th scope="col">Цена</th>
                    <th scope="col">Наличие</th>
                    <th scope="col">Сумма</th>
                  </>
                ) : null}
              </tr>
            </thead>
            <tbody>
              {item.lines.map((line) => {
                const av = item.answer?.availability[line.k];
                const price = item.answer?.prices[line.k];
                const lineSum = doorPurchaseLineUnitSum(item, line);
                return (
                  <tr key={`${line.k}-${line.name}`} data-testid={`ch-b-line-${line.k}`}>
                    <td>{line.name}</td>
                    <td>
                      {line.qty} {line.unit}
                    </td>
                    {withAnswer ? (
                      <>
                        <td>
                          {av === "no" || price == null ? "—" : formatRub(price)}
                        </td>
                        <td>{av ? organizationDoorPurchaseAvailabilityLabel(av) : "—"}</td>
                        <td>{lineSum == null ? "—" : formatRub(lineSum)}</td>
                      </>
                    ) : null}
                  </tr>
                );
              })}
              {withAnswer ? (
                <tr className={styles.buyPosTotal} data-testid="ch-b-pos-total">
                  <td colSpan={4}>Итого</td>
                  <td>{item.total == null ? "—" : formatRub(item.total)}</td>
                </tr>
              ) : null}
            </tbody>
          </table>
          {withAnswer ? (
            <p className={styles.buyMeta} data-testid="ch-b-term">
              Срок поставки: {termLabel}
            </p>
          ) : null}
          {withAnswer ? (
            <p className={styles.buyMeta} data-testid="ch-b-unavailable-count">
              Нет в наличии: {missing}
            </p>
          ) : null}
          {item.invoice ? (
            <p className={styles.buyMeta} data-testid="ch-b-invoice">
              {(() => {
                const short = invoiceShortLabel(item.invoice.at);
                return short ? `Счёт от ${short}` : item.invoice.name;
              })()}
            </p>
          ) : null}
        </section>

        <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
          {primary ? (
            <DealActionButton
              testId="ch-b-action-primary"
              label={primary.label}
              variant="primary"
              busy={busyId === item.id}
              onClick={() => void runAction(item.id, primary.action)}
            />
          ) : null}
          {doorPurchaseDeskRowActions(item.status)
            .filter((a) => a.action === "cancel")
            .map((def) => (
              <DealActionButton
                key={def.action}
                testId="ch-b-action-cancel"
                label={def.label}
                busy={busyId === item.id}
                onClick={() => void runAction(item.id, def.action)}
              />
            ))}
          {item.token && doorPurchaseDeskShowCopyLink(item.status) ? (
            <CopyButton
              value={doorPurchasePublicUrl(item.token)}
              label="Скопировать ссылку"
              variant="secondary"
              data-testid="ch-b-copy-link"
            />
          ) : null}
          <Button
            type="button"
            variant="secondary"
            data-testid="ch-b-open-calc"
            onClick={() => openCalcBuy(item)}
          >
            Открыть расчёт
          </Button>
        </div>
      </div>
    );
  }

  if (listState === "loading") {
    return <p className="muted">Загрузка…</p>;
  }

  if (listState === "error") {
    return (
      <div className={styles.embed} data-testid="calc-buys-embed">
        <section className={styles.emptyPanel} data-testid="ch-b-load-error">
          <p>{DOOR_PURCHASES_LIST_LOAD_ERROR}</p>
          <Button type="button" variant="secondary" data-testid="ch-b-retry" onClick={() => void load()}>
            Повторить
          </Button>
        </section>
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className={styles.embed} data-testid="calc-buys-embed">
        <section className={styles.emptyPanel} data-testid="ch-b-empty">
          <p>{EMPTY_COPY}</p>
        </section>
      </div>
    );
  }

  return (
    <div className={styles.embed} data-testid="calc-buys-embed">
      <div className={styles.filters} data-testid="ch-b-filters-seller">
        <button
          type="button"
          className={`${styles.chip}${sellerFilter === DOOR_PURCHASE_SELLER_FILTER_ALL ? ` ${styles.chipOn}` : ""}`}
          data-testid="ch-b-filter-seller-all"
          aria-pressed={sellerFilter === DOOR_PURCHASE_SELLER_FILTER_ALL}
          onClick={() => setSellerFilter(DOOR_PURCHASE_SELLER_FILTER_ALL)}
        >
          {doorPurchasesDeskSellerLabel(DOOR_PURCHASE_SELLER_FILTER_ALL)} ·{" "}
          {doorPurchasesDeskSellerFilterCount(items, DOOR_PURCHASE_SELLER_FILTER_ALL)}
        </button>
        {sellerKeys.map((key) => (
          <button
            key={key}
            type="button"
            className={`${styles.chip}${sellerFilter === key ? ` ${styles.chipOn}` : ""}`}
            data-testid={sellerFilterTestId(key)}
            aria-pressed={sellerFilter === key}
            onClick={() => setSellerFilter(key)}
          >
            {doorPurchasesDeskSellerLabel(key)} · {doorPurchasesDeskSellerFilterCount(items, key)}
          </button>
        ))}
      </div>
      <div className={styles.filters} data-testid="ch-b-filters-status">
        <button
          type="button"
          className={`${styles.chip}${statusFilter === "all" ? ` ${styles.chipOn}` : ""}`}
          data-testid="ch-b-filter-status-all"
          aria-pressed={statusFilter === "all"}
          onClick={() => setStatusFilter("all")}
        >
          Все · {doorPurchasesDeskStatusFilterCount(items, "all", sellerFilter)}
        </button>
        {statusOptions.map((status) => (
          <button
            key={status}
            type="button"
            className={`${styles.chip}${statusFilter === status ? ` ${styles.chipOn}` : ""}`}
            data-testid={`ch-b-filter-status-${status}`}
            aria-pressed={statusFilter === status}
            onClick={() => setStatusFilter(status)}
          >
            {organizationDoorPurchaseStatusLabel(status)} ·{" "}
            {doorPurchasesDeskStatusFilterCount(items, status, sellerFilter)}
          </button>
        ))}
      </div>
      <section className={styles.listPanel} data-testid="ch-b-list">
        {rows.length === 0 ? (
          <p className="muted" style={{ padding: "16px 0" }}>
            Нет заявок с такими отборами.
          </p>
        ) : (
          rows.map((j) => (
            <DoorPurchaseDeskRow
              key={j.id}
              item={j}
              dateLabel={formatIsoDateRu(j.date) ?? j.date}
              onOpen={setSelectedId}
              actions={renderRowActions(j.id, j.status)}
            />
          ))
        )}
      </section>
    </div>
  );
}