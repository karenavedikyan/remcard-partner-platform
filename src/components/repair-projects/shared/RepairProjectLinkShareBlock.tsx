"use client";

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
};

export function RepairProjectLinkShareBlock({
  publicUrl,
  inputId = "rt-share-url",
  busy,
  onEnsureUrl,
  onCopied,
  testIdCopy = "rt-link-copy",
}: Props) {
  const shareViaMessenger = async () => {
    let url = publicUrl.trim();
    if (!url && onEnsureUrl) url = (await onEnsureUrl()) ?? "";
    if (!url) return;
  window.open(
      `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent("Ход ремонта на объекте")}`,
      "_blank",
      "noopener,noreferrer",
    );
  };

  const shareViaMail = async () => {
    let url = publicUrl.trim();
    if (!url && onEnsureUrl) url = (await onEnsureUrl()) ?? "";
    if (!url) return;
    const subject = encodeURIComponent("Ссылка на ход ремонта");
    const body = encodeURIComponent(`Откройте ссылку, чтобы посмотреть ход ремонта:\n\n${url}`);
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  };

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
          value={publicUrl}
          resolveValue={async () => {
            const existing = publicUrl.trim();
            if (existing) return existing;
            if (!onEnsureUrl) throw new Error("Ссылка ещё не создана");
            const url = (await onEnsureUrl())?.trim() ?? "";
            if (!url) throw new Error("Не удалось создать ссылку");
            return url;
          }}
          disabled={busy}
          data-testid={testIdCopy}
          onCopied={() => onCopied?.()}
        />
        <RtButton type="button" disabled={busy} onClick={() => void shareViaMessenger()}>
          <RtIconByName name="send" />
          Отправить в Telegram или MAX
        </RtButton>
        <RtButton type="button" disabled={busy} onClick={() => void shareViaMail()}>
          <RtIconByName name="mail" />
          Отправить на почту
        </RtButton>
      </div>
    </>
  );
}