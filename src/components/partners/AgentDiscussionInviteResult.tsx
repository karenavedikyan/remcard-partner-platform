"use client";

import { useEffect, useId, useRef } from "react";
import { Button } from "@/components/ui/Button";
import { CopyButton } from "@/components/ui/CopyButton";
import { TextField } from "@/components/ui/FormField";
import styles from "./AgentDiscussionInviteResult.module.css";

export type AgentDiscussionInviteCreatedSnapshot = {
  recipientLabel: string;
  cooperationSubject: string;
  url: string;
  expiresAt: string;
  /** Discussion-invite list id when resolved after create — used for «Открыть карточку». */
  inviteId?: string;
};

export type AgentDiscussionInviteResultProps = {
  snapshot: AgentDiscussionInviteCreatedSnapshot;
  compact?: boolean;
  shareOpen: boolean;
  /** Optional external status (e.g. native share), separate from CopyButton feedback. */
  status?: string;
  /**
   * Optional proposed-terms copy from a supported API field.
   * Discussion-invite create has no proposedTerms — omit (matches frozen R1 when empty).
   */
  proposedTerms?: string | null;
  /** Shared prototype ready composition, with acceptance-only copy for terms links. */
  inviteKind?: "discussion" | "terms";
  /** Terms link-invite direction line on the ready screen (omit when unknown / agent). */
  direction?: "incoming" | "outgoing" | null;
  directionLine?: string | null;
  onToggleShare: () => void;
  /**
   * Optional. Frozen R1 ready surface has no «Создать ещё».
   * New invite remains available via hub close/reopen wizard (not on this ready chrome).
   */
  onCreateAnother?: () => void;
  onOpenInviteCard: () => void;
  formatExpiry: (iso: string) => string;
  /** Mini-app host clipboard when available. */
  copyFn?: (text: string) => Promise<boolean>;
};

export function buildDiscussionInviteShareText(snapshot: AgentDiscussionInviteCreatedSnapshot): string {
  const message = snapshot.cooperationSubject.trim();
  const url = snapshot.url.trim();
  return message ? `${message}\n\n${url}` : url;
}

