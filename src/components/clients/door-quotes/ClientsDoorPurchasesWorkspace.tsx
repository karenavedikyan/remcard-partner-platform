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
  doorPurchasesDeskFilterItems,
  doorPurchasesDeskSellerFilterCount,
  doorPurchasesDeskStatusFilterCount,
  doorPurchasesDeskUniqueSellers,
  doorPurchaseUnavailableCount,
  type DoorPurchasesDeskStatusFilter,
} from "@/lib/organization-door-purchases/desk-logic";
import {
  organizationDoorPurchaseAvailabilityLabel,
  organizationDoorPurchaseStatusLabel,
  organizationDoorPurchaseStatusTone,
} from "@/lib/organization-door-purchases/status";
import type {
  OrganizationDoorPurchaseListItem,
  OrganizationDoorPurchaseStatus,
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

function nextStatusAction(
  status: OrganizationDoorPurchaseStatus,
): OrganizationDoorPurchaseStatusAction | null {
  if (status === "invoiced") return "paid";
  if (status === "shipped") return "received";
  return null;
}

function nextStatusActionLabel(action: OrganizationDoorPurchaseStatusAction): string {
  if (action === "paid") return "Оплачена";
  return "Получена";
}

function canCancel(status: OrganizationDoorPurchaseStatus): boolean {
  return status === "draft" || status === "sent" || status === "invoiced";
}

function canRestore(status: OrganizationDoorPurchaseStatus): boolean {
  return status === "off";
}

export function ClientsDoorPurchasesWorkspace({ reloadToken = 0, onSay }: Props) {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState<DoorPurchasesDeskStatusFilter>("active");
  const [sellerFilter, setSellerFilter] = useState("");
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

  const sellers = useMemo(() => doorPurchasesDeskUniqueSellers(items), [items]);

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
        if (action === "paid") onSay?.("Заявка отмечена как оплаченная");
        else if (action === "received") onSay?.("Заявка отмечена как полученная");
        else if (action === "cancel") onSay?.("Заявка отменена");
        else if (action === "restore") onSay?.("Заявка восстановлена");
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
      router.push(
        `/doors-calculator?quote=${encodeURIComponent(item.quoteId)}&view=buy`,
      );
    },
    [router],
  );

  const statusChip = (id: DoorPurchasesDeskStatusFilter, label: string) => (
    <button
      key={id}
      type="button"
      className={`${styles.chip}${statusFilter === id ? ` ${styles.chipOn}` : ""}`}
      data-testid={`ch-b-filter-status-${id}`}
      aria-pressed={statusFilter === id}
      onClick={() => setStatusFilter(id)}
    >
      {label} · {doorPurchasesDeskStatusFilterCount(items, id)}
    </button>
  );

  const sellerChip = (seller: string, label: string) => (
    <button
      key={seller || "all"}
      type="button"
      className={`${styles.chip}${sellerFilter === seller ? ` ${styles.chipOn}` : ""}`}
      data-testid={seller ? `ch-b-filter-seller-${seller}` : "ch-b-filter-seller-all"}
      aria-pressed={sellerFilter === seller}
      onClick={() => setSellerFilter(seller)}
    >
      {label} · {doorPurchasesDeskSellerFilterCount(items, seller)}
    </button>
  );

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
    const next = nextStatusAction(item.status);
    const dateLabel =
      formatIsoDateRu(item.date) ?? item.date;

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
          <div className={detailStyles.cardHead}>
            <div className={detailStyles.cardMeta}>
              <h2>{item.seller.trim() || "Заявка поставщику"}</h2>
              <small>
                {item.title} · {item.lines.length} поз. · {dateLabel}
              </small>
            </div>
            <span className={pillClass} data-testid="ch-b-detail-status">
              {organizationDoorPurchaseStatusLabel(item.status)}
            </span>
          </div>
        </section>

        <section className="panel stack" data-testid="ch-b-detail-lines">
          <h3>Позиции</h3>
          <div className={styles.listPanel}>
            {item.lines.map((line) => {
              const av = item.answer?.availability[line.k];
              const price = item.answer?.prices[line.k];
              const est = line.est;
              return (
                <div
                  key={`${line.k}-${line.name}`}
                  className={styles.deal}
                  data-testid={`ch-b-line-${line.k}`}
                >
                  <div className={styles.dealMain} style={{ cursor: "default" }}>
                    <span className={styles.rowMain}>
                      <strong>{line.name}</strong>
                      <small>
                        {line.qty} {line.unit}
                        {item.answer && av
                          ? ` · ${organizationDoorPurchaseAvailabilityLabel(av)}`
                          : ""}
                        {item.answer?.term && av && av !== "no" ? ` · ${item.answer.term}` : ""}
                      </small>
                    </span>
                    <span className={styles.rowSide}>
                      <b>
                        {item.answer
                          ? av === "no" || price == null
                            ? "—"
                            : formatRub(price)
                          : est == null
                            ? "—"
                            : formatRub(est)}
                      </b>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
          {item.answer && missing > 0 ? (
            <p className="muted" data-testid="ch-b-unavailable-count">
              Нет в наличии: {missing}
            </p>
          ) : null}
          {item.invoice ? (
            <p data-testid="ch-b-invoice">
              <a
                href={item.invoice.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {(() => {
                  const short = invoiceShortLabel(item.invoice.at);
                  return short ? `Счёт от ${short}` : item.invoice.name;
                })()}
              </a>
            </p>
          ) : null}
        </section>

        <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
          {next ? (
            <DealActionButton
              testId="ch-b-action-next"
              label={nextStatusActionLabel(next)}
              variant="primary"
              busy={busyId === item.id}
              onClick={() => void runAction(item.id, next)}
            />
          ) : null}
          {canCancel(item.status) ? (
            <DealActionButton
              testId="ch-b-action-cancel"
              label="Отменить"
              busy={busyId === item.id}
              onClick={() => void runAction(item.id, "cancel")}
            />
          ) : null}
          {canRestore(item.status) ? (
            <DealActionButton
              testId="ch-b-action-restore"
              label="Вернуть"
              busy={busyId === item.id}
              onClick={() => void runAction(item.id, "restore")}
            />
          ) : null}
          {item.token ? (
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
      <div className={styles.filters} data-testid="ch-b-filters-status">
        {statusChip("active", "В работе")}
        {statusChip("received", "Получено")}
        {statusChip("off", "Отменено")}
        {statusChip("all", "Все")}
      </div>
      <div className={styles.filters} data-testid="ch-b-filters-seller">
        {sellerChip("", "Все продавцы")}
        {sellers.map((s) => sellerChip(s, s))}
      </div>
      <section className={styles.listPanel} data-testid="ch-b-list">
        {rows.length === 0 ? (
          <p className="muted" style={{ padding: "16px 0" }}>
            Нет заявок с такими отборами.
          </p>
        ) : (
          rows.map((j) => {
            const next = nextStatusAction(j.status);
            return (
              <DoorPurchaseDeskRow
                key={j.id}
                item={j}
                dateLabel={formatIsoDateRu(j.date) ?? j.date}
                onOpen={setSelectedId}
                actions={
                  next ? (
                    <DealActionButton
                      testId={`ch-b-row-action-${j.id}`}
                      label={nextStatusActionLabel(next)}
                      busy={busyId === j.id}
                      onClick={() => void runAction(j.id, next)}
                    />
                  ) : null
                }
              />
            );
          })
        )}
      </section>
    </div>
  );
}