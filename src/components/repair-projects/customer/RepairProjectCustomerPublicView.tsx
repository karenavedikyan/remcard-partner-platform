"use client";

import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RemcardApiError } from "@/lib/api-client";
import {
  isRepairProjectUnavailableError,
  repairProjectUnavailablePublicMessage,
} from "@/lib/repair-projects/lifecycle-logic";
import type { PublicRepairProjectResponse } from "@/lib/repair-projects/customer-types";
import {
  publicCustomerExtras,
  publicStageAwaitingCustomer,
  publicStageStepSuffix,
  publicCustomerExtraMeta,
  publicCustomerHeroSubtitle,
  publicCustomerIntro,
  publicCustomerKpiFinish,
  publicCustomerKpiTasks,
  publicCustomerStageReviewIntro,
  publicStagesDoneCount,
} from "@/lib/repair-projects/customer-public-logic";
import {
  fetchPublicRepairProject,
  postPublicRepairProjectExtraAnswer,
  postPublicRepairProjectStageAccept,
  postPublicRepairProjectStageReturn,
} from "@/lib/repair-projects/api";
import { formatIsoDateRu, formatRub } from "@/lib/repair-projects/format";
import { RepairProjectPublicChrome } from "@/components/repair-projects/public/RepairProjectPublicChrome";
import "@/components/repair-projects/repair-projects.global.css";

const FOOT =
  "Страница открыта по личной ссылке и скрыта от поиска. RemCard — сервис для учёта хода ремонта, не исполнитель и не сторона договора: договор, оплата и приёмка работ — напрямую между вами и исполнителем. Платёжных данных мы не запрашиваем.";

type Props = {
  token: string;
  cityLabelById?: Readonly<Record<string, string>>;
};

type ViewState =
  | { kind: "loading" }
  | { kind: "revoked" }
  | { kind: "error"; message: string }
  | { kind: "ready"; data: PublicRepairProjectResponse };

