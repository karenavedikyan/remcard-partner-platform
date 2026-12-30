"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { IcCheck, IcLock, IcPlus, IcX } from "@/components/doorCalculator/DoorWizardIcons";
import { DoorOrderDialogClose } from "./DoorOrderDialogClose";
import { Button } from "@/components/ui/Button";
import { RemcardApiError } from "@/lib/api-client";
import { postOrganizationCalcCrewTask } from "@/lib/organization-calc-crew-tasks/api";
import { fetchOrganizationDoorQuotes } from "@/lib/organization-door-quotes/api";
import { doorPurchasePickOrders } from "@/lib/organization-door-purchases/from-quotes-desk";
import type { OrganizationCalcCrewTaskWorkLine } from "@/lib/organization-calc-crew-tasks/types";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";
import styles from "./door-quotes-desk.module.css";

const WORK_PICK = [
  "Установка двери с коробкой",
  "Установка доборов",
  "Врезка ручки и защёлки",
  "Замер проёма",
  "Монтаж полотна",
  "Демонтаж двери с коробкой",
];

type BlankLine = {
  key: string;
  name: string;
  qty: string;
  unit: string;
  price: string;
};

type Props = {
  open: boolean;
  executorChips: string[];
  onClose: () => void;
  onCreated?: () => void;
  onSay?: (message: string) => void;
};

function newBlankLine(): BlankLine {
  return {
    key: `l-${Math.random().toString(36).slice(2, 9)}`,
    name: "",
    qty: "1",
    unit: "шт",
    price: "",
  };
}

