"use client";

import { useId, useRef } from "react";
import { CopyButton } from "@/components/ui/CopyButton";
import styles from "./PartnerInviteDialog.module.css";

const SHARE_COPY_OK = "Скопировано. Можно вставить в сообщение.";

export type PartnerInviteShareBlockProps = {
  shareText: string;
  /** When true, titles match «запрос со своими условиями». */
  requestWithTerms?: boolean;
  /**
   * Compact mode for the unanswered-request reminder: only the messenger
   * copy block (link is already inside the ready text).
   */
  compact?: boolean;
  testId?: string;
  textareaTestId?: string;
  copyTestId?: string;
  statusTestId?: string;
};

export function PartnerInviteShareBlock({
  shareText,
  requestWithTerms = false,
  compact = false,
  testId = "partner-direct-invite-share",
  textareaTestId = "partner-direct-invite-share-text",
  copyTestId = "partner-direct-invite-copy-text",
  statusTestId = "partner-direct-invite-share-status",
}: PartnerInviteShareBlockProps) {
  const autoId = useId();
  const shareTextareaRef = useRef<HTMLTextAreaElement>(null);

  return (
    <div className={styles.inviteShare} data-testid={testId}>
      {!compact ? (
        <>
          <div className={styles.inviteShareBlock}>
            <h4 className={styles.inviteShareTitle}>Партнёр получит уведомление</h4>
            <p className={styles.inviteShareHint}>
              В кабинете RemCard, а также в MAX или Telegram, если мессенджер подключён в его
              профиле. Принять приглашение он сможет в разделе «Партнёры» → «Входящие».
            </p>
          </div>
          <div className={styles.inviteShareBlock}>
            <h4 className={styles.inviteShareTitle}>
              {requestWithTerms ? "Отправьте ссылку сами" : "Знаете партнёра лично?"}
            </h4>
            <p className={styles.inviteShareHint}>
              {requestWithTerms
                ? "Скопируйте готовый текст и вставьте в мессенджер — в нём уже есть ссылка на запрос."
                : "Отправьте ему то же предложение сами: скопируйте готовый текст и вставьте в мессенджер."}
            </p>
          </div>
        </>
      ) : (
        <div className={styles.inviteShareBlock}>
          <h4 className={styles.inviteShareTitle}>Отправьте ссылку сами</h4>
          <p className={styles.inviteShareHint}>
            Скопируйте готовый текст и вставьте в мессенджер — в нём уже есть ссылка на запрос.
          </p>
        </div>
      )}
      <label className={styles.inviteShareField} htmlFor={`${autoId}-share-text`}>
        <span>Готовый текст</span>
        <textarea
          id={`${autoId}-share-text`}
          ref={shareTextareaRef}
          className={styles.inviteShareTextarea}
          readOnly
          rows={compact ? 5 : 8}
          value={shareText}
          data-testid={textareaTestId}
        />
      </label>
      <CopyButton
        className={styles.inviteShareCopy}
        value={shareText}
        label="Скопировать текст"
        successMessage={SHARE_COPY_OK}
        fallbackTarget={shareTextareaRef}
        disabled={!shareText}
        data-testid={copyTestId}
        statusTestId={statusTestId}
      />
    </div>
  );
}
