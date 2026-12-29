"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { RemcardApiError } from "@/lib/api-client";
import { Button } from "@/components/ui/Button";
import {
  fetchSiteClientLeadDetail,
  fetchSiteClientLeadReplies,
  patchSiteClientLeadStatus,
  postSiteClientLeadReply,
} from "@/lib/site-client-leads/api";
import type {
  SiteClientLeadAssignmentRow,
  SiteClientLeadAssignmentStatus,
  SiteClientLeadPatchStatus,
  SiteClientLeadReplyRow,
} from "@/lib/site-client-leads/types";
import {
  SITE_CLIENT_LEAD_GUEST_REPLY_NOTICE,
  siteClientLeadClientDisplayName,
  siteClientLeadStatusLabel,
  siteClientLeadStatusTone,
} from "@/lib/site-client-leads/status";
import { siteClientLeadStageDisplay } from "@/lib/site-client-leads/stage-display";
import { formatReplyCreatedAt } from "@/lib/repair-projects/material-reply-logic";
import styles from "@/components/clients/material-requests/store-material-requests.module.css";

const REFUSE_PLACEHOLDER = "Укажите причину отказа";
const REPLY_MAX = 2000;

type Props = {
  assignment: SiteClientLeadAssignmentRow;
  onBack: () => void;
  onUpdated: () => void;
};

function statusActions(
  status: SiteClientLeadAssignmentStatus,
  busy: boolean,
  onPatch: (next: SiteClientLeadPatchStatus) => void,
  onRefuseClick: () => void,
): ReactNode {
  if (status === "SENT" || status === "NEW") {
    return (
      <div className="row">
        <Button type="button" disabled={busy} onClick={() => onPatch("ACCEPTED")} data-testid="site-lead-accept">
          Принять заявку
        </Button>
        <Button type="button" variant="secondary" disabled={busy} onClick={onRefuseClick}>
          Отказать
        </Button>
      </div>
    );
  }
  if (status === "ACCEPTED") {
    return (
      <div className="row">
        <Button type="button" disabled={busy} onClick={() => onPatch("IN_PROGRESS")} data-testid="site-lead-progress">
          Взять в работу
        </Button>
        <Button type="button" variant="secondary" disabled={busy} onClick={onRefuseClick}>
          Отказать
        </Button>
      </div>
    );
  }
  if (status === "IN_PROGRESS" || status === "THINKING") {
    return (
      <div className="row">
        <Button type="button" disabled={busy} onClick={() => onPatch("SOLD")} data-testid="site-lead-sold">
          Отметить выполненной
        </Button>
        <Button type="button" variant="secondary" disabled={busy} onClick={onRefuseClick}>
          Отказать
        </Button>
      </div>
    );
  }
  return null;
}