export function RepairProjectCustomerPublicView({ token, cityLabelById }: Props) {
  const [view, setView] = useState<ViewState>({ kind: "loading" });
  const [busy, setBusy] = useState(false);
  const [askingReturn, setAskingReturn] = useState(false);
  const [returnComment, setReturnComment] = useState("");
  const [returnErr, setReturnErr] = useState("");

  const load = useCallback(async () => {
    setView({ kind: "loading" });
    try {
      const res = await fetchPublicRepairProject(token);
      setView({ kind: "ready", data: res });
    } catch (caught) {
      if (
        caught instanceof RemcardApiError &&
        (caught.status === 410 || caught.body?.errorCode === "repair_progress_revoked")
      ) {
        setView({ kind: "revoked" });
        return;
      }
      if (isRepairProjectUnavailableError(caught)) {
        setView({ kind: "error", message: repairProjectUnavailablePublicMessage() });
        return;
      }
      const message =
        caught instanceof RemcardApiError && caught.status === 404
          ? "Ссылка недействительна или устарела."
          : "Не удалось загрузить проект. Проверьте соединение.";
      setView({ kind: "error", message });
    }
  }, [token]);

  useEffect(() => {
    void load();
    window.scrollTo(0, 0);
  }, [load]);

  const afterAction = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await fn();
      setAskingReturn(false);
      setReturnErr("");
      await load();
      return true;
    } catch {
      return false;
    } finally {
      setBusy(false);
    }
  };

  if (view.kind === "loading") {
    return (
      <RepairProjectPublicChrome foot={FOOT}>
        <p className="muted" data-testid="rt-guest-loading">
          Загрузка…
        </p>
      </RepairProjectPublicChrome>
    );
  }

  if (view.kind === "revoked") {
    return (
      <RepairProjectPublicChrome foot={FOOT}>
        <section className="kp-gone" data-testid="rt-guest-revoked">
          <h1>Ссылка больше не работает</h1>
          <p className="muted">
            Исполнитель отозвал эту ссылку. Если вы ждали отчёт о ремонте, попросите прислать
            новую ссылку.
          </p>
        </section>
      </RepairProjectPublicChrome>
    );
  }

  if (view.kind === "error") {
    return (
      <RepairProjectPublicChrome foot={FOOT}>
        <p className="notice" role="alert" data-testid="rt-guest-error">
          {view.message}
        </p>
      </RepairProjectPublicChrome>
    );
  }

  const sheet = view.data.sheet;
  const pendingStage = publicStageAwaitingCustomer(sheet);
  const extras = publicCustomerExtras(sheet);
  const doneStages = publicStagesDoneCount(sheet);
  const pct = Math.max(0, Math.min(100, Math.round(sheet.project.progress)));

  return (
    <RepairProjectPublicChrome foot={FOOT}>
      <div data-testid="rt-guest-project">
        <div className="pj-head">
          <h1>Ход ремонта</h1>
          <p>{publicCustomerIntro(sheet)}</p>
        </div>

        <section className="pj-card" data-testid="pj-summary">
          <div className="pj-hero">
            <div>
              <h2>{sheet.project.name}</h2>
              <small data-testid="pj-hero-subtitle">
                {publicCustomerHeroSubtitle(sheet, cityLabelById)}
              </small>
            </div>
            <div
              className="pj-ring"
              style={{ "--p": pct } as CSSProperties}
              role="img"
              aria-label={`Готово ${pct} %`}
            >
              <span>{pct}%</span>
            </div>
          </div>
          <div className="pj-kpis">
            <div>
              <small>Этапы</small>
              <strong>
                {doneStages} из {sheet.stages.length}
              </strong>
            </div>
            <div>
              <small>Задачи</small>
              <strong>{publicCustomerKpiTasks(sheet)}</strong>
            </div>
            <div>
              <small>Срок</small>
              <strong>{publicCustomerKpiFinish(sheet)}</strong>
            </div>
          </div>
        </section>

        {pendingStage ? (
          <section className="pj-card" data-testid="pj-stage">
            <span className="pj-badge">
              <RtIconByName name="message-square" />
              Ждёт вашего ответа
            </span>
            <h2>Этап «{pendingStage.name}»</h2>
            <p>{publicCustomerStageReviewIntro(sheet, pendingStage)}</p>
            {pendingStage.photos.length ? (
              <div className="pj-photos">
                {pendingStage.photos.map((p, index) => (
                  <figure key={p.id} className="pj-photo">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.url} alt={p.title ?? ""} />
                    <figcaption>
                      {p.title ?? `Фото ${index + 1}`}
                      <small>{formatIsoDateRu(p.createdAt.slice(0, 10)) ?? ""}</small>
                    </figcaption>
                  </figure>
                ))}
              </div>
            ) : null}
            {pendingStage.expenses.length ? (
              <div className="pj-list">
                {pendingStage.expenses.map((e) => (
                  <div key={e.id} className="pj-row">
                    <div>
                      <b>{e.title}</b>
                      <small>
                        {e.kind} · {formatIsoDateRu(e.date ?? e.createdAt.slice(0, 10)) ?? ""}
                      </small>
                    </div>
                    <span className="pj-sum">{formatRub(e.sum)}</span>
                  </div>
                ))}
              </div>
            ) : null}
            <p>
              Показаны только фото и расходы, которые исполнитель отметил для вас. Договор и оплата
              — напрямую с исполнителем.
            </p>
            {askingReturn ? (
              <>
                <label className="pj-field">
                  Что нужно исправить
                  <textarea
                    maxLength={300}
                    rows={4}
                    placeholder="Например: розетка в спальне не там, где договаривались"
                    value={returnComment}
                    onChange={(e) => setReturnComment(e.target.value)}
                  />
                </label>
                {returnErr ? (
                  <p className="kp-err" role="alert">
                    {returnErr}
                  </p>
                ) : null}
                <div className="pj-actions">
                  <button
                    type="button"
                    className="pj-btn primary"
                    disabled={busy}
                    data-testid="pj-send-return"
                    onClick={() => {
                      const text = returnComment.trim();
                      if (!text) {
                        setReturnErr("Напишите, что исправить: до 300 знаков.");
                        return;
                      }
                      setReturnErr("");
                      void afterAction(() =>
                        postPublicRepairProjectStageReturn(token, pendingStage.id, { comment: text }),
                      );
                    }}
                  >
                    Отправить замечания
                  </button>
                  <button
                    type="button"
                    className="pj-btn"
                    disabled={busy}
                    onClick={() => {
                      setAskingReturn(false);
                      setReturnErr("");
                    }}
                  >
                    Отмена
                  </button>
                </div>
              </>
            ) : (
              <div className="pj-actions">
                <button
                  type="button"
                  className="pj-btn primary"
                  disabled={busy}
                  data-testid="pj-accept"
                  onClick={() =>
                    void afterAction(() =>
                      postPublicRepairProjectStageAccept(token, pendingStage.id),
                    )
                  }
                >
                  <RtIconByName name="circle-check" />
                  Принять этап
                </button>
                <button
                  type="button"
                  className="pj-btn"
                  disabled={busy}
                  data-testid="pj-return"
                  onClick={() => setAskingReturn(true)}
                >
                  Вернуть с замечаниями
                </button>
              </div>
            )}
          </section>
        ) : (
          <p className="muted" data-testid="rt-guest-wait">
            Сейчас нет этапов, ожидающих вашего ответа.
          </p>
        )}

        {extras.length ? (
          <section className="pj-card" data-testid="pj-extra">
            <h2>Дополнительная работа</h2>
            <p>
              Работы, которых не было в согласованном предложении. Они войдут в стоимость только
              после вашего согласия.
            </p>
            {extras.map((x) => (
              <div key={x.id}>
                <div className="pj-row">
                  <div>
                    <b>{x.title}</b>
                    <small>{publicCustomerExtraMeta(sheet, x)}</small>
                  </div>
                  <span className="pj-sum">{formatRub(x.sum)}</span>
                </div>
                {x.status === "accepted" ? (
                  <span className="pj-badge is-ok">Согласовано</span>
                ) : x.status === "declined" ? (
                  <span className="pj-badge">Отклонено</span>
                ) : (
                  <span className="pj-badge">Ждёт вашего ответа</span>
                )}
                {x.status === "sent" ? (
                  <div className="pj-actions">
                    <button
                      type="button"
                      className="pj-btn primary sm"
                      disabled={busy}
                      data-testid="pj-extra-ok"
                      onClick={() =>
                        void afterAction(() =>
                          postPublicRepairProjectExtraAnswer(token, x.id, { decision: "accept" }),
                        )
                      }
                    >
                      Согласовать
                    </button>
                    <button
                      type="button"
                      className="pj-btn sm"
                      disabled={busy}
                      data-testid="pj-extra-no"
                      onClick={() =>
                        void afterAction(() =>
                          postPublicRepairProjectExtraAnswer(token, x.id, { decision: "decline" }),
                        )
                      }
                    >
                      Отклонить
                    </button>
                  </div>
                ) : null}
              </div>
            ))}
            <div className="pj-total">
              <div>
                <span>По согласованному предложению</span>
                <span>{formatRub(sheet.totals.planBase)}</span>
              </div>
              <div>
                <span>Дополнительные работы</span>
                <span>
                  {sheet.totals.extrasAccepted > 0
                    ? `+ ${formatRub(sheet.totals.extrasAccepted)}`
                    : "—"}
                </span>
              </div>
              <div className="is-sum">
                <span>Итого</span>
                <span>{formatRub(sheet.totals.grandTotal)}</span>
              </div>
            </div>
          </section>
        ) : null}

        <section className="pj-card" data-testid="pj-steps">
          <h2>Все этапы</h2>
          <div className="pj-steps">
            {sheet.stages.map((st, index) => {
              const done = st.status === "done";
              const now = pendingStage?.id === st.id;
              const suffix = publicStageStepSuffix(st, pendingStage);
              return (
                <div
                  key={st.id}
                  className={`pj-step${done ? " is-done" : ""}${now ? " is-now" : ""}`}
                >
                  <span className="pj-dot">{done ? "✓" : index + 1}</span>
                  <span>{st.name}</span>
                  <span>{suffix}</span>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </RepairProjectPublicChrome>
  );
}