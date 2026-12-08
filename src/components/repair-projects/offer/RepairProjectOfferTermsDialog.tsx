"use client";

import { RtButton } from "@/components/repair-projects/RtButton";
import { RtDialog } from "@/components/repair-projects/RtDialog";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RtNote } from "@/components/repair-projects/RtNote";
import type { RepairProjectOfferSheet } from "@/lib/repair-projects/offer-types";

type Props = {
  open: boolean;
  sheet: RepairProjectOfferSheet | null;
  partnerPageLabel: string;
  onClose: () => void;
};

export function RepairProjectOfferTermsDialog({ open, sheet, partnerPageLabel, onClose }: Props) {
  const sections = sheet?.offerTermsSections ?? [];
  const footer = sheet?.offerTermsFooter ?? "";

  return (
    <RtDialog
      open={open}
      title="Условия коммерческого предложения"
      onClose={onClose}
      testId="rt-offer-terms-dialog"
    >
      <div className="stack rt-dialog">
        <ol>
          {sections.map((s) => (
            <li key={s.title}>
              <b>{s.title}.</b> <span>{s.body}</span>
            </li>
          ))}
        </ol>
        {footer ? <small>{footer}</small> : null}
        <RtNote>
          <RtIconByName name="info" />
          <span>
            Заказчик открывает этот текст по ссылке «Подробнее» на листе и на странице специалиста в
            RemCard: {partnerPageLabel}.
          </span>
        </RtNote>
        <div className="rt-dialog-foot">
          <RtButton type="button" variant="primary" onClick={onClose}>
            Понятно
          </RtButton>
        </div>
      </div>
    </RtDialog>
  );
}