"use client";

import { RtButton } from "@/components/repair-projects/RtButton";
import { RtDialog } from "@/components/repair-projects/RtDialog";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";

type Props = {
  open: boolean;
  name: string;
  partsLine: string;
  /** true — сразу после поручения; false — кнопка «Ссылка» в команде. */
  justAssigned?: boolean;
  onClose: () => void;
};

export function WizardTeamLinkPreviewDialog({
  open,
  name,
  partsLine,
  justAssigned = false,
  onClose,
}: Props) {
  const noteLead = justAssigned ? "Поручено:" : "Поручение:";
  return (
    <RtDialog open={open} title={`Ссылка для мастера: ${name}`} onClose={onClose} testId="role-dialog">
      <div className="stack rt-dialog" data-testid="rt-wiz-link-dialog">
        <div className="notice rt-note">
          <RtIconByName name="circle-check" />
          <span>
            <b>{noteLead}</b> {partsLine}.
          </span>
        </div>
        <small>
          Мастер откроет ссылку без регистрации и увидит только свои задачи. Ссылку можно будет
          скопировать после создания проекта.
        </small>
        <div className="rt-dialog-foot">
          <span />
          <RtButton type="button" variant="primary" data-testid="rt-wiz-link-done" onClick={onClose}>
            Готово
          </RtButton>
        </div>
      </div>
    </RtDialog>
  );
}