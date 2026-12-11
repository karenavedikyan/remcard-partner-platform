"use client";

import { useEffect, useRef } from "react";
import { RtDialog } from "@/components/repair-projects/RtDialog";
import { RepairProjectLinkShareBlock } from "@/components/repair-projects/shared/RepairProjectLinkShareBlock";

type Props = {
  open: boolean;
  busy?: boolean;
  memberName: string;
  publicUrl: string;
  banner?: string | null;
  linkRevoked?: boolean;
  autoEnsureOnOpen?: boolean;
  onClose: () => void;
  onEnsureUrl: () => Promise<string | null>;
  onReissue?: () => void | Promise<void>;
  onRevoke?: () => void | Promise<void>;
  onCopied?: () => void;
};

export function RepairProjectWorkerLinkDialog({
  open,
  busy,
  memberName,
  publicUrl,
  banner,
  linkRevoked = false,
  autoEnsureOnOpen,
  onClose,
  onEnsureUrl,
  onReissue,
  onRevoke,
  onCopied,
}: Props) {
  const ensuredRef = useRef(false);

  useEffect(() => {
    if (!open) {
      ensuredRef.current = false;
      return;
    }
    if (!autoEnsureOnOpen || busy || publicUrl || linkRevoked || ensuredRef.current) return;
    ensuredRef.current = true;
    void onEnsureUrl();
  }, [open, autoEnsureOnOpen, busy, publicUrl, linkRevoked, onEnsureUrl]);

  return (
    <RtDialog
      open={open}
      title={`Ссылка для мастера: ${memberName}`}
      onClose={onClose}
      busy={busy}
    >
      <div className="stack rt-dialog" data-testid="rt-worker-link-dialog">
        {banner ? <p className="notice">{banner}</p> : null}
        <p className="small">
          Мастер откроет ссылку без регистрации: увидит только свои задачи, сможет отмечать
          выполнение, прикладывать фото и сообщить вам о готовности.
        </p>
        <RepairProjectLinkShareBlock
          publicUrl={publicUrl}
          busy={busy}
          onEnsureUrl={onEnsureUrl}
          onCopied={onCopied}
          testIdCopy="rt-worker-link-copy"
        />
        <div className="row">
          {onReissue ? (
            <button type="button" className="btn ghost rt-btn-sm" disabled={busy} onClick={() => void onReissue()}>
              Перевыпустить ссылку
            </button>
          ) : null}
          {onRevoke && publicUrl ? (
            <button type="button" className="btn ghost rt-btn-sm" disabled={busy} onClick={() => void onRevoke()}>
              Отозвать ссылку
            </button>
          ) : null}
        </div>
        {linkRevoked ? (
          <p className="muted small">Ссылка отозвана. Перевыпустите, чтобы мастер снова мог открыть страницу.</p>
        ) : null}
        <small>Тот же блок копирования и мессенджеров, что у ссылки для заказчика.</small>
      </div>
    </RtDialog>
  );
}