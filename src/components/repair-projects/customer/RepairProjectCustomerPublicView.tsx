"use client";

import { useCallback, useEffect, useState } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RtPill } from "@/components/repair-projects/RtPill";
import { RemcardApiError } from "@/lib/api-client";
import type { PublicRepairProjectResponse } from "@/lib/repair-projects/customer-types";
import {
  fetchPublicRepairProject,
  postPublicRepairProjectExtraAccept,
  postPublicRepairProjectExtraReject,
  postPublicRepairProjectStageAccept,
  postPublicRepairProjectStageReturn,
} from "@/lib/repair-projects/api";
import { formatRub } from "@/lib/repair-projects/format";
import { STAGE_STATUS_LABELS } from "@/lib/repair-projects/project-route-logic";
import "@/components/repair-projects/repair-projects.global.css";

type Props = {
  token: string;
};

export function RepairProjectCustomerPublicView({ token }: Props) {
  const [data, setData] = useState<PublicRepairProjectResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [remarks, setRemarks] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchPublicRepairProject(token);
      setData(res);
      setError(null);
    } catch (caught) {
      setData(null);
      if (caught instanceof RemcardApiError && caught.status === 404) {
        setError("Ссылка недействительна или устарела.");
      } else {
        setError("Не удалось загрузить проект. Проверьте соединение.");
      }
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const act = async (fn: () => Promise<PublicRepairProjectResponse>) => {
    setBusy(true);
    try {
      const res = await fn();
      setData(res);
      return true;
    } catch {
      return false;
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <main className="rt-guest stack" data-testid="rt-guest-loading">
        <p className="muted">Загрузка…</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="rt-guest stack" data-testid="rt-guest-error">
        <p className="notice">{error}</p>
      </main>
    );
  }

  if (!data) return null;

  if (data.linkState === "revoked") {
    return (
      <main className="rt-guest stack" data-testid="rt-guest-revoked">
        <section className="panel stack">
          <h1>Ход ремонта по ссылке</h1>
          <p className="muted">Ссылка отозвана исполнителем. Попросите прислать новую.</p>
        </section>
      </main>
    );
  }

  const project = data.project;
  if (!project) {
    return (
      <main className="rt-guest stack" data-testid="rt-guest-empty">
        <p className="muted">Данные проекта недоступны.</p>
      </main>
    );
  }

  const pendingStage = project.stages.find((s) => s.awaitingAcceptance || s.status === "review");

  return (
    <main className="rt-guest stack" data-testid="rt-guest-project">
      <header className="rt-guest-head">
        <span className="rt-guest-brand">remcard.</span>
        <span className="muted">Ход ремонта по ссылке</span>
      </header>
      <section className="panel rt-head stack">
        <h1>{project.name}</h1>
        {project.address ? <p className="muted">{project.address}</p> : null}
        <p className="small">
          {project.partnerName}
          {project.partnerLogoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={project.partnerLogoUrl} alt="" className="rt-guest-logo" />
          ) : null}
        </p>
      </section>

      <section className="panel stack" data-testid="rt-guest-stages">
        <h2>Этапы</h2>
        <ul className="rt-track">
          {project.stages.map((st) => {
            const status = STAGE_STATUS_LABELS[st.status];
            return (
              <li key={st.id} className={`is-${st.status === "todo" ? "todo" : st.status}`}>
                <span className="rt-track-dot" />
                <div className="rt-track-text">
                  <strong>{st.name}</strong>
                  <small>
                    <RtPill tone={status.tone}>{status.label}</RtPill>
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
          {pendingStage.submitComment ? (
            <p className="notice">
              <strong>Комментарий исполнителя:</strong> {pendingStage.submitComment}
            </p>
          ) : null}
          {(pendingStage.photos ?? []).length ? (
            <div className="rt-guest-photos">
              {(pendingStage.photos ?? []).map((p) => (
                <figure key={p.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.url} alt={p.title ?? "Фото"} />
                  {p.title ? <figcaption>{p.title}</figcaption> : null}
                </figure>
              ))}
            </div>
          ) : null}
          {(pendingStage.expenses ?? []).map((e) => (
            <div key={e.id} className="rt-row">
              {rowMain(e.title, e.date)}
              <strong className="rt-sum">{formatRub(e.sum)}</strong>
            </div>
          ))}
          <label className="field">
            Замечания при возврате
            <textarea
              rows={3}
              placeholder="Что нужно исправить"
              value={remarks[pendingStage.id] ?? ""}
              onChange={(e) =>
                setRemarks((prev) => ({ ...prev, [pendingStage.id]: e.target.value }))
              }
            />
          </label>
          <div className="row">
            <RtButton
              variant="primary"
              disabled={busy}
              data-testid="rt-guest-accept"
              onClick={() => void act(() => postPublicRepairProjectStageAccept(token, pendingStage.id))}
            >
              Принять этап
            </RtButton>
            <RtButton
              variant="ghost"
              disabled={busy}
              data-testid="rt-guest-return"
              onClick={() =>
                void act(() =>
                  postPublicRepairProjectStageReturn(token, pendingStage.id, {
                    remarks: (remarks[pendingStage.id] ?? "").trim() || "Нужны доработки",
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

      {project.pendingExtras.length ? (
        <section className="panel stack" data-testid="rt-guest-extras">
          <h2>Дополнительные работы</h2>
          {project.pendingExtras.map((x) => (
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
                  onClick={() => void act(() => postPublicRepairProjectExtraAccept(token, x.id))}
                >
                  Согласовать
                </RtButton>
                <RtButton
                  className="rt-btn-sm"
                  variant="ghost"
                  disabled={busy}
                  onClick={() => void act(() => postPublicRepairProjectExtraReject(token, x.id))}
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