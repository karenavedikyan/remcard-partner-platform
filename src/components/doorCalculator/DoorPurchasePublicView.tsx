"use client";

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RepairProjectPublicChrome } from "@/components/repair-projects/public/RepairProjectPublicChrome";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RemcardApiError } from "@/lib/api-client";
import {
  fetchPublicDoorPurchase,
  postPublicDoorPurchaseAnswer,
  postPublicDoorPurchaseShipped,
} from "@/lib/organization-door-purchases/api";
import {
  buildPublicDoorPurchaseAnswerFormData,
  DOOR_PURCHASE_PUBLIC_AVAILABILITY_OPTIONS,
  draftsFromPublicDoorPurchaseAnswer,
  emptyPublicDoorPurchaseLineDrafts,
  publicDoorPurchaseAnswerTermLine,
  publicDoorPurchaseCanEdit,
  publicDoorPurchaseCanMarkShipped,
  PUBLIC_DOOR_PURCHASE_UNIT_PRICE_LABEL,
  publicDoorPurchaseLineSum,
  publicDoorPurchasePositionsMeta,
  publicDoorPurchaseQtyLabel,
  publicDoorPurchaseReadonlyTotal,
  publicDoorPurchaseSellerTotal,
  publicDoorPurchaseStatusMessage,
  type PublicDoorPurchaseLineDraft,
  validatePublicDoorPurchaseAnswer,
} from "@/lib/organization-door-purchases/public-logic";
import type { PublicDoorPurchaseGetResponse } from "@/lib/organization-door-purchases/types";
import "@/components/repair-projects/repair-projects.global.css";
import "@/components/doorCalculator/door-purchase-public.css";

const FOOT = "Страница открыта по личной ссылке и скрыта от поиска.";

const ACCEPT_INVOICE = ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png";

type Props = { token: string };

type ViewState =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ready"; data: PublicDoorPurchaseGetResponse };

