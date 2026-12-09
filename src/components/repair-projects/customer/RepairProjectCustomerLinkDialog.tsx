"use client";

import { RtDialog } from "@/components/repair-projects/RtDialog";
import { RepairProjectLinkShareBlock } from "@/components/repair-projects/shared/RepairProjectLinkShareBlock";

type Props = {
  open: boolean;
  busy?: boolean;
  publicUrl: string;
  onClose: () => void;
  onEnsureUrl: () => Promise<string | null>;
  onCopied?: () => void;
};

export function RepairProjectCustomerLinkDialog({
  open,
  busy,
  publicUrl,
  onClose,
  onEnsureUrl,
  onCopied,
}: Props) {
  return (
    <RtDialog open={open} title="Ссылка для заказчика" onClose={onClose} busy={busy}>
      <div className="stack rt-dialog">
        <p className="small">
          Заказчик откроет ссылку и увидит ход ремонта: этапы, смету и всё, что вы отметили
          «Показать заказчику».
        </p>
        <RepairProjectLinkShareBlock
          publicUrl={publicUrl}
          busy={busy}
          onEnsureUrl={onEnsureUrl}
          onCopied={onCopied}
        />
        <small>
          Приглашение и копирование работают так же, как ссылки-приглашения в разделе «Партнёры»:
          это один общий компонент.
        </small>
      </div>
    </RtDialog>
  );
}