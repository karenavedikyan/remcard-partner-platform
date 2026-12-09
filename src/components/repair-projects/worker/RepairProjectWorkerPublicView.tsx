"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RepairProjectPublicChrome } from "@/components/repair-projects/public/RepairProjectPublicChrome";
import { RemcardApiError } from "@/lib/api-client";
import {
  publicWorkerOpenTasks,
  publicWorkerProgressPercent,
  publicWorkerSubmitError,
} from "@/lib/repair-projects/worker-public-logic";
import {
  fetchPublicWorkerRepairProject,
  patchPublicWorkerRepairProjectTask,
  postPublicWorkerRepairProjectComment,
  postPublicWorkerRepairProjectPhoto,
  postPublicWorkerRepairProjectReady,
} from "@/lib/repair-projects/worker-public-api";
import type { PublicWorkerSheet } from "@/lib/repair-projects/worker-types";
import "@/components/repair-projects/repair-projects.global.css";

type Props = {
  token: string;
};

type ViewState =
  | { kind: "loading" }
  | { kind: "revoked" }
  | { kind: "error"; message: string }
  | { kind: "ready"; sheet: PublicWorkerSheet };

const FOOT =
  "Страница открыта по личной ссылке и скрыта от поиска. Вы видите только свои задачи в этом проекте. Суммы, фонд оплаты и данные заказчика вам не показываются. RemCard — сервис для учёта хода ремонта, не исполнитель и не сторона договора.";

