"use client";

import { RtButton } from "@/components/repair-projects/RtButton";
import { RtDialog } from "@/components/repair-projects/RtDialog";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import {
  DOOR_DESK_TRASH_RETENTION_DAYS,
  doorDeskKindCountLabel,
} from "@/lib/organization-door-desk-lifecycle/logic";
import type { DoorDeskTab } from "@/lib/organization-door-desk-lifecycle/types";

export type DoorDeskBulkConfirmKind = "trash" | "purge";

type Props = {
  open: boolean;
  kind: DoorDeskBulkConfirmKind;
  tab: DoorDeskTab;
  count: number;
  busy?: boolean;
  linkedHint?: boolean;
  onClose: () => void;
  onConfirm: () => void;
};

export function DoorDeskBulkConfirmDialog({
  open,
  kind,
  tab,
  count,
  busy,
  linkedHint,
  onClose,
  onConfirm,
}: Props) {
  const title = kind === "purge" ? "Удалить навсегда" : "Удалить";
  const text =
    kind === "purge"
      ? `Удалить навсегда: ${doorDeskKindCountLabel(tab, count)}? Восстановить будет нельзя.`
      : `Удалить ${doorDeskKindCountLabel(tab, count)}? Они попадут в корзину на ${DOOR_DESK_TRASH_RETENTION_DAYS} дней, оттуда их можно восстановить.${
          linkedHint && (tab === "quotes" || tab === "orders")
            ? " Заявки продавцам и задания по ним останутся в своих списках."
            : ""
        }`;
  const confirmLabel = kind === "purge" ? "Удалить навсегда" : "Удалить";
  const confirmTestId = kind === "purge" ? "cd-purge-ok" : "cd-del-ok";

  return (
    <RtDialog open={open} title={title} onClose={onClose} busy={busy} testId="cd-del-dialog">
      <div className="stack rt-dialog">
        <p className="small">{text}</p>
        <div className="rt-dialog-foot">
          <RtButton type="button" onClick={onClose} disabled={busy}>
            Отмена
          </RtButton>
          <RtButton
            type="button"
            className="danger"
            data-testid={confirmTestId}
            disabled={busy}
            onClick={onConfirm}
          >
            <RtIconByName name="trash-2" />
            {confirmLabel}
          </RtButton>
        </div>
      </div>
    </RtDialog>
  );
}