"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { RemcardApiError } from "@/lib/api-client";
import {
  buildPartnershipRequestAwaitingTermsShareText,
  buildPartnershipRequestTermsShareText,
  partnershipTermsCabinetUrl,
} from "@/lib/partner-directions/invite-share-text";
import { partnershipInviteTermsEmpty } from "@/lib/partnership-rules";
import {
  formatRequestSentAge,
  initiatorShareName,
  postPartnershipRemind,
  remindErrorMessage,
  remindSuccessCaption,
  reminderCooldownCaption,
} from "@/lib/partner-directions/request-reminder";
import type { Partnership, PartnershipReminder } from "@/lib/types";
import { PartnerInviteShareBlock } from "./PartnerInviteShareBlock";
import styles from "./PartnerRequestReminderBlock.module.css";

type Props = {
  partnership: Partnership;
  meId: string;
  /** Optional clock override for age tests. */
  nowMs?: number;
};

export function PartnerIncomingReminderBanner() {
  return (
    <p
      className={styles.banner}
      role="status"
      data-testid="partner-incoming-reminder-banner"
    >
      Напоминание: рекомендатель ждёт вашего ответа на приглашение.
    </p>
  );
}

export function PartnerRequestReminderBlock({ partnership, meId, nowMs }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [justSent, setJustSent] = useState(false);
  const [messengerDelivered, setMessengerDelivered] = useState<boolean | undefined>(undefined);
  const [localReminder, setLocalReminder] = useState<PartnershipReminder | null | undefined>(
    partnership.reminder,
  );
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    setLocalReminder(partnership.reminder);
    setJustSent(false);
    setMessengerDelivered(undefined);
    setError("");
  }, [partnership.id, partnership.reminder]);

  const reminder = localReminder;
  const ageLine =
    reminder?.sentAt != null ? formatRequestSentAge(reminder.sentAt, nowMs ?? Date.now()) : null;
  const cooldown = reminderCooldownCaption(reminder);
  const canClick =
    !busy &&
    !justSent &&
    (reminder == null || reminder.canRemind !== false);

  const inviterName = initiatorShareName(partnership, meId);
  const cabinetUrl = partnershipTermsCabinetUrl(partnership.id);
  const emptyTerms = partnershipInviteTermsEmpty(partnership);
  const shareText = useMemo(() => {
    if (emptyTerms) {
      return buildPartnershipRequestAwaitingTermsShareText({
        inviterName,
        cabinetUrl,
      });
    }
    const offer = partnership.pendingOffer;
    return buildPartnershipRequestTermsShareText({
      inviterName,
      terms: partnership.terms,
      restrictions: offer
        ? {
            validityDays: offer.restrictions.validityDays,
            purchaseLimit: offer.restrictions.purchaseLimit,
          }
        : null,
      cabinetUrl,
    });
  }, [cabinetUrl, emptyTerms, inviterName, partnership.pendingOffer, partnership.terms]);

  async function onRemind() {
    if (!canClick) return;
    setBusy(true);
    setError("");
    try {
      const res = await postPartnershipRemind(partnership.id);
      if (!mounted.current) return;
      setJustSent(true);
      setMessengerDelivered(res.delivery?.messenger);
      if (res.reminder) {
        setLocalReminder(res.reminder);
      } else {
        setLocalReminder((prev) =>
          prev
            ? {
                ...prev,
                canRemind: false,
                nextRemindAt:
                  res.nextRemindAt ??
                  new Date(Date.now() + 86_400_000).toISOString(),
              }
            : {
                sentAt: partnership.createdAt || new Date().toISOString(),
                canRemind: false,
                nextRemindAt:
                  res.nextRemindAt ??
                  new Date(Date.now() + 86_400_000).toISOString(),
              },
        );
      }
    } catch (caught) {
      if (!mounted.current) return;
      setError(remindErrorMessage(caught));
      if (caught instanceof RemcardApiError && caught.status === 429) {
        const next = caught.body?.nextRemindAt;
        setLocalReminder((prev) => ({
          sentAt: prev?.sentAt ?? partnership.createdAt ?? new Date().toISOString(),
          canRemind: false,
          nextRemindAt: next ?? prev?.nextRemindAt ?? null,
          remindCount: caught.body?.remindCount ?? prev?.remindCount,
        }));
      }
    } finally {
      if (mounted.current) setBusy(false);
    }
  }

  const buttonLabel = justSent
    ? "Напоминание отправлено"
    : busy
      ? "Отправка…"
      : "Напомнить партнёру";

  return (
    <div className={styles.shareWrap} data-testid="partner-request-reminder">
      <section className={styles.block} data-testid="partner-request-reminder-block">
        <h3 className={styles.title}>Партнёр ещё не ответил</h3>
        {ageLine ? (
          <p className={styles.line} data-testid="partner-request-reminder-age">
            {ageLine}
          </p>
        ) : null}
        <p className={styles.hint} data-testid="partner-request-reminder-channel-hint">
          Напомнить: партнёр получит уведомление в кабинете и сообщение в MAX или Telegram.
        </p>
        <Button
          type="button"
          className={styles.button}
          disabled={!canClick}
          onClick={() => void onRemind()}
          data-testid="partner-request-reminder-submit"
          aria-disabled={!canClick}
        >
          {buttonLabel}
        </Button>
        {justSent ? (
          <p className={styles.success} role="status" data-testid="partner-request-reminder-success">
            {remindSuccessCaption(messengerDelivered)}
          </p>
        ) : null}
        {!justSent && cooldown ? (
          <p className={styles.hint} data-testid="partner-request-reminder-cooldown">
            {cooldown}
          </p>
        ) : null}
        {error ? (
          <p className={styles.error} role="alert" data-testid="partner-request-reminder-error">
            {error}
          </p>
        ) : null}
      </section>

      <PartnerInviteShareBlock
        shareText={shareText}
        requestWithTerms={!emptyTerms}
        compact
        testId="partner-request-reminder-share"
        textareaTestId="partner-request-reminder-share-text"
        copyTestId="partner-request-reminder-copy-text"
        statusTestId="partner-request-reminder-share-status"
      />
    </div>
  );
}
