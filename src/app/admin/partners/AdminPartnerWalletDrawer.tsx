"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { RemcardApiError } from "@/lib/api-client";
import {
  fetchPartnerWalletOperations,
  hidePartnerWalletOperations,
  restorePartnerWalletOperations,
  type PartnerWalletOperationRow,
  type PartnerWalletOperationsResponse,
  type WalletOpsTabScope,
} from "@/lib/prof-admin-partners-api";
import { formatWalletRub } from "./partnerWalletOrganization";
import styles from "./AdminPartners.module.css";

function opKey(op: { type: string; id: string }) {
  return `${op.type}:${op.id}`;
}

function walletErrorMessage(error: unknown): string {
  if (error instanceof RemcardApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return "Не удалось выполнить запрос";
}

type Props = {
  open: boolean;
  onClose: () => void;
  partnerId: string;
  partnerName: string | null;
  organizationId: string;
  organizationName: string;
  onChanged?: () => void;
};

export function AdminPartnerWalletDrawer({
  open,
  onClose,
  partnerId,
  partnerName,
  organizationId,
  organizationName,
  onChanged,
}: Props) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  const [tab, setTab] = useState<WalletOpsTabScope>("live");
  const [data, setData] = useState<PartnerWalletOperationsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [pendingConfirm, setPendingConfirm] = useState<"hide" | "restore" | null>(null);
  const [reason, setReason] = useState("Тестовые данные");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!partnerId || !organizationId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetchPartnerWalletOperations(partnerId, organizationId, tab);
      setData(res);
    } catch (e) {
      setError(walletErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [partnerId, organizationId, tab]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) dialog.showModal();
      queueMicrotask(() => closeBtnRef.current?.focus());
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onCloseEvent = () => onClose();
    dialog.addEventListener("close", onCloseEvent);
    return () => dialog.removeEventListener("close", onCloseEvent);
  }, [onClose]);

  useEffect(() => {
    if (!open) {
      setTab("live");
      setData(null);
      setSelected(new Set());
      setPendingConfirm(null);
      setReason("Тестовые данные");
      setError(null);
      return;
    }
    void load();
  }, [open, load]);

  useEffect(() => {
    setSelected(new Set());
  }, [tab]);

  const operations = data?.operations ?? [];
  const allSelected =
    operations.length > 0 && operations.every((o) => selected.has(opKey(o)));

  const selectedOps = useMemo(
    () => operations.filter((o) => selected.has(opKey(o))),
    [operations, selected],
  );
  const selectedLive = selectedOps.filter((o) => !o.hidden);
  const selectedHidden = selectedOps.filter((o) => o.hidden);
  const selectedSum = selectedOps.reduce((s, o) => s + o.amount, 0);

  const confirmCounterparties = useMemo(() => {
    const names = new Set<string>();
    for (const op of selectedLive) {
      if (op.counterpartyName && op.counterpartyName !== "—") names.add(op.counterpartyName);
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b, "ru"));
  }, [selectedLive]);

  function toggleOne(op: PartnerWalletOperationRow) {
    const key = opKey(op);
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function toggleAll() {
    if (allSelected) {
      setSelected(new Set());
      return;
    }
    setSelected(new Set(operations.map(opKey)));
  }

  async function applyMutation(mode: "hide" | "restore") {
    if (!data || busy) return;
    const items = (mode === "hide" ? selectedLive : selectedHidden).map((o) => ({
      type: o.type,
      id: o.id,
    }));
    if (!items.length) return;
    setBusy(true);
    setError(null);
    try {
      const fn =
        mode === "hide" ? hidePartnerWalletOperations : restorePartnerWalletOperations;
      const res = await fn(partnerId, organizationId, items, reason.trim());
      setData(res);
      setSelected(new Set());
      setPendingConfirm(null);
      setTab("live");
      onChanged?.();
    } catch (e) {
      setError(walletErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  function requestClose() {
    if (busy) return;
    setPendingConfirm(null);
    onClose();
    dialogRef.current?.close();
  }

  if (!open) return null;

  const totals = data?.totals;
  const tabCounts = data?.tabCounts;

  return (
    <dialog
      ref={dialogRef}
      className={styles.walletDrawerDialog}
      aria-labelledby={titleId}
      onCancel={(e) => {
        if (busy) {
          e.preventDefault();
          return;
        }
        setPendingConfirm(null);
      }}
    >
      <nav className={styles.walletDrawerHead} aria-label="Кошелёк партнёра">
        <h2 id={titleId}>Кошелёк: {partnerName ?? organizationName}</h2>
        <button
          ref={closeBtnRef}
          type="button"
          className={styles.partnerDetailClose}
          aria-label="Закрыть кошелёк"
          disabled={busy}
          onClick={requestClose}
        >
          <span aria-hidden="true">×</span>
        </button>
      </nav>

      <div className={styles.walletDrawerBody}>
        {error ? (
          <p className={styles.error} role="alert">
            {error}
          </p>
        ) : null}
        {loading && !data ? <p className={styles.walletDrawerMuted}>Загрузка…</p> : null}
        {totals ? (
          <div className={styles.walletTotalsGrid}>
            <div>
              <strong>{formatWalletRub(totals.receivableRub)}</strong>
              <small>мне должны</small>
            </div>
            <div>
              <strong>{formatWalletRub(totals.payableRub)}</strong>
              <small>я должен</small>
            </div>
            <div className={styles.walletTotalsHidden}>
              <strong>{totals.hiddenCount}</strong>
              <small>скрыто из учёта</small>
            </div>
          </div>
        ) : null}

        {!pendingConfirm ? (
          <>
            <div
              className={styles.walletTabRow}
              role="tablist"
              aria-label="Фильтр операций кошелька"
            >
              {(
                [
                  ["live", "В учёте", tabCounts?.live],
                  ["hidden", "Скрытые", tabCounts?.hidden],
                  ["all", "Все", tabCounts?.all],
                ] as const
              ).map(([key, label, count]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={tab === key}
                  className={
                    tab === key ? styles.walletTabActive : styles.walletTab
                  }
                  onClick={() => setTab(key)}
                >
                  {label}
                  {typeof count === "number" ? ` (${count})` : ""}
                </button>
              ))}
            </div>

            {operations.length ? (
              <label className={styles.walletSelectAll}>
                <input type="checkbox" checked={allSelected} onChange={toggleAll} />
                Выбрать все ({operations.length})
              </label>
            ) : null}

            <ul className={styles.walletOpList}>
              {operations.map((op) => (
                <li key={opKey(op)}>
                  <label
                    className={`${styles.walletOpRow} ${op.hidden ? styles.walletOpRowHidden : ""}`}
                  >
                    <input
                      type="checkbox"
                      checked={selected.has(opKey(op))}
                      onChange={() => toggleOne(op)}
                    />
                    <span className={styles.walletOpMain}>
                      <strong>{op.counterpartyName}</strong>
                      <small>
                        {op.kindLabel} · {op.orderLabel} ·{" "}
                        {new Date(op.createdAt).toLocaleDateString("ru-RU")}
                      </small>
                      {op.hidden ? <small>Скрыто из учёта</small> : null}
                    </span>
                    <span className={styles.walletOpAmount}>
                      <strong
                        className={
                          op.direction === "receivable" ? styles.walletReceivable : undefined
                        }
                      >
                        {op.direction === "receivable" ? "+" : "−"}
                        {formatWalletRub(op.amount)}
                      </strong>
                      <small>{op.direction === "receivable" ? "мне должны" : "я должен"}</small>
                    </span>
                  </label>
                </li>
              ))}
            </ul>

            {!loading && !operations.length ? (
              <p className={styles.walletDrawerMuted}>
                {tab === "hidden" ? "Скрытых операций нет." : "В кошельке пока пусто."}
              </p>
            ) : null}
          </>
        ) : (
          <div
            role="dialog"
            aria-label={
              pendingConfirm === "hide"
                ? "Подтверждение скрытия операций"
                : "Подтверждение возврата операций"
            }
            className={styles.confirmation}
          >
            <p>
              <strong>
                {pendingConfirm === "hide" ? selectedLive.length : selectedHidden.length}
              </strong>{" "}
              {(pendingConfirm === "hide" ? selectedLive.length : selectedHidden.length) === 1
                ? "операция"
                : "операций"}{" "}
              на сумму <strong>{formatWalletRub(selectedSum)}</strong>.
            </p>
            {pendingConfirm === "hide" && confirmCounterparties.length ? (
              <p className={styles.walletDrawerMuted}>
                Изменится расчёт с контрагентами: {confirmCounterparties.join(", ")}. Заказы,
                сертификаты и выплаты не меняются.
              </p>
            ) : null}
            {pendingConfirm === "restore" ? (
              <p className={styles.walletDrawerMuted}>
                Операции снова появятся в кошельке партнёра и в расчётах с контрагентами.
              </p>
            ) : null}
            <label className={styles.field}>
              Причина
              <textarea
                rows={3}
                value={reason}
                disabled={busy}
                onChange={(e) => setReason(e.target.value)}
              />
            </label>
            <div className={styles.actions}>
              <Button variant="secondary" disabled={busy} onClick={() => setPendingConfirm(null)}>
                Назад
              </Button>
              <Button
                className={pendingConfirm === "hide" ? styles.danger : undefined}
                disabled={busy || reason.trim().length < 5}
                onClick={() => void applyMutation(pendingConfirm)}
              >
                {busy
                  ? "Выполнение…"
                  : pendingConfirm === "hide"
                    ? "Скрыть"
                    : "Вернуть в учёт"}
              </Button>
            </div>
          </div>
        )}
      </div>

      {!pendingConfirm ? (
        <footer className={styles.walletDrawerFooter}>
          <span className={styles.walletFooterSummary}>
            {selectedOps.length ? (
              <>
                Выбрано: <strong>{selectedOps.length}</strong> · {formatWalletRub(selectedSum)}
              </>
            ) : (
              "Отметьте операции для скрытия или возврата."
            )}
          </span>
          <div className={styles.walletFooterActions}>
            {selectedHidden.length ? (
              <Button
                type="button"
                variant="secondary"
                disabled={busy}
                onClick={() => {
                  setReason("Тестовые данные");
                  setPendingConfirm("restore");
                }}
              >
                Вернуть в учёт
                {selectedLive.length ? "" : ` (${selectedHidden.length})`}
              </Button>
            ) : null}
            {selectedLive.length ? (
              <Button
                type="button"
                className={styles.danger}
                disabled={busy}
                onClick={() => {
                  setReason("Тестовые данные");
                  setPendingConfirm("hide");
                }}
              >
                Скрыть из кошелька ({selectedLive.length})
              </Button>
            ) : null}
          </div>
        </footer>
      ) : null}
    </dialog>
  );
}