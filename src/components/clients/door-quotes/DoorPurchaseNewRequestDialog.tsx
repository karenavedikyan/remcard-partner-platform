"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  IcCheck,
  IcChevronRight,
  IcInfo,
  IcLock,
  IcPencil,
  IcPlus,
  IcX,
} from "@/components/doorCalculator/DoorWizardIcons";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { DoorCatalogSearchField } from "@/components/doorCalculator/DoorCatalogSearchField";
import { DoorOrderDialogClose } from "./DoorOrderDialogClose";
import { Button } from "@/components/ui/Button";
import { RemcardApiError } from "@/lib/api-client";
import { fetchPartnerCatalogListClient } from "@/lib/partner-1c-catalog/api";
import { defaultPartnerCatalogListQuery } from "@/lib/partner-1c-catalog/list-query";
import {
  fetchOrganizationDoorQuote,
  fetchOrganizationDoorQuotes,
} from "@/lib/organization-door-quotes/api";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";
import {
  fetchOrganizationDoorPurchases,
  postOrganizationDoorPurchase,
  postOrganizationDoorPurchaseFromQuotes,
  postOrganizationDoorPurchaseFromQuotesPlan,
} from "@/lib/organization-door-purchases/api";
import { doorPurchaseBlankLinesWithOrderParts } from "@/lib/organization-door-purchases/blank-order-lines";
import {
  doorPurchasePickOrders,
  doorPurchasePickQuotes,
  existingPurchaseSellersLabel,
  purchaseLineCountFromQuoteState,
  purchasePickDefaultSelected,
  purchasePositionsLabel,
  purchasesLinkedToQuote,
} from "@/lib/organization-door-purchases/from-quotes-desk";
import type {
  OrganizationDoorPurchaseLine,
  OrganizationDoorPurchaseSellerLineGroup,
} from "@/lib/organization-door-purchases/types";
import { doorPurchasesDeskSellerDisplayName } from "@/lib/organization-door-purchases/desk-logic";
import { pluralRu } from "@/lib/repair-projects/format";
import type { DoorPurchaseNewRequestEntry } from "./door-purchase-new-request-entry";
import styles from "./door-quotes-desk.module.css";

type Step = "new" | "from" | "merge" | "blank";

type PickRow = {
  item: OrganizationDoorQuoteListItem;
  lineCount: number;
  linkedPurchases: ReturnType<typeof purchasesLinkedToQuote>;
};

type BlankLine = {
  key: string;
  name: string;
  qty: string;
  unit: string;
};

type Props = {
  open: boolean;
  entry?: DoorPurchaseNewRequestEntry;
  onClose: () => void;
  onCreated?: () => void;
  onSay?: (message: string) => void;
};

function newBlankLine(): BlankLine {
  return { key: `l-${Math.random().toString(36).slice(2, 9)}`, name: "", qty: "1", unit: "шт" };
}

function partsBreakdownLabel(
  parts: NonNullable<OrganizationDoorPurchaseLine["parts"]>,
  quotesById: Map<string, OrganizationDoorQuoteListItem>,
): string {
  return parts
    .map((p) => {
      const q = quotesById.get(p.quoteId);
      const label = q?.orderNo != null ? `№ ${q.orderNo}` : q?.client?.trim() || "заказ";
      const qtyLabel = Number.isInteger(p.qty) ? String(p.qty) : String(p.qty).replace(".", ",");
      return `${label}: ${qtyLabel}`;
    })
    .join(" · ");
}