export function DoorPurchasePublicView({ token }: Props) {
  const [view, setView] = useState<ViewState>({ kind: "loading" });
  const [drafts, setDrafts] = useState<PublicDoorPurchaseLineDraft[]>([]);
  const [term, setTerm] = useState("");
  const [invoiceFile, setInvoiceFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [say, setSay] = useState<string | null>(null);
  const [missKeys, setMissKeys] = useState<ReadonlySet<string>>(() => new Set());
  const fileInputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setView({ kind: "loading" });
    setSay(null);
    try {
      const data = await fetchPublicDoorPurchase(token);
      setView({ kind: "ready", data });
      if (publicDoorPurchaseCanEdit(data.status)) {
        setDrafts(emptyPublicDoorPurchaseLineDrafts(data.lines));
        setTerm("");
        setInvoiceFile(null);
      } else {
        setDrafts(draftsFromPublicDoorPurchaseAnswer(data));
        setTerm(data.answer?.term?.trim() ?? "");
      }
    } catch (caught) {
      setView({
        kind: "error",
        message:
          caught instanceof RemcardApiError && caught.status === 404
            ? "Ссылка недействительна или устарела."
            : "Не удалось загрузить заявку.",
      });
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const editing = view.kind === "ready" && publicDoorPurchaseCanEdit(view.data.status);
  const cancelled = view.kind === "ready" && view.data.status === "off";

  const goodsTotal = useMemo(() => {
    if (view.kind !== "ready" || !editing) return 0;
    const prices: Record<string, number> = {};
    const availability: Record<string, PublicDoorPurchaseLineDraft["availability"]> = {};
    for (const line of view.data.lines) {
      const draft = drafts.find((d) => d.k === line.k);
      const av = draft?.availability ?? "yes";
      availability[line.k] = av;
      if (av === "no") continue;
      const raw = draft?.price ?? "";
      const n = Number(raw.replace(/\s/g, "").replace(",", "."));
      if (Number.isFinite(n) && n > 0) prices[line.k] = Math.round(n);
    }
    return publicDoorPurchaseSellerTotal(view.data.lines, prices, availability);
  }, [view, drafts, editing]);

  const patchDraft = (k: string, patch: Partial<PublicDoorPurchaseLineDraft>) => {
    setDrafts((rows) => rows.map((row) => (row.k === k ? { ...row, ...patch } : row)));
    if (missKeys.has(k)) {
      setMissKeys((cur) => {
        const next = new Set(cur);
        next.delete(k);
        return next;
      });
    }
  };

  const onSubmitAnswer = async (e: FormEvent) => {
    e.preventDefault();
    if (view.kind !== "ready" || !editing) return;
    const check = validatePublicDoorPurchaseAnswer({
      lines: view.data.lines,
      drafts,
      term,
      invoice: invoiceFile,
    });
    if (!check.ok) {
      setSay(check.message);
      if (check.missKeys?.length) setMissKeys(new Set(check.missKeys));
      return;
    }
    setBusy(true);
    setSay(null);
    setMissKeys(new Set());
    try {
      const formData = buildPublicDoorPurchaseAnswerFormData({
        lines: view.data.lines,
        drafts,
        term,
        invoice: invoiceFile!,
      });
      const next = await postPublicDoorPurchaseAnswer(token, formData);
      setView({ kind: "ready", data: next });
      setDrafts(draftsFromPublicDoorPurchaseAnswer(next));
      setTerm(next.answer?.term?.trim() ?? "");
      setInvoiceFile(null);
    } catch (caught) {
      setSay(
        caught instanceof RemcardApiError
          ? caught.body?.error?.trim() || caught.message
          : "Не удалось отправить ответ",
      );
    } finally {
      setBusy(false);
    }
  };

  const onShipped = async () => {
    if (view.kind !== "ready" || !publicDoorPurchaseCanMarkShipped(view.data.status)) return;
    setBusy(true);
    setSay(null);
    try {
      const next = await postPublicDoorPurchaseShipped(token);
      setView({ kind: "ready", data: next });
    } catch (caught) {
      setSay(
        caught instanceof RemcardApiError
          ? caught.body?.error?.trim() || caught.message
          : "Не удалось отметить отгрузку",
      );
    } finally {
      setBusy(false);
    }
  };

  if (view.kind === "loading") {
    return (
      <RepairProjectPublicChrome foot={FOOT}>
        <p className="muted" data-testid="dp-public-loading">
          Загрузка…
        </p>
      </RepairProjectPublicChrome>
    );
  }

  if (view.kind === "error") {
    return (
      <RepairProjectPublicChrome foot={FOOT}>
        <p className="notice" role="alert" data-testid="dp-public-error">
          {view.message}
        </p>
      </RepairProjectPublicChrome>
    );
  }

  const { data } = view;
  const statusMessage = publicDoorPurchaseStatusMessage(data.status);
  const totalLabel = editing
    ? goodsTotal > 0
      ? `${goodsTotal.toLocaleString("ru-RU")} ₽`
      : "—"
    : publicDoorPurchaseReadonlyTotal(data);

  return (
    <RepairProjectPublicChrome foot={FOOT}>
      <div className="dp-public stack" data-testid="dp-public">
        <header className="panel stack dp-public__head">
          {data.from?.trim() ? (
            <p className="dp-public__from" data-testid="dp-public-from">
              Заявка от: {data.from.trim()}
            </p>
          ) : null}
          <h1 className="dp-public__title" data-testid="dp-public-title">
            <strong>{data.title?.trim() || "Заявка на закупку"}</strong>{" "}
            <span className="dp-public__meta" data-testid="dp-public-meta">
              {publicDoorPurchasePositionsMeta(data.lines.length, data.seller)}
            </span>
          </h1>
          {cancelled ? (
            <p
              className="dp-public__status dp-public__status--off"
              data-testid="dp-public-cancelled"
            >
              Заявка отменена
            </p>
          ) : statusMessage ? (
            <p className="dp-public__status" data-testid="dp-public-status">
              {statusMessage}
            </p>
          ) : null}
          {data.invoice?.name ? (
            <p className="dp-public__invoice" data-testid="dp-public-invoice-name">
              Счёт: {data.invoice.name}
            </p>
          ) : null}
        </header>

        {editing ? (
          <form className="panel dp-public__form" data-testid="dp-public-form" onSubmit={onSubmitAnswer}>
            <div className="dp-public__table">
              <div className="dp-public__headrow">
                <span>Позиция</span>
                <span>Кол-во</span>
                <span>{PUBLIC_DOOR_PURCHASE_UNIT_PRICE_LABEL}</span>
                <span>Наличие</span>
                <span className="dp-public__sum">Сумма</span>
              </div>
              {data.lines.map((line) => {
                const draft = drafts.find((d) => d.k === line.k);
                if (!draft) return null;
                const off = draft.availability === "no";
                const miss = missKeys.has(line.k);
                return (
                  <div
                    key={line.k}
                    className={`dp-public__row${off ? " is-off" : ""}${miss ? " is-miss" : ""}`}
                    data-testid={`dp-public-row-${line.k}`}
                  >
                    <div className="dp-public__name">
                      <strong>{line.name}</strong>
                    </div>
                    <div className="dp-public__qty" data-testid={`dp-public-qty-${line.k}`}>
                      {publicDoorPurchaseQtyLabel(line)}
                    </div>
                    <label className="dp-public__price">
                      <span className="dp-public__cell-label">{PUBLIC_DOOR_PURCHASE_UNIT_PRICE_LABEL}</span>
                      <span className="dp-public__price-unit">
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={12}
                          disabled={off}
                          value={draft.price}
                          data-testid={`dp-public-price-${line.k}`}
                          onChange={(e) => patchDraft(line.k, { price: e.target.value })}
                        />
                        <span className="dp-public__rub" aria-hidden>
                          ₽
                        </span>
                      </span>
                    </label>
                    <label className="dp-public__avail">
                      <span className="dp-public__cell-label">Наличие</span>
                      <select
                        value={draft.availability}
                        data-testid={`dp-public-avail-${line.k}`}
                        onChange={(e) =>
                          patchDraft(line.k, {
                            availability: e.target
                              .value as PublicDoorPurchaseLineDraft["availability"],
                          })
                        }
                      >
                        {DOOR_PURCHASE_PUBLIC_AVAILABILITY_OPTIONS.map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <div className="dp-public__sum" data-testid={`dp-public-sum-${line.k}`}>
                      {publicDoorPurchaseLineSum(line, draft.price, draft.availability)}
                    </div>
                  </div>
                );
              })}
              <div className="dp-public__totals">
                <span>Итого</span>
                <span data-testid="dp-public-total">{totalLabel}</span>
              </div>
            </div>

            <label className="dp-public__field dp-public__field--term">
              Срок поставки
              <input
                type="text"
                maxLength={200}
                placeholder="Например, 3–5 дней"
                value={term}
                data-testid="dp-public-term"
                onChange={(e) => setTerm(e.target.value)}
              />
            </label>

            <div className="dp-public__file">
              <input
                ref={fileInputRef}
                type="file"
                accept={ACCEPT_INVOICE}
                className="sr-only"
                data-testid="dp-public-invoice-input"
                onChange={(e) => setInvoiceFile(e.target.files?.[0] ?? null)}
              />
              <RtButton
                type="button"
                variant="ghost"
                data-testid="dp-public-invoice-pick"
                onClick={() => fileInputRef.current?.click()}
              >
                Приложить счёт
              </RtButton>
              <span className="dp-public__file-name" data-testid="dp-public-invoice-name">
                {invoiceFile?.name ?? "Файл не выбран"}
              </span>
            </div>

            {say ? (
              <p className="error" role="alert" data-testid="dp-public-say">
                {say}
              </p>
            ) : null}

            <div className="dp-public__actions">
              <RtButton
                type="submit"
                variant="primary"
                disabled={busy || !invoiceFile}
                data-testid="dp-public-submit"
              >
                {busy ? "Отправка…" : "Отправить ответ"}
              </RtButton>
            </div>
          </form>
        ) : (
          <section className="panel" data-testid="dp-public-readonly">
            <div className="dp-public__table">
              <div className="dp-public__headrow">
                <span>Позиция</span>
                <span>Кол-во</span>
                <span>{PUBLIC_DOOR_PURCHASE_UNIT_PRICE_LABEL}</span>
                <span>Наличие</span>
                <span className="dp-public__sum">Сумма</span>
              </div>
              {data.lines.map((line) => {
                const draft = drafts.find((d) => d.k === line.k);
                const av = draft?.availability ?? data.answer?.availability[line.k] ?? "yes";
                const priceRaw =
                  draft?.price ||
                  (data.answer?.prices[line.k] != null
                    ? String(data.answer.prices[line.k])
                    : "");
                return (
                  <div
                    key={line.k}
                    className={`dp-public__row${av === "no" ? " is-off" : ""}`}
                    data-testid={`dp-public-row-${line.k}`}
                  >
                    <div className="dp-public__name">
                      <strong>{line.name}</strong>
                    </div>
                    <div className="dp-public__qty">{publicDoorPurchaseQtyLabel(line)}</div>
                    <div className="dp-public__price">
                      {av === "no" || !priceRaw
                        ? "—"
                        : `${Number(priceRaw).toLocaleString("ru-RU")} ₽`}
                    </div>
                    <div className="dp-public__avail">
                      {DOOR_PURCHASE_PUBLIC_AVAILABILITY_OPTIONS.find(([v]) => v === av)?.[1] ??
                        "—"}
                    </div>
                    <div className="dp-public__sum">
                      {publicDoorPurchaseLineSum(line, priceRaw, av)}
                    </div>
                  </div>
                );
              })}
              <div className="dp-public__totals">
                <span>Итого</span>
                <span data-testid="dp-public-total">{totalLabel}</span>
              </div>
            </div>
            {data.answer ? (
              <p className="muted" style={{ marginTop: 12 }} data-testid="dp-public-term-readonly">
                Срок поставки: {publicDoorPurchaseAnswerTermLine(data.answer.term)}
              </p>
            ) : null}
            {say ? (
              <p className="error" role="alert" data-testid="dp-public-say">
                {say}
              </p>
            ) : null}
            {publicDoorPurchaseCanMarkShipped(data.status) ? (
              <div className="dp-public__actions" style={{ marginTop: 14 }}>
                <RtButton
                  type="button"
                  variant="primary"
                  disabled={busy}
                  data-testid="dp-public-shipped"
                  onClick={() => void onShipped()}
                >
                  {busy ? "Отправка…" : "Отгружено"}
                </RtButton>
              </div>
            ) : null}
          </section>
        )}
      </div>
    </RepairProjectPublicChrome>
  );
}