export function SiteClientLeadDetailView({ assignment, onBack, onUpdated }: Props) {
  const [status, setStatus] = useState(assignment.status);
  const [refuseReason, setRefuseReason] = useState(assignment.refuseReason ?? "");

  useEffect(() => {
    setStatus(assignment.status);
    setRefuseReason(assignment.refuseReason ?? "");
  }, [assignment.id, assignment.status, assignment.refuseReason]);
  const [canMutate, setCanMutate] = useState<boolean | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [refuseOpen, setRefuseOpen] = useState(false);
  const [refuseDraft, setRefuseDraft] = useState("");
  const [replies, setReplies] = useState<SiteClientLeadReplyRow[]>([]);
  const [replyText, setReplyText] = useState("");
  const [replyBusy, setReplyBusy] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);

  const lead = assignment.lead;
  const clientName = siteClientLeadClientDisplayName(lead);
  const guestLead = !lead.clientUserId;

  const reloadReplies = useCallback(async () => {
    const res = await fetchSiteClientLeadReplies(lead.id);
    setReplies(res.replies);
  }, [lead.id]);

  useEffect(() => {
    let cancelled = false;
    setLoadError(null);
    setCanMutate(null);
    void (async () => {
      try {
        await fetchSiteClientLeadDetail(lead.id);
        if (cancelled) return;
        setCanMutate(true);
        await reloadReplies();
      } catch (caught) {
        if (cancelled) return;
        if (caught instanceof RemcardApiError && caught.status === 403) {
          setCanMutate(false);
          return;
        }
        setLoadError("Не удалось открыть заявку");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [lead.id, reloadReplies]);

  const displayDate = useMemo(
    () => formatReplyCreatedAt(lead.createdAt) || lead.createdAt,
    [lead.createdAt],
  );

  const runPatch = async (next: SiteClientLeadPatchStatus, reason?: string) => {
    setActionBusy(true);
    setActionError(null);
    try {
      await patchSiteClientLeadStatus(lead.id, {
        status: next,
        refuseReason: reason?.trim() || undefined,
      });
      if (next === "REFUSED") {
        setStatus("REFUSED");
        setRefuseReason(reason?.trim() || "");
        setRefuseOpen(false);
      } else {
        setStatus(next);
      }
      onUpdated();
    } catch (caught) {
      setActionError(
        caught instanceof RemcardApiError
          ? caught.body?.error?.trim() || caught.message
          : "Не удалось обновить статус",
      );
    } finally {
      setActionBusy(false);
    }
  };

  const onRefuseSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = refuseDraft.trim();
    if (!trimmed) {
      setActionError(REFUSE_PLACEHOLDER);
      return;
    }
    void runPatch("REFUSED", trimmed);
  };

  const onReplySubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = replyText.trim();
    if (trimmed.length < 1 || trimmed.length > REPLY_MAX) return;
    setReplyBusy(true);
    setReplyError(null);
    try {
      await postSiteClientLeadReply(lead.id, trimmed);
      setReplyText("");
      await reloadReplies();
    } catch (caught) {
      setReplyError(
        caught instanceof RemcardApiError
          ? caught.body?.error?.trim() || caught.message
          : "Не удалось отправить сообщение",
      );
    } finally {
      setReplyBusy(false);
    }
  };

  const readOnly = canMutate === false;

  return (
    <div className={styles.detail} data-testid="site-lead-view">
      <Button type="button" variant="text" className={styles.backBtn} onClick={onBack}>
        ← Ко всем заявкам
      </Button>
      {loadError ? (
        <p className="notice" role="alert">
          {loadError}
        </p>
      ) : null}
      <section className="panel stack">
        <div className={styles.cardHead}>
          <div className={styles.cardMeta}>
            <h2>Заявка клиента</h2>
            <small>
              {displayDate} · с сайта remcard.ru
            </small>
          </div>
          <span
            className={`pill ${siteClientLeadStatusTone(status)}`}
            data-testid="site-lead-status"
          >
            {siteClientLeadStatusLabel(status)}
          </span>
        </div>
        {status === "REFUSED" && refuseReason ? (
          <p className="notice">Причина отказа: {refuseReason}</p>
        ) : null}
        {!readOnly && canMutate
          ? statusActions(status, actionBusy, (next) => void runPatch(next), () => setRefuseOpen(true))
          : null}
        {actionError ? (
          <p className="notice" role="alert">
            {actionError}
          </p>
        ) : null}
      </section>

      <div className={styles.detailGrid}>
        <section className="panel stack">
          <h3>Состав заявки</h3>
          <dl className="pc-dl rt-mr-dl">
            <div>
              <dt>Тема</dt>
              <dd>{lead.category?.trim() || "—"}</dd>
            </div>
            <div>
              <dt>Этап</dt>
              <dd>{siteClientLeadStageDisplay(lead.stage) || "—"}</dd>
            </div>
            <div>
              <dt>Город</dt>
              <dd>{lead.addressCity?.trim() || "—"}</dd>
            </div>
            {lead.comment?.trim() ? (
              <div>
                <dt>Комментарий</dt>
                <dd>{lead.comment.trim()}</dd>
              </div>
            ) : null}
          </dl>
        </section>
        <section className="panel stack" data-testid="site-lead-client">
          <h3>Клиент</h3>
          <p>
            <strong>{clientName}</strong>
          </p>
        </section>
      </div>

      <section className="panel stack" data-testid="site-lead-messages">
        <h3>Сообщения клиенту</h3>
        {guestLead ? (
          <p className="muted">{SITE_CLIENT_LEAD_GUEST_REPLY_NOTICE}</p>
        ) : readOnly ? (
          <p className="muted">Ответ из кабинета недоступен: у вас только просмотр этой заявки.</p>
        ) : (
          <>
            {replies.length ? (
              <ol className={styles.messageLog} data-testid="site-lead-replies">
                {replies.map((m) => (
                  <li
                    key={m.id}
                    className={m.isMine ? styles.messageMine : styles.messageClient}
                  >
                    <p>{m.text}</p>
                    <small>
                      {m.isMine ? "Вы" : clientName} · {formatReplyCreatedAt(m.createdAt)}
                    </small>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="muted">Сообщений пока нет.</p>
            )}
            {canMutate ? (
              <form className="stack" onSubmit={(e) => void onReplySubmit(e)}>
                <label className="field">
                  Ответ клиенту
                  <textarea
                    rows={3}
                    maxLength={REPLY_MAX}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    data-testid="site-lead-reply-input"
                  />
                </label>
                {replyError ? (
                  <p className="notice" role="alert">
                    {replyError}
                  </p>
                ) : null}
                <Button
                  type="submit"
                  disabled={replyBusy || replyText.trim().length < 1}
                  data-testid="site-lead-reply-send"
                >
                  Отправить
                </Button>
              </form>
            ) : null}
          </>
        )}
      </section>

      {refuseOpen && canMutate ? (
        <section className="panel stack" data-testid="site-lead-refuse">
          <h3>Причина отказа</h3>
          <form className="stack" onSubmit={onRefuseSubmit}>
            <label className="field">
              Комментарий
              <textarea
                rows={2}
                value={refuseDraft}
                onChange={(e) => setRefuseDraft(e.target.value)}
                placeholder={REFUSE_PLACEHOLDER}
                data-testid="site-lead-refuse-input"
              />
            </label>
            <div className="row">
              <Button type="submit" disabled={actionBusy}>
                Отказать
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={actionBusy}
                onClick={() => setRefuseOpen(false)}
              >
                Отмена
              </Button>
            </div>
          </form>
        </section>
      ) : null}
    </div>
  );
}