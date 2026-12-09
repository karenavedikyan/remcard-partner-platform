"use client";

import { RtDialog } from "@/components/repair-projects/RtDialog";
import { RepairProjectLinkShareBlock } from "@/components/repair-projects/shared/RepairProjectLinkShareBlock";

type Props = {
  open: boolean;
  busy?: boolean;
  memberName: string;
  publicUrl: string;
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
  onClose,
  onEnsureUrl,
  onReissue,
  onRevoke,
  onCopied,
}: Props) {
  const revoked = !publicUrl;
  return (
    <RtDialog
      open={open}
      title={`Ссылка для мастера: ${memberName}`}
      onClose={onClose}
      busy={busy}
    >
      <div className="stack rt-dialog">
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
        {revoked ? (
          <p className="muted small">Ссылка отозвана. Перевыпустите, чтобы мастер снова мог открыть страницу.</p>
        ) : null}
        <small>Тот же блок копирования и мессенджеров, что у ссылки для заказчика.</small>
      </div>
    </RtDialog>
  );
}