export function DoorCrewTaskNewDialog({ open, executorChips, onClose, onCreated, onSay }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [executor, setExecutor] = useState("");
  const [place, setPlace] = useState("");
  const [orderQuoteId, setOrderQuoteId] = useState("");
  const [orders, setOrders] = useState<OrganizationDoorQuoteListItem[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [lines, setLines] = useState<BlankLine[]>(() => [newBlankLine()]);

  const reset = useCallback(() => {
    setBusy(false);
    setError(null);
    setTitle("");
    setExecutor("");
    setPlace("");
    setOrderQuoteId("");
    setLines([newBlankLine()]);
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      reset();
      if (!dialog.open) {
        if (typeof dialog.showModal === "function") dialog.showModal();
        else dialog.setAttribute("open", "");
      }
    } else if (dialog.open) {
      if (typeof dialog.close === "function") dialog.close();
      else dialog.removeAttribute("open");
    }
  }, [open, reset]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setOrdersLoading(true);
    void fetchOrganizationDoorQuotes()
      .then((res) => {
        if (!cancelled) setOrders(doorPurchasePickOrders(res.items));
      })
      .catch(() => {
        if (!cancelled) setOrders([]);
      })
      .finally(() => {
        if (!cancelled) setOrdersLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  const linesForApi = (): OrganizationCalcCrewTaskWorkLine[] => {
    const out: OrganizationCalcCrewTaskWorkLine[] = [];
    for (const line of lines) {
      const name = line.name.trim();
      const qty = Number(line.qty);
      const unit = line.unit.trim() || "шт";
      const price = Number(line.price);
      if (!name || !Number.isFinite(qty) || qty <= 0) continue;
      if (!Number.isFinite(price) || price < 0) continue;
      out.push({ name, qty, unit, price: Math.round(price) });
    }
    return out;
  };

  const addWorkPick = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setLines((prev) => {
      const empty = prev.find((l) => !l.name.trim());
      if (empty) {
        return prev.map((l) => (l.key === empty.key ? { ...l, name: trimmed } : l));
      }
      return [...prev, { ...newBlankLine(), name: trimmed }];
    });
  };

  const save = async () => {
    const works = linesForApi();
    if (!works.length) {
      setError("Добавьте хотя бы одну работу с объёмом");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const exec = executor.trim();
      const res = await postOrganizationCalcCrewTask({
        title: title.trim() || undefined,
        executor: exec || undefined,
        place: place.trim() || undefined,
        quoteId: orderQuoteId.trim() || undefined,
        works,
      });
      onSay?.(
        exec ? `Задание сохранено: ${exec}` : "Задание сохранено. Назначьте исполнителя",
      );
      onCreated?.();
      onClose();
      void res;
    } catch (caught) {
      setError(
        caught instanceof RemcardApiError
          ? caught.message
          : caught instanceof Error
            ? caught.message
            : "Не удалось сохранить задание",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className={`${styles.orderDialog} ${styles.orderCardDialogWide}`}
      aria-labelledby={titleId}
      data-testid="door-crew-task-new-dialog"
      onClose={onClose}
    >
      <div className={`stack ${styles.orderDialogBody}`}>
        <header className={styles.orderDialogHead}>
          <h2 id={titleId}>Новое задание монтажникам</h2>
          <DoorOrderDialogClose onClick={onClose} />
        </header>
        <div className={styles.cdForm} data-testid="cd-task-blank">
          {error ? <p className={styles.deskDialogError}>{error}</p> : null}
          <label className={styles.orF}>
            <span>Что сделать</span>
            <input
              value={title}
              placeholder="Например, установка дверей"
              disabled={busy}
              data-testid="cd-title"
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
          <label className={styles.orF}>
            <span>Исполнитель</span>
            <input
              value={executor}
              placeholder="Мастер или бригада. Можно назначить позже"
              disabled={busy}
              data-testid="cd-who"
              onChange={(e) => setExecutor(e.target.value)}
            />
          </label>
          {executorChips.length ? (
            <div className={styles.chRcs} data-testid="cd-crew">
              <div className={styles.chRcsRow}>
                {executorChips.map((name, i) => (
                  <button
                    key={name}
                    type="button"
                    className={`${styles.chip} ${styles.chRcsChip}`}
                    data-testid={`cd-crew-${i}`}
                    onClick={() => setExecutor(name)}
                  >
                    <span>{name}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          <div className={styles.cdLines}>
            <div className={`${styles.cdLine} ${styles.cdLineTask} ${styles.cdLineHead} ${styles.cdLineTaskHead}`}>
              <span>Работа</span>
              <span>Объём</span>
              <span>Ед.</span>
              <span>Оплата</span>
              <span />
            </div>
            {lines.map((line) => (
              <div key={line.key} className={`${styles.cdLine} ${styles.cdLineTask}`}>
                <input
                  value={line.name}
                  placeholder="Работа"
                  aria-label="Работа"
                  disabled={busy}
                  onChange={(e) =>
                    setLines((prev) =>
                      prev.map((x) => (x.key === line.key ? { ...x, name: e.target.value } : x)),
                    )
                  }
                />
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step={1}
                  value={line.qty}
                  aria-label="Объём"
                  disabled={busy}
                  onChange={(e) =>
                    setLines((prev) =>
                      prev.map((x) => (x.key === line.key ? { ...x, qty: e.target.value } : x)),
                    )
                  }
                />
                <input
                  value={line.unit}
                  aria-label="Единица"
                  disabled={busy}
                  onChange={(e) =>
                    setLines((prev) =>
                      prev.map((x) => (x.key === line.key ? { ...x, unit: e.target.value } : x)),
                    )
                  }
                />
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step={10}
                  value={line.price}
                  placeholder="₽ за ед."
                  aria-label="Оплата за ед."
                  disabled={busy}
                  onChange={(e) =>
                    setLines((prev) =>
                      prev.map((x) => (x.key === line.key ? { ...x, price: e.target.value } : x)),
                    )
                  }
                />
                <button
                  type="button"
                  className={styles.cdLineRemove}
                  aria-label="Убрать строку"
                  disabled={busy || lines.length <= 1}
                  onClick={() =>
                    setLines((prev) =>
                      prev.length <= 1 ? prev : prev.filter((x) => x.key !== line.key),
                    )
                  }
                >
                  <IcX className="i" aria-hidden />
                </button>
              </div>
            ))}
          </div>
          <div className={styles.cdAddrow}>
            <Button
              type="button"
              variant="secondary"
              data-testid="cd-l-add"
              disabled={busy}
              onClick={() => setLines((prev) => [...prev, newBlankLine()])}
            >
              <IcPlus width={18} height={18} aria-hidden />
              Добавить строку
            </Button>
            <select
              value=""
              aria-label="Добавить работу из списка"
              data-testid="cd-cat"
              disabled={busy}
              onChange={(e) => {
                if (e.target.value) addWorkPick(e.target.value);
                e.target.value = "";
              }}
            >
              <option value="">Из списка работ</option>
              {WORK_PICK.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>
          </div>
          <label className={styles.orF}>
            <span>К заказу</span>
            <select
              value={orderQuoteId}
              disabled={busy || ordersLoading}
              data-testid="cd-task-order"
              onChange={(e) => setOrderQuoteId(e.target.value)}
            >
              <option value="">Без заказа</option>
              {orders.map((order) => {
                const client = order.client.trim() || "Клиент не указан";
                const label =
                  order.orderNo != null ? `№ ${order.orderNo} · ${client}` : client;
                return (
                  <option key={order.id} value={order.id}>
                    {label}
                  </option>
                );
              })}
            </select>
          </label>
          <label className={styles.orF}>
            <span>Клиент или адрес</span>
            <input
              value={place}
              placeholder="Если задание не по заказу"
              disabled={busy}
              onChange={(e) => setPlace(e.target.value)}
            />
          </label>
          <p className={styles.chHint}>
            <IcLock className="i" aria-hidden />
            <span>
              Монтажник увидит работы, объём и свою оплату. Цены для клиента остаются у вас.
            </span>
          </p>
          <div className={styles.chDfoot}>
            <Button
              type="button"
              variant="primary"
              data-testid="cd-t-blank-ok"
              disabled={busy}
              onClick={() => void save()}
            >
              <IcCheck width={18} height={18} aria-hidden />
              Сохранить задание
            </Button>
          </div>
        </div>
      </div>
    </dialog>
  );
}