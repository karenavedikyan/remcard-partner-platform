"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RepairProjectPublicChrome } from "@/components/repair-projects/public/RepairProjectPublicChrome";
import { RemcardApiError } from "@/lib/api-client";
import {
  isRepairProjectUnavailableError,
  repairProjectUnavailablePublicMessage,
} from "@/lib/repair-projects/lifecycle-logic";
import { formatPhoneForDisplay } from "@/lib/contact-phone-display";
import { formatIsoDateRu, formatRub } from "@/lib/repair-projects/format";
import {
  publicWorkerSubmitError,
  workerHeroTitle,
  workerIntroText,
  workerOpenedSectionVisible,
  workerProgressPercent,
  workerProjectStageLine,
  workerTaskDueLabel,
} from "@/lib/repair-projects/worker-public-logic";
import type { PublicWorkerSheet, PublicWorkerSheetOpened } from "@/lib/repair-projects/worker-types";
import {
  WorkerCabClaimCard,
  WorkerMovedClaimCard,
} from "@/components/repair-projects/worker/WorkerPublicNoticeCard";
import {
  fetchPublicWorkerRepairProject,
  patchPublicWorkerRepairProjectTask,
  postProRepairProjectWorkerLinkClaim,
  postPublicWorkerRepairProjectComment,
  postPublicWorkerRepairProjectPhoto,
  postPublicWorkerRepairProjectReady,
} from "@/lib/repair-projects/worker-public-api";
import type { PublicWorkerViewer } from "@/lib/repair-projects/worker-types";
import "@/components/repair-projects/repair-projects.global.css";

type Props = { token: string };

type SessionPhoto = {
  id: string;
  url: string;
  createdAt: string;
};

type ViewState =
  | { kind: "loading" }
  | { kind: "revoked" }
  | { kind: "error"; message: string }
  | { kind: "ready"; sheet: PublicWorkerSheet; viewer: PublicWorkerViewer | null };

export const WORKER_PUBLIC_FOOT =
  "Страница открыта по личной ссылке и скрыта от поиска. Вы видите свои задачи в этом проекте и то, что открыл ведущий. RemCard — сервис для учёта хода ремонта, не исполнитель и не сторона договора.";

export function WorkerWaitCard({ leadName }: { leadName: string }) {
  return (
    <section className="pj-card" data-testid="mw-wait">
      <div className="pj-note">
        <RtIconByName name="clock" />
        <span>
          <strong>{leadName} готовит проект и поручит вам работы.</strong> Задачи появятся на этой
          странице, когда проект будет создан. Сохраните ссылку — она не изменится.
        </span>
      </div>
    </section>
  );
}

export function WorkerSummaryHero({
  sheet,
  percent,
}: {
  sheet: PublicWorkerSheet;
  percent: number;
}) {
  return (
    <div className="pj-hero">
      <div>
        <h2>{workerHeroTitle(sheet)}</h2>
        <small>{workerProjectStageLine(sheet)}</small>
        {sheet.project?.address ? (
          <small className="mw-addr" data-testid="mw-addr">
            Адрес: {sheet.project.address}
          </small>
        ) : null}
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
  );
}