export function AgentDiscussionInviteResult({
  snapshot,
  compact = false,
  shareOpen,
  status = "",
  proposedTerms = null,
  inviteKind = "discussion",
  direction = null,
  directionLine = null,
  onToggleShare,
  onOpenInviteCard,
  formatExpiry,
  copyFn,
}: AgentDiscussionInviteResultProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const shareTextRef = useRef<HTMLTextAreaElement>(null);
  const shareUrlRef = useRef<HTMLTextAreaElement>(null);
  const shareTextId = useId();
  const shareText = buildDiscussionInviteShareText(snapshot);
  const terms = proposedTerms?.trim() || "";

  useEffect(() => {
    const reveal = () => {
      const heading = headingRef.current;
      heading?.focus({ preventScroll: true });
      // Wizard create leaves the hub modal body mid-scroll; without a reset the
      // ready hero stays clipped above the scrollport.
      const root = heading?.closest(
        '[data-ready-composition="r1"]',
      ) as HTMLElement | null;
      if (!root?.isConnected) return;
      let port: HTMLElement | null = root.parentElement;
      while (port && port !== document.body) {
        const style = window.getComputedStyle(port);
        if (
          /(auto|scroll|overlay)/.test(style.overflowY) &&
          port.scrollHeight > port.clientHeight + 1
        ) {
          const rootOffset =
            root.getBoundingClientRect().top - port.getBoundingClientRect().top + port.scrollTop;
          port.scrollTop = Math.max(0, rootOffset - 8);
          break;
        }
        port = port.parentElement;
      }
    };
    reveal();
    // Hub readyMode chrome can commit in the same turn; re-assert focus/scroll.
    const t = window.setTimeout(reveal, 0);
    return () => window.clearTimeout(t);
  }, [snapshot.url]);

  return (
    <section
      className={`${styles.result} ${compact ? styles.compact : ""}`}
      data-testid={inviteKind === "terms" ? "partner-link-invite-ready" : "agent-discussion-invite-ready"}
      data-ready-composition="r1"
      aria-labelledby="agent-discussion-invite-ready-title"
    >
      <div className={styles.icon} aria-hidden="true">
        {/* Lucide `check` as in frozen R1 D("check") — stroke inside 48px circle */}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M20 6 9 17l-5-5" />
        </svg>
      </div>
      <div className={styles.head}>
        <h2
          id="agent-discussion-invite-ready-title"
          ref={headingRef}
          className={styles.title}
          tabIndex={-1}
        >
          Теперь передайте приглашение
        </h2>
        <p className={styles.intro}>
          Для «{snapshot.recipientLabel}» всё подготовлено. Нажмите «Поделиться», скопируйте текст и
          передайте знакомому.
        </p>
        {directionLine ? (
          <p
            className={styles.intro}
            data-testid="invite-ready-direction"
            data-dir={direction ?? undefined}
          >
            {directionLine}
          </p>
        ) : null}
      </div>

      <div className={styles.messageBlock}>
        <span className={styles.eyebrow}>Пригласительное сообщение</span>
        <p className={styles.message} data-testid="agent-discussion-invite-ready-message">
          {snapshot.cooperationSubject}
        </p>
      </div>

      {terms && inviteKind === "terms" ? (
        <details className={styles.messageBlock} data-testid="partner-link-invite-ready-terms">
          <summary>Посмотреть условия приглашения</summary>
          <p className={styles.message}>{terms}</p>
          <p className={styles.shareNote}>Условия зафиксированы на момент создания ссылки.</p>
        </details>
      ) : terms ? (
        <div className={styles.messageBlock} data-testid="agent-discussion-invite-ready-terms">
          <span className={styles.eyebrow}>Предлагаемые условия</span>
          <p className={styles.message}>{terms}</p>
        </div>
      ) : null}

      <div className={styles.actions}>
        <Button
          type="button"
          className={styles.sharePrimary}
          onClick={onToggleShare}
          data-testid="agent-discussion-invite-share"
          aria-expanded={shareOpen}
          aria-controls={shareOpen ? shareTextId : undefined}
        >
          {shareOpen ? "Скрыть текст для передачи" : "Поделиться приглашением"}
        </Button>
        <Button
          type="button"
          variant="text"
          className={styles.openCard}
          onClick={onOpenInviteCard}
          data-testid="agent-discussion-invite-open-card"
        >
          Открыть карточку приглашения
        </Button>
      </div>

      {shareOpen ? (
        <div
          className={styles.sharePanel}
          data-testid="agent-discussion-invite-share-panel"
          id={shareTextId}
        >
          <label className={styles.shareLabel} htmlFor={`${shareTextId}-textarea`}>
            Готовый текст
          </label>
          <textarea
            id={`${shareTextId}-textarea`}
            ref={shareTextRef}
            className={styles.shareTextarea}
            readOnly
            rows={8}
            value={shareText}
            data-testid="agent-discussion-invite-share-text"
          />
          {compact ? (
            <>
              <label className={styles.shareLabel} htmlFor={`${shareTextId}-url`}>Ссылка</label>
              <textarea
                id={`${shareTextId}-url`}
                ref={shareUrlRef}
                className={`${styles.shareTextarea} ${styles.shareUrl}`}
                value={snapshot.url}
                readOnly
                rows={2}
              />
            </>
          ) : (
            <TextField
              label="Ссылка"
              value={snapshot.url}
              readOnly
              data-testid={inviteKind === "terms" ? "link-invite-created-url" : "discussion-invite-created-url"}
            />
          )}
          <p className={styles.expiry}>
            {compact && inviteKind === "terms" && snapshot.expiresAt.startsWith("2099")
              ? "Активна до принятия или отзыва"
              : `Действует до ${formatExpiry(snapshot.expiresAt)}`}
          </p>
          <div className={styles.shareActions}>
            <CopyButton
              value={shareText}
              label="Скопировать текст"
              successMessage="Скопировано. Можно вставить в сообщение."
              fallbackTarget={shareTextRef}
              copyFn={copyFn}
              data-testid="agent-discussion-invite-copy-message"
              statusTestId="agent-discussion-invite-copy-message-status"
            />
            <CopyButton
              value={snapshot.url}
              label="Скопировать ссылку"
              variant="secondary"
              successMessage="Ссылка скопирована"
              fallbackTarget={compact ? shareUrlRef : shareTextRef}
              copyFn={copyFn}
              data-testid="agent-discussion-invite-copy-url"
              statusTestId="agent-discussion-invite-copy-url-status"
            />
          </div>
          <p className={styles.shareNote}>
            Скопируйте текст со ссылкой и передайте партнёру удобным способом. Сообщение само не
            отправляется.
          </p>
        </div>
      ) : null}

      <details className={styles.after}>
        <summary>Что будет после передачи приглашения</summary>
        <ol className={styles.afterList}>
          <li>
            <strong>Партнёр зарегистрируется</strong>
            <p>После обычного входа или регистрации он вернётся к вашему приглашению.</p>
          </li>
          <li>
            <strong>{inviteKind === "terms" ? "Партнёр примет ваши условия" : "Вы согласуете условия"}</strong>
            <p>
              {inviteKind === "terms"
                ? "После входа партнёр увидит условия из приглашения и сможет принять их. Запросить изменение можно будет после принятия, в карточке партнёрства."
                : "Само приглашение не активирует сотрудничество и не устанавливает проценты."}
            </p>
          </li>
        </ol>
      </details>

      {status ? (
        <p className={styles.status} role="status" data-testid="agent-discussion-invite-share-status">
          {status}
        </p>
      ) : null}
    </section>
  );
}
