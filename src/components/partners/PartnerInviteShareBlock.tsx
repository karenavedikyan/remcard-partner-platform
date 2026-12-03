"use client";

import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import styles from "./PartnerInviteDialog.module.css";

const SHARE_COPY_OK = "Скопировано. Можно вставить в сообщение.";
const SHARE_COPY_FAIL =
  "Не удалось скопировать. Выделите текст и скопируйте вручную.";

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
  const [shareStatus, setShareStatus] = useState("");

  async function copyShareText() {
    if (!shareText) return;
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("clipboard unavailable");
      }
      await navigator.clipboard.writeText(shareText);
      setShareStatus(SHARE_COPY_OK);
    } catch {
      const field = shareTextareaRef.current;
      if (field) {
        field.focus({ preventScroll: true });
        field.select();
      }
      setShareStatus(SHARE_COPY_FAIL);
    }
  }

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
      <Button
        type="button"
        className={styles.inviteShareCopy}
        onClick={() => void copyShareText()}
        data-testid={copyTestId}
      >
        Скопировать текст
      </Button>
      {shareStatus ? (
        <p className={styles.inviteShareStatus} role="status" data-testid={statusTestId}>
          {shareStatus}
        </p>
      ) : null}
    </div>
  );
}
