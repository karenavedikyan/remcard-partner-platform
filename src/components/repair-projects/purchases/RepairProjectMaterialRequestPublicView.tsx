"use client";

import { FormEvent, Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { MaterialRequestSheetHeader } from "@/components/repair-projects/purchases/MaterialRequestSheetHeader";
import { RepairProjectPublicChrome } from "@/components/repair-projects/public/RepairProjectPublicChrome";
import { RemcardApiError } from "@/lib/api-client";
import {
  isRepairProjectUnavailableError,
  repairProjectUnavailablePublicMessage,
} from "@/lib/repair-projects/lifecycle-logic";
import {
  buildPublicMaterialReplyBody,
  MATERIAL_PUBLIC_DECLINE_REASONS,
  REPLY_READY_DAY_OPTIONS,
  REPLY_STOCK_OPTIONS,
  materialPublicPriceLabel,
  type PublicReplyLineDraft,
} from "@/lib/repair-projects/material-reply-logic";
import { fetchPublicMaterialRequest, postPublicMaterialRequestReply } from "@/lib/repair-projects/api";
import { formatIsoDateRu, formatRub } from "@/lib/repair-projects/format";
import type { MaterialRequestPublicSheet } from "@/lib/repair-projects/purchase-types";
import "@/components/repair-projects/repair-projects.global.css";

type Props = { token: string };

const FOOT =
  "Страница открыта по личной ссылке и скрыта от поиска. Заявка — запрос цен и наличия, не заказ: специалист сравнит ответы и оформит заказ с вами напрямую.";

type ViewState =
  | { kind: "loading" }
  | { kind: "revoked" }
  | { kind: "error"; message: string }
  | { kind: "ready"; sheet: MaterialRequestPublicSheet }
  | { kind: "sent" };

export function RepairProjectMaterialRequestPublicView({ token }: Props) {
  const [view, setView] = useState<ViewState>({ kind: "loading" });
  const [sellerName, setSellerName] = useState("");
  const [lines, setLines] = useState<PublicReplyLineDraft[]>([]);
  const [delivery, setDelivery] = useState("");
  const [days, setDays] = useState("2");
  const [note, setNote] = useState("");
  const [declineMode, setDeclineMode] = useState(false);
  const [declineReason, setDeclineReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [say, setSay] = useState<string | null>(null);

  const load = useCallback(async () => {
    setView({ kind: "loading" });
    try {
      const res = await fetchPublicMaterialRequest(token);
      setView({ kind: "ready", sheet: res.sheet });
      setLines(
        res.sheet.positions.map((p) => ({
          key: p.key?.trim() ?? "",
          price: "",
          stock: "yes" as const,
          sub: "",
        })),
      );
    } catch (caught) {
      if (
        caught instanceof RemcardApiError &&
        (caught.status === 410 || caught.body?.errorCode === "repair_material_request_revoked")
      ) {
        setView({ kind: "revoked" });
        return;
      }
      if (isRepairProjectUnavailableError(caught)) {
        setView({ kind: "error", message: repairProjectUnavailablePublicMessage() });
        return;
      }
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

  const keysOk = useMemo(() => {
    if (view.kind !== "ready") return false;
    return view.sheet.positions.every((p, i) => Boolean(p.key?.trim() && lines[i]?.key === p.key));
  }, [view, lines]);

  const lineSum = (index: number, draft: PublicReplyLineDraft) => {
    if (draft.stock === "no") return "—";
    const price = Number(draft.price.replace(/\s/g, "").replace(",", ".")) || 0;
  const qty = view.kind === "ready" ? view.sheet.positions[index]?.qty : null;
    const mult = qty ? Number(qty.replace(/[^\d.,]/g, "").replace(",", ".")) || 1 : 1;
    return price > 0 ? formatRub(Math.round(price * mult)) : "—";
  };

  const goodsTotal = useMemo(() => {
    if (view.kind !== "ready") return 0;
    return lines.reduce((sum, draft, i) => {
      if (draft.stock === "no") return sum;
      const price = Number(draft.price.replace(/\s/g, "").replace(",", ".")) || 0;
      const qty = view.sheet.positions[i]?.qty;
      const mult = qty ? Number(qty.replace(/[^\d.,]/g, "").replace(",", ".")) || 1 : 1;
      return sum + Math.round(price * mult);
    }, 0);
  }, [view, lines]);

  const deliveryNum =
    view.kind === "ready" && view.sheet.fulfillment === "delivery"
      ? Math.max(0, Math.round(Number(delivery.replace(/\s/g, "")) || 0))
      : 0;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (view.kind !== "ready") return;
    if (!keysOk) {
      setSay("Не удалось сопоставить позиции заявки. Обновите страницу или запросите новую ссылку.");
      return;
    }
    setBusy(true);
    setSay(null);
    try {
      const body = buildPublicMaterialReplyBody({
        sellerName,
        via: "link",
        decline: declineMode,
        declineReason,
        lines,
        delivery,
        days,
        note,
        fulfillment: view.sheet.fulfillment,
      });
      await postPublicMaterialRequestReply(token, body);
      setView({ kind: "sent" });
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

  if (view.kind === "loading") {
    return (
      <RepairProjectPublicChrome foot={FOOT}>
        <p className="muted" data-testid="rt-mr-public-loading">
          Загрузка…
        </p>
      </RepairProjectPublicChrome>
    );
  }

  if (view.kind === "revoked") {
    return (
      <RepairProjectPublicChrome foot={FOOT}>
        <div className="stack" data-testid="rt-mr-public-revoked">
          <h1>Ссылка отозвана</h1>
          <p className="muted">
            Специалист отозвал эту ссылку. Запросите новую, если заявка ещё актуальна.
          </p>
        </div>
      </RepairProjectPublicChrome>
    );
  }

  if (view.kind === "error") {
    return (
      <RepairProjectPublicChrome foot={FOOT}>
        <p className="notice" role="alert" data-testid="rt-mr-public-error">
          {view.message}
        </p>
      </RepairProjectPublicChrome>
    );
  }

  if (view.kind === "sent") {
    return (
      <RepairProjectPublicChrome foot={FOOT}>
        <div className="stack" data-testid="rt-mr-public-sent">
          <h1>Ответ отправлен</h1>
          <p>
            Ответ отправлен. Специалист увидит его в заявке и в боте RemCard PROF (демо).
          </p>
        </div>
      </RepairProjectPublicChrome>
    );
  }

  const { sheet } = view;
  const groups = groupPositions(sheet.positions);

  return (
    <RepairProjectPublicChrome foot={FOOT}>
      <div className="stack rt-mr-public" data-testid="rt-mr-public">
      <header className="panel stack rt-mr-public-head">
        <h1>Заявка на материалы № {sheet.number}</h1>
        <small>
          {sheet.projectName} · {sheet.stageName} ·{" "}
          {formatIsoDateRu(sheet.date) ?? sheet.date}
        </small>
        <p className="muted">{sheet.disclaimer}</p>
      </header>

      <div className="rt-mr-public-grid">
        <section className="panel stack rt-mr-sheet" data-testid="rt-mr-sheet">
          <MaterialRequestSheetHeader
            sender={sheet.sender}
            number={sheet.number}
            documentDate={sheet.date}
            projectName={sheet.projectName}
            stageName={sheet.stageName}
            fulfillment={sheet.fulfillment}
            needDate={sheet.needDate}
          />
          <h2>Что просил специалист</h2>
          <table className="rt-req-table">
            <tbody>
              {groups.map((g) => (
                <Fragment key={g.title}>
                  <tr className="rt-req-group">
                    <td colSpan={2}>
                      <b>{g.title}</b>
                    </td>
                  </tr>
                  {g.items.map((p) => (
                    <tr key={p.key ?? p.title}>
                      <td>{p.title}</td>
                      <td>{p.qty ?? "—"}</td>
                    </tr>
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table>
          <dl className="pc-dl rt-mr-dl">
            <div>
              <dt>Специалист</dt>
              <dd>
                {sheet.specialistName}
                {sheet.specialistPhone ? ` · ${sheet.specialistPhone}` : ""}
              </dd>
            </div>
            <div>
              <dt>Нужно к</dt>
              <dd>{formatIsoDateRu(sheet.needDate) ?? sheet.needDate ?? "—"}</dd>
            </div>
            <div>
              <dt>Получение</dt>
              <dd>{sheet.fulfillment === "delivery" ? "Доставка на объект" : "Самовывоз"}</dd>
            </div>
            {sheet.fulfillment === "delivery" && sheet.deliveryAddress ? (
              <div>
                <dt>Адрес</dt>
                <dd>{sheet.deliveryAddress}</dd>
              </div>
            ) : null}
            {sheet.comment ? (
              <div>
                <dt>Комментарий</dt>
                <dd>{sheet.comment}</dd>
              </div>
            ) : null}
          </dl>
        </section>

        <form className="panel stack rt-mr-form" data-testid="rt-mr-form" onSubmit={(e) => void onSubmit(e)}>
          <h2>Ваш ответ</h2>
          <p className="small">Укажите цену за единицу и наличие. Сумму по количеству из заявки посчитаем сами.</p>

          <label className="field">
            Название продавца
            <input
              required
              minLength={2}
              maxLength={200}
              value={sellerName}
              data-testid="rt-mr-seller"
              onChange={(e) => setSellerName(e.target.value)}
              placeholder="Например: Стройбаза Южная"
            />
          </label>

          {!declineMode
            ? groups.map((g) => (
                <div className="rt-mr-group" key={g.title}>
                  <h3>
                    {g.title}
                    <small>{g.items.length} поз.</small>
                  </h3>
                  {g.items.map((p) => {
                    const index = sheet.positions.indexOf(p);
                    const draft = lines[index];
                    if (!draft) return null;
                    const off = draft.stock === "no";
                    return (
                      <div
                        key={p.key || p.title}
                        className={`rt-mr-row${off ? " is-off" : ""}`}
                        data-testid={`rt-mr-row-${index}`}
                      >
                        <div className="rt-mr-name">
                          <strong>{p.title}</strong>
                          <small>{p.qty ?? "количество не указано"}</small>
                        </div>
                        <div className="rt-mr-fields">
                          <label className="field rt-mr-price">
                            {materialPublicPriceLabel(p.qty)}
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={9}
                              disabled={off}
                              value={draft.price}
                              data-testid={`rt-mr-price-${index}`}
                              onChange={(e) =>
                                setLines((prev) =>
                                  prev.map((row, ri) =>
                                    ri === index ? { ...row, price: e.target.value } : row,
                                  ),
                                )
                              }
                            />
                          </label>
                          <label className="field rt-mr-stock">
                            Наличие
                            <select
                              value={draft.stock}
                              data-testid={`rt-mr-stock-${index}`}
                              onChange={(e) =>
                                setLines((prev) =>
                                  prev.map((row, ri) =>
                                    ri === index
                                      ? {
                                          ...row,
                                          stock: e.target.value as PublicReplyLineDraft["stock"],
                                        }
                                      : row,
                                  ),
                                )
                              }
                            >
                              {REPLY_STOCK_OPTIONS.map(([value, label]) => (
                                <option key={value} value={value}>
                                  {label}
                                </option>
                              ))}
                            </select>
                          </label>
                          <div className="field rt-mr-sum">
                            Сумма
                            <p className="rt-mr-sum-val">
                              <strong data-testid={`rt-mr-sum-${index}`}>{lineSum(index, draft)}</strong>
                            </p>
                          </div>
                        </div>
                        {draft.stock === "sub" ? (
                          <label className="rt-mr-sub field">
                            <span>Чем заменяете</span>
                            <input
                              type="text"
                              maxLength={80}
                              value={draft.sub}
                              data-testid={`rt-mr-sub-${index}`}
                              onChange={(e) =>
                                setLines((prev) =>
                                  prev.map((row, ri) =>
                                    ri === index ? { ...row, sub: e.target.value } : row,
                                  ),
                                )
                              }
                            />
                          </label>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              ))
            : (
              <div className="stack">
                <p className="small">Специалист увидит, что вы не участвуете, и причину.</p>
                <div className="row">
                  {MATERIAL_PUBLIC_DECLINE_REASONS.map((reason) => (
                    <button
                      key={reason}
                      type="button"
                      className={`rt-chip${declineReason === reason ? " is-on" : ""}`}
                      onClick={() => setDeclineReason(reason)}
                    >
                      {reason}
                    </button>
                  ))}
                </div>
                <label className="field">
                  Причина отказа
                  <textarea
                    rows={2}
                    maxLength={200}
                    value={declineReason}
                    onChange={(e) => setDeclineReason(e.target.value)}
                  />
                </label>
              </div>
            )}

          {!declineMode ? (
            <div className="rt-mr-terms">
              {sheet.fulfillment === "delivery" ? (
                <label className="field">
                  Доставка на объект, ₽
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={7}
                    value={delivery}
                    data-testid="rt-mr-delivery"
                    onChange={(e) => setDelivery(e.target.value)}
                    placeholder="0 — бесплатно"
                  />
                </label>
              ) : null}
              <label className="field">
                {sheet.fulfillment === "delivery" ? "Привезёте" : "Можно забрать"}
                <select
                  value={days}
                  data-testid="rt-mr-days"
                  onChange={(e) => setDays(e.target.value)}
                >
                  {REPLY_READY_DAY_OPTIONS.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          ) : null}

          {!declineMode ? (
            <label className="field">
              Комментарий специалисту
              <textarea
                rows={2}
                maxLength={300}
                value={note}
                data-testid="rt-mr-note"
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
          ) : null}

          {!declineMode ? (
            <div className="rt-mr-total">
              <span>Итого{sheet.fulfillment === "delivery" ? " с доставкой" : ""}</span>
              <strong data-testid="rt-mr-total">
                {goodsTotal ? formatRub(goodsTotal + deliveryNum) : "—"}
              </strong>
            </div>
          ) : null}

          {say ? (
            <p className="field-error" role="alert">
              {say}
            </p>
          ) : null}

          <div className="rt-mr-actions">
            <RtButton
              type="submit"
              variant="primary"
              disabled={busy || !sellerName.trim()}
              data-testid="rt-mr-send"
            >
              <RtIconByName name="send" />
              {declineMode ? "Отправить отказ" : "Отправить ответ"}
            </RtButton>
            <RtButton
              type="button"
              disabled={busy}
              data-testid="rt-mr-decline"
              onClick={() => setDeclineMode((v) => !v)}
            >
              {declineMode ? "Отмена" : "Отказаться"}
            </RtButton>
          </div>
          <small>
            Заявка — запрос цен и наличия, а не заказ. Специалист сравнит ответы продавцов и
            подтвердит заказ у вас напрямую.
          </small>
        </form>
      </div>
      </div>
    </RepairProjectPublicChrome>
  );
}

function groupPositions(positions: MaterialRequestPublicSheet["positions"]) {
  const out: Array<{ title: string; items: typeof positions }> = [];
  for (const p of positions) {
    const g = out.find((x) => x.title === p.group);
    if (g) g.items.push(p);
    else out.push({ title: p.group, items: [p] });
  }
  return out;
}