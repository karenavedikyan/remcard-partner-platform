"use client";

import { RtButton } from "@/components/repair-projects/RtButton";
import { RtDialog } from "@/components/repair-projects/RtDialog";
import { RtPill } from "@/components/repair-projects/RtPill";
import { RepairProjectLinkShareBlock } from "@/components/repair-projects/shared/RepairProjectLinkShareBlock";
import { memberInitials } from "@/lib/repair-projects/team-logic";
import {
  formatHandoutPartsLine,
  handoutDialogTitle,
} from "@/lib/repair-projects/wizard-assignment-logic";
import type {
  RepairNavigatorRef,
  RepairProjectCreateHandoutRow,
} from "@/lib/repair-projects/wizard-types";

type Props = {
  open: boolean;
  handout: RepairProjectCreateHandoutRow[];
  navigator: RepairNavigatorRef;
  onDone: () => void;
};

export function WizardHandoutDialog({ open, handout, navigator, onDone }: Props) {
  const hasLinks = handout.some((m) => m.kind === "link" && m.workerUrl);
  return (
    <RtDialog open={open} title={handoutDialogTitle(handout)} onClose={onDone} testId="role-dialog">
      <div className="stack rt-dialog rt-handout" data-testid="rt-handout">
        {handout.map((m, k) => {
          const partLine = formatHandoutPartsLine(m.parts, navigator);
          const isLink = m.kind === "link" && m.workerUrl;
          return (
            <div key={m.memberId || k} className="rt-handout-row" data-testid="rt-handout-row">
              <div className="rt-wteam-row is-on">
                <span className="rt-ava">{memberInitials(m.name)}</span>
                <div className="rt-row-main">
                  <strong>{m.name}</strong>
                  <small className="rt-wteam-parts">{partLine}</small>
                </div>
                {isLink ? null : <RtPill tone="good">Поручение в кабинете</RtPill>}
              </div>
              {isLink && m.workerUrl ? (
                <RepairProjectLinkShareBlock
                  publicUrl={m.workerUrl}
                  inputId={`rt-wl-${k}`}
                  testIdCopy={`rt-wl-${k}-copy`}
                  copyWithIcon
                  messengerShareText="Ваши задачи по ремонту"
                  mailSubject="Ссылка для мастера"
                  mailBodyIntro="Откройте ссылку, чтобы увидеть свои задачи:"
                />
              ) : null}
            </div>
          );
        })}
        <small>
          {hasLinks
            ? "По ссылке мастер увидит только свои задачи — без регистрации. "
            : ""}
          Поручения и ссылки всегда есть в проекте: вкладка «Команда».
        </small>
        <div className="rt-dialog-foot">
          <span />
          <RtButton type="button" variant="primary" data-testid="rt-handout-done" onClick={onDone}>
            Готово
          </RtButton>
        </div>
      </div>
    </RtDialog>
  );
}