export function RepairProjectWorkerPublicView({ token }: Props) {
  const [view, setView] = useState<ViewState>({ kind: "loading" });
  const [busy, setBusy] = useState(false);
  const [comment, setComment] = useState("");
  const [submitErr, setSubmitErr] = useState("");
  const photoInputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setView({ kind: "loading" });
    try {
      const res = await fetchPublicWorkerRepairProject(token);
      setComment(res.sheet.comment ?? "");
      setSubmitErr("");
      setView({ kind: "ready", sheet: res.sheet });
    } catch (caught) {
      if (
        caught instanceof RemcardApiError &&
        (caught.status === 410 || caught.body?.errorCode === "repair_worker_revoked")
      ) {
        setView({ kind: "revoked" });
        return;
      }
      const message =
        caught instanceof RemcardApiError && caught.status === 404
          ? "Ссылка недействительна или устарела."
          : "Не удалось загрузить задачи. Проверьте соединение.";
      setView({ kind: "error", message });
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const refreshSheet = async (fn: () => Promise<{ sheet: PublicWorkerSheet }>) => {
    setBusy(true);
    try {
      const res = await fn();
      setComment(res.sheet.comment ?? "");
      setView({ kind: "ready", sheet: res.sheet });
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
        <p className="muted" data-testid="mw-loading">
          Загрузка…
        </p>
      </RepairProjectPublicChrome>
    );
  }

  if (view.kind === "revoked") {
    return (
      <RepairProjectPublicChrome foot={FOOT}>
        <section className="kp-gone" data-testid="mw-revoked">
          <h1>Ссылка больше не работает</h1>
          <p className="muted">
            Ведущий отозвал эту ссылку. Если вы продолжаете работать на объекте, попросите у него
            новую.
          </p>
        </section>
      </RepairProjectPublicChrome>
    );
  }

  if (view.kind === "error") {
    return (
      <RepairProjectPublicChrome foot={FOOT}>
        <p className="notice" role="alert" data-testid="mw-error">
          {view.message}
        </p>
      </RepairProjectPublicChrome>
    );
  }

  const sheet = view.sheet;

  if (sheet.phase === "sent") {
    return (
      <RepairProjectPublicChrome foot={FOOT}>
        <div className="pj-head">
          <h1>Мои задачи</h1>
        </div>
        <section className="pj-card" data-testid="mw-sent">
          <div className="pj-note is-ok">
            <RtIconByName name="circle-check" />
            <span>
              <strong>Вы сообщили ведущему, что работы готовы.</strong> {sheet.leadName} проверит
              их и ответит. Если появятся замечания, они придут сюда же, на эту страницу.
            </span>
          </div>
          {sheet.sentComment ? (
            <div className="pj-row">
              <div>
                <b>Ваш комментарий</b>
                <small>{sheet.sentComment}</small>
              </div>
            </div>
          ) : null}
          <div className="pj-actions">
            <button
              type="button"
              className="pj-btn"
              disabled={busy}
              onClick={() => void load()}
            >
              Вернуться к задачам
            </button>
          </div>
        </section>
      </RepairProjectPublicChrome>
    );
  }

  const percent = sheet.progress.percent || publicWorkerProgressPercent(sheet.tasks);
  const openCount = publicWorkerOpenTasks(sheet.tasks).length;
  const workerTitle = sheet.worker.roleLabel
    ? `${sheet.worker.displayName}, ${sheet.worker.roleLabel}`
    : sheet.worker.displayName;

  return (
    <RepairProjectPublicChrome foot={FOOT}>
      <div className="pj-head">
        <h1>Мои задачи</h1>
        <p>{sheet.intro}</p>
      </div>

      <section className="pj-card" data-testid="pj-summary">
        <div className="pj-hero">
          <div>
            <h2>{workerTitle}</h2>
            <small>
              {sheet.projectTitle} · {sheet.projectSubtitle} · этап «{sheet.stageName}» ·{" "}
              {sheet.stageDueLabel}
            </small>
          </div>
          <div
            className="pj-ring"
            style={{ "--p": percent } as CSSProperties}
            role="img"
            aria-label={`Готово ${percent} %`}
          >
            <span>{percent}%</span>
          </div>
        </div>
        <div className="pj-kpis">
          <div>
            <small>Сделано</small>
            <strong>
              {sheet.tasks.length - openCount} из {sheet.tasks.length}
            </strong>
          </div>
          <div>
            <small>Осталось</small>
            <strong>{openCount}</strong>
          </div>
          <div>
            <small>Фото</small>
            <strong>{sheet.progress.photoCount}</strong>
          </div>
        </div>
      </section>

      <section className="pj-card" data-testid="mw-tasks">
        <h2>Задачи</h2>
        <div className="pj-list">
          {sheet.tasks.map((task) => (
            <label key={task.id} className="pj-row mw-task">
              <span className="mw-check">
                <input
                  type="checkbox"
                  checked={task.done}
                  disabled={busy}
                  aria-label={`Отметить: ${task.title}`}
                  onChange={(e) => {
                    const done = e.target.checked;
                    void refreshSheet(() =>
                      patchPublicWorkerRepairProjectTask(token, task.id, { done }),
                    );
                  }}
                />
              </span>
              <span className="mw-main">
                <b>{task.title}</b>
                <small>{task.dueLabel}</small>
              </span>
            </label>
          ))}
        </div>
      </section>

      <section className="pj-card" data-testid="mw-photos">
        <h2>Фото работ</h2>
        <p>Снимайте до закрытия стен: фото попадут в проект и в отчёт ведущего.</p>
        <div className="pj-photos">
          {sheet.photos.map((p) => (
            <figure key={p.id} className="pj-photo">
              {p.url ? (
                <img src={p.url} alt={p.caption} />
              ) : (
                <div>
                  <RtIconByName name="camera" width={26} height={26} />
                </div>
              )}
              <figcaption>
                {p.caption}
                <small>{p.dateLabel}</small>
              </figcaption>
            </figure>
          ))}
        </div>
        <div className="pj-actions">
          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              void refreshSheet(() => postPublicWorkerRepairProjectPhoto(token, file));
            }}
          />
          <button
            type="button"
            className="pj-btn sm"
            data-testid="mw-photo"
            disabled={busy}
            onClick={() => photoInputRef.current?.click()}
          >
            Добавить фото
          </button>
        </div>
      </section>

      <section className="pj-card" data-testid="mw-comment">
        <h2>Комментарий ведущему</h2>
        <label className="pj-field">
          Что важно знать
          <textarea
            id="mw-text"
            maxLength={300}
            placeholder="Например: нужен ещё один автомат на 16 А"
            value={comment}
            disabled={busy}
            onChange={(e) => setComment(e.target.value)}
            onBlur={() => {
              const text = comment.trim();
              if (text === (sheet.comment ?? "").trim()) return;
              void refreshSheet(() => postPublicWorkerRepairProjectComment(token, { text }));
            }}
          />
        </label>
        {submitErr ? (
          <p className="kp-err" role="alert">
            {submitErr}
          </p>
        ) : null}
      </section>

      <div className="pj-actions">
        <button
          type="button"
          className="pj-btn primary"
          data-testid="mw-submit"
          disabled={busy}
          onClick={() => {
            const err = publicWorkerSubmitError(sheet.tasks, comment);
            if (err) {
              setSubmitErr(err);
              return;
            }
            setSubmitErr("");
            void refreshSheet(() =>
              postPublicWorkerRepairProjectReady(token, { comment: comment.trim() || null }),
            ).then((ok) => {
              if (ok) window.scrollTo(0, 0);
            });
          }}
        >
          <RtIconByName name="circle-check" />
          Сообщить, что готово
        </button>
      </div>

      <p className="pj-note">
        <RtIconByName name="message-square" />
        <span>
          Ведущий получит уведомление и проверит работы. Принять этап или вернуть его может только
          он.
        </span>
      </p>
    </RepairProjectPublicChrome>
  );
}