export function WorkerOpenedCard({ opened }: { opened: PublicWorkerSheetOpened }) {
  return (
    <section className="pj-card" data-testid="mw-open">
      <h2>Открыл ведущий</h2>
      <div className="pj-list">
        {opened.customer ? (
          <div className="pj-row" data-testid="mw-cust">
            <div>
              <b>Заказчик: {opened.customer.title}</b>
              {opened.customer.phone ? (
                <small>{formatPhoneForDisplay(opened.customer.phone)}</small>
              ) : null}
            </div>
          </div>
        ) : null}
        {opened.amount ? (
          <div className="pj-row" data-testid="mw-sum">
            <div>
              <b>Вам за работу: {formatRub(opened.amount.assigned)}</b>
              <small>Сумму назначил {opened.amount.by}</small>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}

function isWorkerRevoked(err: unknown): boolean {
  return (
    err instanceof RemcardApiError &&
    (err.status === 410 || err.body?.errorCode === "repair_worker_link_revoked")
  );
}

export function RepairProjectWorkerPublicView({ token }: Props) {
  const [view, setView] = useState<ViewState>({ kind: "loading" });
  const [busy, setBusy] = useState(false);
  const [comment, setComment] = useState("");
  const [submitErr, setSubmitErr] = useState("");
  const [sessionPhotos, setSessionPhotos] = useState<SessionPhoto[]>([]);
  const [claimBusy, setClaimBusy] = useState(false);
  const [claimErr, setClaimErr] = useState("");
  const [claimBannerDismissed, setClaimBannerDismissed] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const applyWorkerResponse = useCallback(
    (res: Awaited<ReturnType<typeof fetchPublicWorkerRepairProject>>) => {
      setComment(res.sheet.comment ?? "");
      setView({ kind: "ready", sheet: res.sheet, viewer: res.viewer ?? null });
    },
    [],
  );

  const load = useCallback(async () => {
    setView({ kind: "loading" });
    try {
      const res = await fetchPublicWorkerRepairProject(token);
      setSubmitErr("");
      setClaimErr("");
      applyWorkerResponse(res);
      setClaimBannerDismissed(false);
    } catch (caught) {
      if (isWorkerRevoked(caught)) {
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
          : "Не удалось загрузить задачи. Проверьте соединение.";
      setView({ kind: "error", message });
    }
  }, [applyWorkerResponse, token]);

  useEffect(() => {
    void load();
  }, [load]);

  const claimWorkerLink = useCallback(async () => {
    setClaimBusy(true);
    setClaimErr("");
    try {
      await postProRepairProjectWorkerLinkClaim(token);
      const res = await fetchPublicWorkerRepairProject(token);
      applyWorkerResponse(res);
      setClaimBannerDismissed(false);
      window.scrollTo(0, 0);
    } catch (caught) {
      if (
        caught instanceof RemcardApiError &&
        (caught.status === 409 || caught.status === 404)
      ) {
        setClaimErr(caught.message);
      } else if (isWorkerRevoked(caught)) {
        setView({ kind: "revoked" });
      }
    } finally {
      setClaimBusy(false);
    }
  }, [applyWorkerResponse, token]);

  const withSheetReload = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await fn();
      const res = await fetchPublicWorkerRepairProject(token);
      applyWorkerResponse(res);
      return true;
    } catch (caught) {
      if (isWorkerRevoked(caught)) setView({ kind: "revoked" });
      return false;
    } finally {
      setBusy(false);
    }
  };

  if (view.kind === "loading") {
    return (
      <RepairProjectPublicChrome foot={WORKER_PUBLIC_FOOT}>
        <p className="muted" data-testid="mw-loading">
          Загрузка…
        </p>
      </RepairProjectPublicChrome>
    );
  }

  if (view.kind === "revoked") {
    return (
      <RepairProjectPublicChrome foot={WORKER_PUBLIC_FOOT}>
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
      <RepairProjectPublicChrome foot={WORKER_PUBLIC_FOOT}>
        <p className="notice" role="alert" data-testid="mw-error">
          {view.message}
        </p>
      </RepairProjectPublicChrome>
    );
  }

  const sheet = view.sheet;
  const viewer = view.viewer;
  const showClaimBanner = sheet.state === "work" && !sheet.sent;
  const showMovedClaim = showClaimBanner && viewer?.claimed === true && !claimBannerDismissed;
  const showCabClaim =
    showClaimBanner && viewer?.canClaim === true && viewer.claimed !== true;

  if (sheet.state === "wait") {
    return (
      <RepairProjectPublicChrome foot={WORKER_PUBLIC_FOOT}>
        <div className="pj-head">
          <h1>Мои задачи</h1>
        </div>
        <WorkerWaitCard leadName={sheet.lead.name} />
      </RepairProjectPublicChrome>
    );
  }

  if (showMovedClaim) {
    return (
      <RepairProjectPublicChrome foot={WORKER_PUBLIC_FOOT}>
        <div className="pj-head">
          <h1>Мои задачи</h1>
        </div>
        <WorkerMovedClaimCard onStay={() => setClaimBannerDismissed(true)} />
      </RepairProjectPublicChrome>
    );
  }

  if (sheet.sent) {
    return (
      <RepairProjectPublicChrome foot={WORKER_PUBLIC_FOOT}>
        <div className="pj-head">
          <h1>Мои задачи</h1>
        </div>
        <section className="pj-card" data-testid="mw-sent">
          <div className="pj-note is-ok">
            <RtIconByName name="circle-check" />
            <span>
              <strong>Вы сообщили ведущему, что работы готовы.</strong> {sheet.lead.name} проверит
              их и ответит. Если появятся замечания, они придут сюда же, на эту страницу.
            </span>
          </div>
          {sheet.comment?.trim() ? (
            <div className="pj-row">
              <div>
                <b>Ваш комментарий</b>
                <small>{sheet.comment}</small>
              </div>
            </div>
          ) : null}
          <div className="pj-actions">
            <button
              type="button"
              className="pj-btn"
              disabled={busy}
              onClick={() =>
                void withSheetReload(() =>
                  postPublicWorkerRepairProjectReady(token, { cancel: true }),
                )
              }
            >
              Вернуться к задачам
            </button>
          </div>
        </section>
      </RepairProjectPublicChrome>
    );
  }

  const percent = workerProgressPercent(sheet);
  const photoCount = sheet.photos.count;

  return (
    <RepairProjectPublicChrome foot={WORKER_PUBLIC_FOOT}>
      <div className="pj-head">
        <h1>Мои задачи</h1>
        <p>{workerIntroText(sheet)}</p>
      </div>

      {showCabClaim ? (
        <WorkerCabClaimCard
          displayName={viewer!.displayName}
          busy={claimBusy}
          error={claimErr}
          onClaim={() => void claimWorkerLink()}
        />
      ) : null}

      <section className="pj-card" data-testid="pj-summary">
        <WorkerSummaryHero sheet={sheet} percent={percent} />
        <div className="pj-kpis">
          <div>
            <small>Сделано</small>
            <strong>
              {sheet.progress.done} из {sheet.progress.total}
            </strong>
          </div>
          <div>
            <small>Осталось</small>
            <strong>{sheet.progress.open}</strong>
          </div>
          <div>
            <small>Фото</small>
            <strong>{photoCount}</strong>
          </div>
        </div>
      </section>

      {workerOpenedSectionVisible(sheet) ? <WorkerOpenedCard opened={sheet.opened} /> : null}

      <section className="pj-card" data-testid="mw-tasks">
        <h2>Задачи</h2>
        <div className="pj-list">
          {sheet.tasks
            .filter((t) => !t.skipped)
            .map((task) => (
              <label key={task.id} className="pj-row mw-task">
                <span className="mw-check">
                  <input
                    type="checkbox"
                    checked={task.done}
                    disabled={busy}
                    aria-label={`Отметить: ${task.title}`}
                    onChange={(e) => {
                      const done = e.target.checked;
                      void withSheetReload(() =>
                        patchPublicWorkerRepairProjectTask(token, task.id, { done }),
                      );
                    }}
                  />
                </span>
                <span className="mw-main">
                  <b>{task.title}</b>
                  <small>{workerTaskDueLabel(task.dueDate)}</small>
                </span>
              </label>
            ))}
        </div>
      </section>

      <section className="pj-card" data-testid="mw-photos">
        <h2>Фото работ</h2>
        <p>Снимайте до закрытия стен: фото попадут в проект и в отчёт ведущего.</p>
        <p className="muted" data-testid="mw-photo-count">
          Загружено фото: <strong>{photoCount}</strong>
        </p>
        <div className="pj-photos">
          {sessionPhotos.map((p, index) => (
            <figure key={p.id} className="pj-photo">
              <img src={p.url} alt="" />
              <figcaption>
                Фото {photoCount - sessionPhotos.length + index + 1}
                <small>{formatIsoDateRu(p.createdAt.slice(0, 10)) ?? ""}</small>
              </figcaption>
            </figure>
          ))}
          {Array.from({
            length: Math.max(0, photoCount - sessionPhotos.length),
          }).map((_, index) => (
            <figure key={`ph-${index}`} className="pj-photo">
              <div>
                <RtIconByName name="camera" />
              </div>
              <figcaption>
                Фото {sessionPhotos.length + index + 1}
                <small>в проекте</small>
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
              void (async () => {
                setBusy(true);
                try {
                  const res = await postPublicWorkerRepairProjectPhoto(token, file);
                  setSessionPhotos((prev) => [
                    ...prev,
                    {
                      id: res.photo.id,
                      url: res.photo.url,
                      createdAt: res.photo.createdAt,
                    },
                  ]);
                  const next = await fetchPublicWorkerRepairProject(token);
                  applyWorkerResponse(next);
                } catch (caught) {
                  if (isWorkerRevoked(caught)) setView({ kind: "revoked" });
                } finally {
                  setBusy(false);
                }
              })();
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
              void withSheetReload(() => postPublicWorkerRepairProjectComment(token, { text }));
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
            const err = publicWorkerSubmitError(sheet, comment);
            if (err) {
              setSubmitErr(err);
              return;
            }
            setSubmitErr("");
            void (async () => {
              setBusy(true);
              try {
                await postPublicWorkerRepairProjectReady(token, {
                  comment: comment.trim() || null,
                });
                const res = await fetchPublicWorkerRepairProject(token);
                applyWorkerResponse(res);
                window.scrollTo(0, 0);
              } catch (caught) {
                if (isWorkerRevoked(caught)) {
                  setView({ kind: "revoked" });
                } else if (
                  caught instanceof RemcardApiError &&
                  caught.body?.errorCode === "repair_worker_open_tasks"
                ) {
                  setSubmitErr(
                    caught.message ||
                      "Не отмечено задач. Отметьте их или напишите ведущему, почему они не сделаны.",
                  );
                }
              } finally {
                setBusy(false);
              }
            })();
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