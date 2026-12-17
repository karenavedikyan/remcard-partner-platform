"use client";

import { RtButton } from "@/components/repair-projects/RtButton";
import { RtDialog } from "@/components/repair-projects/RtDialog";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";

type Props = {
  open: boolean;
  linkCount: number;
  busy?: boolean;
  layoutInline?: boolean;
  onClose: () => void;
  onConfirm: () => void;
};

export function RepairProjectDraftDeleteDialog({
  open,
  linkCount,
  busy,
  layoutInline = false,
  onClose,
  onConfirm,
}: Props) {
  return (
    <RtDialog
      open={open}
      title="Удалить черновик?"
      onClose={onClose}
      busy={busy}
      layoutInline={layoutInline}
    >
      <div className="stack rt-dialog" data-testid="rt-draft-del-dialog">
        <p className="small">
          Ссылки мастерам ({linkCount}) перестанут открываться.
        </p>
        <div className="rt-dialog-foot">
          <RtButton type="button" onClick={onClose} disabled={busy}>
            Нет, оставить
          </RtButton>
          <RtButton
            type="button"
            className="danger"
            data-testid="rt-draft-del-yes"
            disabled={busy}
            onClick={onConfirm}
          >
            <RtIconByName name="trash-2" />
            Да, удалить
          </RtButton>
        </div>
      </div>
    </RtDialog>
  );
}