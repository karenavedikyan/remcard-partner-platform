"use client";

import { useCallback, useEffect, useState } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RtPill } from "@/components/repair-projects/RtPill";
import { RemcardApiError } from "@/lib/api-client";
import type { PublicRepairProjectResponse } from "@/lib/repair-projects/customer-types";
import {
  publicPendingExtras,
  publicStageAwaitingCustomer,
} from "@/lib/repair-projects/customer-public-logic";
import {
  fetchPublicRepairProject,
  postPublicRepairProjectExtraAnswer,
  postPublicRepairProjectStageAccept,
  postPublicRepairProjectStageReturn,
} from "@/lib/repair-projects/api";
import { formatRub } from "@/lib/repair-projects/format";
import { STAGE_STATUS_LABELS } from "@/lib/repair-projects/project-route-logic";
import "@/components/repair-projects/repair-projects.global.css";

type Props = {
  token: string;
};

type ViewState =
  | { kind: "loading" }
  | { kind: "revoked" }
  | { kind: "error"; message: string }
  | { kind: "ready"; data: PublicRepairProjectResponse };

export function RepairProjectCustomerPublicView({ token }: Props) {
  const [view, setView] = useState<ViewState>({ kind: "loading" });
  const [busy, setBusy] = useState(false);
  const [comments, setComments] = useState<Record<string, string>>({});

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
      const message =
        caught instanceof RemcardApiError && caught.status === 404
          ? "Ссылка недействительна или устарела."
          : "Не удалось загрузить проект. Проверьте соединение.";
      setView({ kind: "error", message });
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const afterAction = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await fn();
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
      <main className="rt-guest stack" data-testid="rt-guest-loading">
        <p className="muted">Загрузка…</p>
      </main>
    );
  }

  if (view.kind === "revoked") {
    return (
      <main className="rt-guest stack" data-testid="rt-guest-revoked">
        <section className="panel stack">
          <h1>Ход ремонта по ссылке</h1>
          <p className="muted">Ссылка отозвана исполнителем. Попросите прислать новую.</p>
        </section>
      </main>
    );
  }

  if (view.kind === "error") {
    return (
      <main className="rt-guest stack" data-testid="rt-guest-error">
        <p className="notice">{view.message}</p>
      </main>
    );
  }

  const sheet = view.data.sheet;
  const pendingStage = publicStageAwaitingCustomer(sheet);
  const pendingExtras = publicPendingExtras(sheet);

  return (
    <main className="rt-guest stack" data-testid="rt-guest-project">
      <header className="rt-guest-head">
        <span className="rt-guest-brand">remcard.</span>
        <span className="muted">Ход ремонта по ссылке</span>
      </header>
      <section className="panel rt-head stack">
        <h1>{sheet.project.name}</h1>
        <p className="muted">
          {sheet.project.city} · {sheet.project.progress}% выполнено
        </p>
        <p className="small">
          Итого по смете и согласованным доп. работам:{" "}
          <strong>{formatRub(sheet.totals.grandTotal)}</strong>
        </p>
      </section>

      <section className="panel stack" data-testid="rt-guest-stages">
        <h2>Этапы</h2>
        <ul className="rt-track">
          {sheet.stages.map((st) => {
            const status =
              STAGE_STATUS_LABELS[st.status as keyof typeof STAGE_STATUS_LABELS] ??
              STAGE_STATUS_LABELS.todo;
            return (
              <li key={st.id} className={`is-${st.status === "todo" ? "todo" : st.status}`}>
                <span className="rt-track-dot" />
                <div className="rt-track-text">
                  <strong>{st.name}</strong>
                  <small>
                    <RtPill tone={status.tone}>{status.label}</RtPill>
                    {st.plan.total ? ` · ${formatRub(st.plan.total)}` : ""}
                  </small>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {pendingStage ? (
        <section className="panel stack" data-testid="rt-guest-accept">
          <h2>Приёмка этапа «{pendingStage.name}»</h2>
          {pendingStage.photos.length ? (
            <div className="rt-guest-photos">
              {pendingStage.photos.map((p) => (
                <figure key={p.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.url} alt={p.title ?? "Фото"} />
                  {p.title ? <figcaption>{p.title}</figcaption> : null}
                </figure>
              ))}
            </div>
          ) : null}
          {pendingStage.expenses.map((e) => (
            <div key={e.id} className="rt-row">
              {rowMain(e.title, e.date ?? "")}
              <strong className="rt-sum">{formatRub(e.sum)}</strong>
            </div>
          ))}
          <label className="field">
            Замечания при возврате
            <textarea
              rows={3}
              placeholder="Что нужно исправить"
              value={comments[pendingStage.id] ?? ""}
              onChange={(e) =>
                setComments((prev) => ({ ...prev, [pendingStage.id]: e.target.value }))
              }
            />
          </label>
          <div className="row">
            <RtButton
              variant="primary"
              disabled={busy}
              data-testid="rt-guest-accept"
              onClick={() =>
                void afterAction(() =>
                  postPublicRepairProjectStageAccept(token, pendingStage.id),
                )
              }
            >
              Принять этап
            </RtButton>
            <RtButton
              variant="ghost"
              disabled={busy}
              data-testid="rt-guest-return"
              onClick={() =>
                void afterAction(() =>
                  postPublicRepairProjectStageReturn(token, pendingStage.id, {
                    comment:
                      (comments[pendingStage.id] ?? "").trim() || "Нужны доработки",
                  }),
                )
              }
            >
              Вернуть с замечаниями
            </RtButton>
          </div>
        </section>
      ) : (
        <p className="muted" data-testid="rt-guest-wait">
          Сейчас нет этапов, ожидающих вашего ответа.
        </p>
      )}

      {pendingExtras.length ? (
        <section className="panel stack" data-testid="rt-guest-extras">
          <h2>Дополнительные работы</h2>
          {pendingExtras.map((x) => (
            <div key={x.id} className="rt-row">
              <div className="rt-row-main">
                <strong>{x.title}</strong>
                <small>
                  {x.stageName} · дополнительно к смете
                </small>
              </div>
              <strong className="rt-sum">{formatRub(x.sum)}</strong>
              <div className="row">
                <RtButton
                  className="rt-btn-sm"
                  disabled={busy}
                  onClick={() =>
                    void afterAction(() =>
                      postPublicRepairProjectExtraAnswer(token, x.id, { decision: "accept" }),
                    )
                  }
                >
                  Согласовать
                </RtButton>
                <RtButton
                  className="rt-btn-sm"
                  variant="ghost"
                  disabled={busy}
                  onClick={() =>
                    void afterAction(() =>
                      postPublicRepairProjectExtraAnswer(token, x.id, { decision: "decline" }),
                    )
                  }
                >
                  Отклонить
                </RtButton>
              </div>
            </div>
          ))}
        </section>
      ) : null}

      <footer className="muted small">
        <RtIconByName name="lock" /> Видны только данные, которые исполнитель открыл для заказчика.
      </footer>
    </main>
  );
}

function rowMain(title: string, sub: string) {
  return (
    <div className="rt-row-main">
      <strong>{title}</strong>
      <small>{sub}</small>
    </div>
  );
}