export function DoorPurchaseNewRequestDialog({
  open,
  entry = null,
  onClose,
  onCreated,
  onSay,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const pendingQuotePreselect = useRef<string[] | null>(null);
  const [step, setStep] = useState<Step>("new");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [pickLoading, setPickLoading] = useState(false);
  const [pickRows, setPickRows] = useState<PickRow[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const [planQuoteIds, setPlanQuoteIds] = useState<string[]>([]);
  const [mergeGroups, setMergeGroups] = useState<OrganizationDoorPurchaseSellerLineGroup[]>([]);
  const [quotesById, setQuotesById] = useState<Map<string, OrganizationDoorQuoteListItem>>(new Map());

  const [seller, setSeller] = useState("");
  const [blankOrderQuoteId, setBlankOrderQuoteId] = useState("");
  const [blankOrders, setBlankOrders] = useState<OrganizationDoorQuoteListItem[]>([]);
  const [blankOrdersLoading, setBlankOrdersLoading] = useState(false);
  const [blankLines, setBlankLines] = useState<BlankLine[]>(() => [newBlankLine()]);
  const [sellerChips, setSellerChips] = useState<string[]>([]);
  const [catalogQ, setCatalogQ] = useState("");
  const [catalogHits, setCatalogHits] = useState<string[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(false);

  const dialogTitle = useMemo(() => {
    if (entry?.kind === "fromQuotes" && step === "from" && entry.dialogTitle?.trim()) {
      return entry.dialogTitle.trim();
    }
    switch (step) {
      case "new":
        return "Новая заявка продавцу";
      case "from":
        return "Заявка из заказов";
      case "merge":
        return "Сборная заявка";
      case "blank":
        return "Заявка с нуля";
      default:
        return "Новая заявка";
    }
  }, [step, entry]);

  const resetState = useCallback(() => {
    setStep("new");
    setBusy(false);
    setError(null);
    setPickLoading(false);
    setPickRows([]);
    setSelectedIds(new Set());
    setPlanQuoteIds([]);
    setMergeGroups([]);
    setQuotesById(new Map());
    setSeller("");
    setBlankOrderQuoteId("");
    setBlankOrders([]);
    setBlankOrdersLoading(false);
    setBlankLines([newBlankLine()]);
    setCatalogQ("");
    setCatalogHits([]);
    pendingQuotePreselect.current = null;
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    resetState();
    if (entry?.kind === "fromQuotes") {
      pendingQuotePreselect.current = [...entry.quoteIds];
      setStep("from");
    }
    if (!dialog.open) {
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
    }
    return () => {
      if (dialog.open) {
        if (typeof dialog.close === "function") dialog.close();
        else dialog.removeAttribute("open");
      }
    };
  }, [open, resetState, entry]);

  const loadPickSources = useCallback(async () => {
    setPickLoading(true);
    setError(null);
    try {
      const [quotesRes, purchasesRes] = await Promise.all([
        fetchOrganizationDoorQuotes(),
        fetchOrganizationDoorPurchases(),
      ]);
      const orders = doorPurchasePickOrders(quotesRes.items);
      const quotes = doorPurchasePickQuotes(quotesRes.items);
      const candidates = [...orders, ...quotes];
      const byId = new Map(quotesRes.items.map((j) => [j.id, j]));
      setQuotesById(byId);

      const chips = new Set<string>();
      for (const p of purchasesRes.items) {
        const name = p.seller.trim();
        if (name) chips.add(name);
      }
      setSellerChips([...chips].slice(0, 12));

      const details = await Promise.all(
        candidates.map(async (item) => {
          try {
            const detail = await fetchOrganizationDoorQuote(item.id);
            const lineCount = purchaseLineCountFromQuoteState(detail.item.state);
            const linkedPurchases = purchasesLinkedToQuote(purchasesRes.items, item.id);
            return { item, lineCount, linkedPurchases };
          } catch {
            return { item, lineCount: 0, linkedPurchases: [] as PickRow["linkedPurchases"] };
          }
        }),
      );
      setPickRows(details);
      const initial = new Set<string>();
      for (const row of details) {
        if (
          purchasePickDefaultSelected(
            { id: row.item.id, status: row.item.status, lineCount: row.lineCount },
            row.linkedPurchases.length,
          )
        ) {
          initial.add(row.item.id);
        }
      }
      if (pendingQuotePreselect.current?.length) {
        setSelectedIds(new Set(pendingQuotePreselect.current));
        pendingQuotePreselect.current = null;
      } else {
        setSelectedIds(initial);
      }
    } catch (caught) {
      setError(caught instanceof RemcardApiError ? caught.message : "Не удалось загрузить список");
    } finally {
      setPickLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open && step === "from" && !pickRows.length && !pickLoading) {
      void loadPickSources();
    }
  }, [open, step, pickRows.length, pickLoading, loadPickSources]);

  const togglePick = (row: PickRow) => {
    if (row.lineCount <= 0) return;
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(row.item.id)) next.delete(row.item.id);
      else next.add(row.item.id);
      return next;
    });
  };

  const runFromPlan = async () => {
    const quoteIds = [...selectedIds];
    if (!quoteIds.length) {
      setError("Отметьте хотя бы один заказ или просчёт");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const plan = await postOrganizationDoorPurchaseFromQuotesPlan({ quoteIds });
      setPlanQuoteIds(quoteIds);
      setMergeGroups(plan.groups.map((g) => ({ seller: g.seller, lines: g.lines })));
      setStep("merge");
    } catch (caught) {
      setError(caught instanceof RemcardApiError ? caught.message : "Не удалось собрать заявку");
    } finally {
      setBusy(false);
    }
  };

  const runFromCreate = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await postOrganizationDoorPurchaseFromQuotes({
        quoteIds: planQuoteIds,
        groups: mergeGroups,
        hideMe: false,
        send: false,
      });
      onSay?.(
        res.items.length === 1
          ? "Заявка сохранена"
          : `Создано заявок: ${res.items.length}`,
      );
      onCreated?.();
      onClose();
    } catch (caught) {
      setError(caught instanceof RemcardApiError ? caught.message : "Не удалось создать заявки");
    } finally {
      setBusy(false);
    }
  };

  const blankLinesForApi = (): OrganizationDoorPurchaseLine[] => {
    const out: OrganizationDoorPurchaseLine[] = [];
    blankLines.forEach((line, index) => {
      const name = line.name.trim();
      const qty = Number(line.qty);
      const unit = line.unit.trim() || "шт";
      if (!name || !Number.isFinite(qty) || qty <= 0) return;
      out.push({ k: `m${index + 1}`, name, unit, qty, est: null });
    });
    return out;
  };

  const runBlankSave = async () => {
    const lines = doorPurchaseBlankLinesWithOrderParts(
      blankLinesForApi(),
      blankOrderQuoteId.trim() || null,
    );
    if (!lines.length) {
      setError("Добавьте хотя бы одну позицию");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await postOrganizationDoorPurchase({
        seller: seller.trim(),
        lines,
        hideMe: false,
        send: false,
      });
      onSay?.("Заявка сохранена");
      onCreated?.();
      onClose();
    } catch (caught) {
      setError(caught instanceof RemcardApiError ? caught.message : "Не удалось сохранить заявку");
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (!open || step !== "blank") return;
    let cancelled = false;
    setBlankOrdersLoading(true);
    void fetchOrganizationDoorQuotes()
      .then((res) => {
        if (cancelled) return;
        setBlankOrders(doorPurchasePickOrders(res.items));
      })
      .catch(() => {
        if (!cancelled) setBlankOrders([]);
      })
      .finally(() => {
        if (!cancelled) setBlankOrdersLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, step]);

  useEffect(() => {
    if (step !== "blank" || !catalogQ.trim()) {
      setCatalogHits([]);
      return;
    }
    const q = catalogQ.trim();
    const timer = setTimeout(() => {
      setCatalogLoading(true);
      void fetchPartnerCatalogListClient({ ...defaultPartnerCatalogListQuery(), q, page: 1 }, {
        manage: false,
      })
        .then((snap) => {
          const names = snap.models
            .map((m) => m.name.trim())
            .filter(Boolean)
            .slice(0, 30);
          setCatalogHits(names);
        })
        .catch(() => setCatalogHits([]))
        .finally(() => setCatalogLoading(false));
    }, 300);
    return () => clearTimeout(timer);
  }, [catalogQ, step]);

  const addCatalogName = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setBlankLines((prev) => {
      const empty = prev.find((l) => !l.name.trim());
      if (empty) {
        return prev.map((l) => (l.key === empty.key ? { ...l, name: trimmed } : l));
      }
      return [...prev, { ...newBlankLine(), name: trimmed }];
    });
    setCatalogQ("");
    setCatalogHits([]);
  };

  const manyQuotesInPlan = planQuoteIds.length > 1;

  const renderPickRow = (row: PickRow) => {
    const { item, lineCount, linkedPurchases } = row;
    const disabled = lineCount <= 0;
    const checked = selectedIds.has(item.id);
    const parts: string[] = [item.title, item.meta];
    parts.push(purchasePositionsLabel(lineCount));
    const sellers = existingPurchaseSellersLabel(linkedPurchases);
    if (sellers) parts.push(`заявка уже есть: ${sellers}`);
    const head =
      item.orderNo != null ? `№ ${item.orderNo} · ${item.client || "Клиент не указан"}` : item.client || "Клиент не указан";

    return (
      <label
        key={item.id}
        className={`${styles.cdPick}${disabled ? ` ${styles.cdPickOff}` : ""}`}
        data-testid={`cd-pick-${item.id}`}
      >
        <input
          type="checkbox"
          checked={checked}
          disabled={disabled || busy}
          onChange={() => togglePick(row)}
        />
        <span>
          <strong>{head}</strong>
          <small>{parts.filter(Boolean).join(" · ")}</small>
        </span>
      </label>
    );
  };

  const orderRows = pickRows.filter((r) => r.item.status === "order");
  const quoteOnlyRows = pickRows.filter((r) =>
    doorPurchasePickQuotes([r.item]).some((q) => q.id === r.item.id),
  );

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      className={styles.deskDialog}
      aria-labelledby={titleId}
      data-testid="door-purchase-new-dialog"
      onClose={onClose}
    >
      <div className={styles.deskDialogHead}>
        <h2 id={titleId}>{dialogTitle}</h2>
        <DoorOrderDialogClose onClick={onClose} />
      </div>
      <div className={styles.deskDialogBody} data-ch-embed>
        {error ? (
          <p className={styles.deskDialogError} role="alert">
            {error}
          </p>
        ) : null}

        {step === "new" ? (
          <div className={styles.cdNew} data-testid="cd-buy-new">
            <button
              type="button"
              className={styles.cdOpt}
              data-testid="cd-b-from"
              onClick={() => setStep("from")}
            >
              <RtIconByName name="layers" className="i" aria-hidden />
              <span>
                <strong>Из заказов и просчётов</strong>
                <small>
                  Одна заявка продавцу на несколько заказов: одинаковые позиции сложатся
                </small>
              </span>
              <IcChevronRight className="i" aria-hidden />
            </button>
            <button
              type="button"
              className={styles.cdOpt}
              data-testid="cd-b-blank"
              onClick={() => setStep("blank")}
            >
              <IcPencil className="i" aria-hidden />
              <span>
                <strong>С нуля</strong>
                <small>Впишите позиции сами или добавьте из каталога</small>
              </span>
              <IcChevronRight className="i" aria-hidden />
            </button>
          </div>
        ) : null}

        {step === "from" ? (
          <div className={styles.cdFrom} data-testid="cd-buy-from">
            {pickLoading ? <p className="muted">Загрузка…</p> : null}
            {!pickLoading && !orderRows.length && !quoteOnlyRows.length ? (
              <>
                <p className={styles.deskDialogHint}>
                  Заказов и просчётов пока нет. Заявку можно создать с нуля.
                </p>
                <div className={styles.chDfoot}>
                  <Button type="button" variant="primary" onClick={() => setStep("blank")}>
                    <IcPencil width={18} height={18} aria-hidden />
                    С нуля
                  </Button>
                </div>
              </>
            ) : null}
            {!pickLoading && orderRows.length ? (
              <div className={styles.cdPicks}>
                <small>Заказы в работе</small>
                {orderRows.map(renderPickRow)}
              </div>
            ) : null}
            {!pickLoading && quoteOnlyRows.length ? (
              <div className={styles.cdPicks}>
                <small>Просчёты</small>
                {quoteOnlyRows.map(renderPickRow)}
              </div>
            ) : null}
            {!pickLoading && (orderRows.length || quoteOnlyRows.length) ? (
              <>
                <p className={styles.chHint}>
                  <IcInfo className="i" aria-hidden />
                  <span>
                    Позиции разложатся по продавцам. Одинаковые позиции из разных заказов сложатся
                    в одну строку.
                  </span>
                </p>
                <div className={styles.chDfoot}>
                  <Button
                    type="button"
                    variant="primary"
                    data-testid="cd-b-from-next"
                    disabled={busy}
                    onClick={() => void runFromPlan()}
                  >
                    <RtIconByName name="layers" width={18} height={18} aria-hidden />
                    Собрать заявку
                  </Button>
                </div>
              </>
            ) : null}
          </div>
        ) : null}

        {step === "merge" ? (
          <div className={styles.cdMerge} data-testid="cd-buy-merge">
            <p className={styles.chDsum}>
              {manyQuotesInPlan
                ? `Выбрано заказов и просчётов: ${planQuoteIds.length}`
                : "Один заказ"}{" "}
              · заявок получится: <strong>{mergeGroups.length}</strong>
            </p>
            {mergeGroups.map((group, gi) => (
              <section key={gi} className={styles.cdGrp} data-testid={`cd-grp-${gi}`}>
                <label className={styles.orF}>
                  <span>Продавец</span>
                  <input
                    value={group.seller}
                    placeholder="Магазин или компания"
                    disabled={busy}
                    data-cd-seller={gi}
                    onChange={(e) => {
                      const v = e.target.value;
                      setMergeGroups((prev) =>
                        prev.map((g, i) => (i === gi ? { ...g, seller: v } : g)),
                      );
                    }}
                  />
                </label>
                <div className={styles.chBt}>
                  <div className={`${styles.chBtRow} ${styles.chBtHead}`}>
                    <span>Позиция</span>
                    <span>Кол-во</span>
                  </div>
                  {group.lines.map((line) => {
                    const parts =
                      manyQuotesInPlan && line.parts?.length
                        ? partsBreakdownLabel(line.parts, quotesById)
                        : "";
                    return (
                      <div key={line.k} className={styles.chBtRow}>
                        <strong>
                          {line.name}
                          {parts ? <small className={styles.cdParts}>{parts}</small> : null}
                        </strong>
                        <span>
                          {line.qty} {line.unit}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
            <p className={styles.chHint}>
              <IcLock className="i" aria-hidden />
              <span>
                Продавец увидит позиции и общее количество. Клиенты, номера заказов и ваши цены
                остаются у вас.
              </span>
            </p>
            <div className={styles.chDfootMerge}>
              <button
                type="button"
                className={styles.chLink}
                data-testid="cd-b-merge-back"
                disabled={busy}
                onClick={() => setStep("from")}
              >
                Назад
              </button>
              <Button
                type="button"
                variant="primary"
                data-testid="cd-b-from-ok"
                disabled={busy}
                onClick={() => void runFromCreate()}
              >
                <IcCheck width={18} height={18} aria-hidden />
                Создать {mergeGroups.length}{" "}
                {pluralRu(mergeGroups.length, "заявку", "заявки", "заявок")}
              </Button>
            </div>
          </div>
        ) : null}

        {step === "blank" ? (
          <div className={styles.cdForm} data-testid="cd-buy-blank">
            <label className={styles.orF}>
              <span>Продавец</span>
              <input
                value={seller}
                placeholder="Магазин или компания"
                disabled={busy}
                data-testid="cd-who"
                onChange={(e) => setSeller(e.target.value)}
              />
            </label>
            {sellerChips.length ? (
              <div className={styles.chRcs}>
                <div className={styles.chRcsRow}>
                  {sellerChips.map((name, i) => (
                    <button
                      key={name}
                      type="button"
                      className={`${styles.chip} ${styles.chRcsChip}`}
                      data-testid={`cd-seller-${i}`}
                      onClick={() => setSeller(name)}
                    >
                      <span>{doorPurchasesDeskSellerDisplayName(name)}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
            <label className={styles.orF}>
              <span>К заказу</span>
              <select
                value={blankOrderQuoteId}
                disabled={busy || blankOrdersLoading}
                data-testid="cd-blank-order"
                onChange={(e) => setBlankOrderQuoteId(e.target.value)}
              >
                <option value="">Без заказа</option>
                {blankOrders.map((order) => {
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
            <div className={styles.cdLines}>
              <div className={`${styles.cdLine} ${styles.cdLineHead}`}>
                <span>Название</span>
                <span>Кол-во</span>
                <span>Ед.</span>
                <span />
              </div>
              {blankLines.map((line) => (
                <div key={line.key} className={styles.cdLine}>
                  <input
                    value={line.name}
                    placeholder="Название"
                    aria-label="Название"
                    disabled={busy}
                    onChange={(e) =>
                      setBlankLines((prev) =>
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
                    aria-label="Количество"
                    disabled={busy}
                    onChange={(e) =>
                      setBlankLines((prev) =>
                        prev.map((x) => (x.key === line.key ? { ...x, qty: e.target.value } : x)),
                      )
                    }
                  />
                  <input
                    value={line.unit}
                    aria-label="Единица"
                    disabled={busy}
                    onChange={(e) =>
                      setBlankLines((prev) =>
                        prev.map((x) => (x.key === line.key ? { ...x, unit: e.target.value } : x)),
                      )
                    }
                  />
                  <button
                    type="button"
                    className={styles.cdLineRemove}
                    aria-label="Убрать строку"
                    disabled={busy || blankLines.length <= 1}
                    onClick={() =>
                      setBlankLines((prev) =>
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
                onClick={() => setBlankLines((prev) => [...prev, newBlankLine()])}
              >
                <IcPlus width={18} height={18} aria-hidden />
                Добавить строку
              </Button>
              <div className={styles.cdCatalogPick}>
                <DoorCatalogSearchField
                  value={catalogQ}
                  onChange={setCatalogQ}
                  placeholder={catalogLoading ? "Поиск…" : "Из каталога"}
                  ariaLabel="Добавить из каталога"
                  testId="cd-cat"
                />
                {catalogHits.length ? (
                  <ul className={styles.cdCatalogHits} role="listbox">
                    {catalogHits.map((name) => (
                      <li key={name}>
                        <button type="button" onClick={() => addCatalogName(name)}>
                          {name}
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </div>
            <p className={styles.chHint}>
              <IcLock className="i" aria-hidden />
              <span>
                Продавец увидит позиции и количество. Клиент и ваши цены остаются у вас.
              </span>
            </p>
            <div className={styles.chDfoot}>
              <Button
                type="button"
                variant="primary"
                data-testid="cd-b-blank-ok"
                disabled={busy}
                onClick={() => void runBlankSave()}
              >
                <IcCheck width={18} height={18} aria-hidden />
                Сохранить заявку
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </dialog>
  );
}