"use client";

import { RtButton } from "@/components/repair-projects/RtButton";
import { RtDialog } from "@/components/repair-projects/RtDialog";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RepairProjectLinkShareBlock } from "@/components/repair-projects/shared/RepairProjectLinkShareBlock";

type Props = {
  open: boolean;
  name: string;
  partsLine: string;
  publicUrl: string;
  /** true — сразу после поручения; false — кнопка «Ссылка» в команде. */
  justAssigned?: boolean;
  layoutInline?: boolean;
  onClose: () => void;
};

export function WizardTeamLinkPreviewDialog({
  open,
  name,
  partsLine,
  publicUrl,
  justAssigned = false,
  layoutInline = false,
  onClose,
}: Props) {
  const noteLead = justAssigned ? "Поручено:" : "Поручение:";
  return (
    <RtDialog
      open={open}
      title={`Ссылка для мастера: ${name}`}
      onClose={onClose}
      testId="role-dialog"
      layoutInline={layoutInline}
    >
      <div className="stack rt-dialog" data-testid="rt-wiz-link-dialog">
        <div className="notice rt-note">
          <RtIconByName name="circle-check" />
          <span>
            <b>{noteLead}</b> {partsLine}.
          </span>
        </div>
        <RepairProjectLinkShareBlock
          publicUrl={publicUrl}
          testIdCopy="rt-wiz-link-copy"
          copyWithIcon
          showMail={false}
          messengerShareText="Ваши задачи по ремонту"
          mailSubject="Ссылка для мастера"
          mailBodyIntro="Откройте ссылку, чтобы увидеть свои задачи:"
        />
        <small>
          Мастер откроет ссылку без регистрации и увидит только свои задачи. Задачи появятся у него,
          когда вы создадите проект. Черновик сохранён в «Проектах».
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