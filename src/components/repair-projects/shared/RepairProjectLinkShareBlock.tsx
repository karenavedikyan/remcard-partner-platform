"use client";

import type { ReactNode } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { CopyButton } from "@/components/ui/CopyButton";

type Props = {
  publicUrl: string;
  inputId?: string;
  busy?: boolean;
  onEnsureUrl?: () => Promise<string | null>;
  onCopied?: () => void;
  testIdCopy?: string;
  showMail?: boolean;
  messengerShareText?: string;
  mailSubject?: string;
  mailBodyIntro?: string;
  copyWithIcon?: boolean;
};

export function RepairProjectLinkShareBlock({
  publicUrl,
  inputId = "rt-share-url",
  busy,
  onEnsureUrl,
  onCopied,
  testIdCopy = "rt-link-copy",
  showMail = true,
  messengerShareText = "Ход ремонта на объекте",
  mailSubject = "Ссылка на ход ремонта",
  mailBodyIntro = "Откройте ссылку, чтобы посмотреть ход ремонта:",
  copyWithIcon = false,
}: Props) {
  const resolveUrl = async (): Promise<string> => {
    const existing = publicUrl.trim();
    if (existing) return existing;
    if (!onEnsureUrl) throw new Error("Ссылка ещё не создана");
    const url = (await onEnsureUrl())?.trim() ?? "";
    if (!url) throw new Error("Не удалось создать ссылку");
    return url;
  };

  const shareViaMessenger = async () => {
    const url = await resolveUrl();
    window.open(
      `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(messengerShareText)}`,
      "_blank",
      "noopener,noreferrer",
    );
  };

  const shareViaMail = async () => {
    const url = await resolveUrl();
    const subject = encodeURIComponent(mailSubject);
    const body = encodeURIComponent(`${mailBodyIntro}\n\n${url}`);
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  };

  const copyIdleIcon: ReactNode | undefined = copyWithIcon ? (
    <RtIconByName name="copy" />
  ) : undefined;

  return (
    <>
      <label className="field">
        Ссылка
        <input readOnly id={inputId} value={publicUrl} data-testid="rt-share-url" />
      </label>
      <div className="rt-linkshare">
        <CopyButton
          label="Скопировать ссылку"
          copiedLabel="Скопировано"
          variant="primary"
          className="btn primary"
          wrapClassName="rt-linkshare-copy"
          stableLabelWidth={false}
          hideStatus
          value={publicUrl}
          resolveValue={resolveUrl}
          disabled={busy}
          data-testid={testIdCopy}
          idleIcon={copyIdleIcon}
          onCopied={() => onCopied?.()}
        />
        <RtButton type="button" disabled={busy} onClick={() => void shareViaMessenger()}>
          <RtIconByName name="send" />
          Отправить в Telegram или MAX
        </RtButton>
        {showMail ? (
          <RtButton type="button" disabled={busy} onClick={() => void shareViaMail()}>
            <RtIconByName name="mail" />
            Отправить на почту
          </RtButton>
        ) : null}
      </div>
    </>
  );
}