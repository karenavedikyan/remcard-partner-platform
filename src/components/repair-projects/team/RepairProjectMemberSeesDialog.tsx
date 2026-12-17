"use client";

import { FormEvent, useEffect, useState } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtDialog } from "@/components/repair-projects/RtDialog";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RepairProjectSeesFieldset } from "@/components/repair-projects/team/RepairProjectSeesFieldset";
import { seesOfMember } from "@/lib/repair-projects/sees-logic";
import type { RepairProjectMemberSees, RepairProjectTeamMemberRow } from "@/lib/repair-projects/team-types";

export type RepairProjectMemberSeesDialogProps = {
  open: boolean;
  member: RepairProjectTeamMemberRow | null;
  busy?: boolean;
  onClose: () => void;
  onSave: (memberId: string, sees: RepairProjectMemberSees) => Promise<void>;
};

export function RepairProjectMemberSeesDialog({
  open,
  member,
  busy,
  onClose,
  onSave,
}: RepairProjectMemberSeesDialogProps) {
  const [sees, setSees] = useState<RepairProjectMemberSees>({ customer: true, amount: true });

  useEffect(() => {
    if (!open || !member) return;
    setSees(seesOfMember(member));
  }, [open, member]);

  if (!member) return null;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    await onSave(member.id, sees);
  };

  const linkNote = member.access === "by_link";

  return (
    <RtDialog open={open} title={`Доступ: ${member.name}`} onClose={onClose} busy={busy}>
      <form
        className="stack rt-dialog rt-assign"
        data-testid="rt-sees-form"
        onSubmit={submit}
      >
        <RepairProjectSeesFieldset value={sees} onChange={setSees} />
        <p className="rt-assign-note">
          <RtIconByName name="lock" />
          <span>
            Действует только в этом проекте
            {linkNote ? ", в том числе на странице по ссылке" : ""}.
          </span>
        </p>
        <div className="rt-dialog-foot">
          <RtButton type="button" variant="ghost" onClick={onClose} disabled={busy}>
            Отмена
          </RtButton>
          <RtButton type="submit" variant="primary" data-testid="rt-sees-save" disabled={busy}>
            Сохранить
          </RtButton>
        </div>
      </form>
    </RtDialog>
  );
}