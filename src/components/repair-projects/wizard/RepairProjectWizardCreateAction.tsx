"use client";

import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
type SharedProps = {
  creating: boolean;
  disabled?: boolean;
  onCreate: (destination: import("@/lib/repair-projects/wizard-create-flow").WizardCreateDestination) => void;
};

type OfferCardProps = {
  creating: boolean;
  disabled?: boolean;
  onOpenOfferWho: () => void;
};

/** Блок КП в rt-total-bar на шаге «Стоимость» — разметка как в прототипе partner/routes.js. */
export function RepairProjectWizardOfferCard({ creating, disabled, onOpenOfferWho }: OfferCardProps) {
  return (
    <div className="rt-total-kp" data-testid="rt-offer-card">
      <small>Коммерческое предложение — лист с вашим логотипом, стоимостью и этапами</small>
      <RtButton
        type="button"
        variant="primary"
        data-testid="rt-offer-open"
        disabled={creating || disabled}
        onClick={onOpenOfferWho}
      >
        <RtIconByName name="file-plus-2" />
        {creating ? "Создаём…" : "Сформировать КП"}
      </RtButton>
    </div>
  );
}

/** Кнопка «Создать проект» на последнем шаге — тот же create flow, другое назначение. */
export function RepairProjectWizardCreateProjectButton({
  creating,
  disabled,
  onCreate,
}: SharedProps & { worksEmpty?: boolean }) {
  return (
    <RtButton
      type="button"
      variant="primary"
      data-testid="rt-wiz-create"
      disabled={creating || disabled}
      onClick={() => onCreate("project")}
    >
      {creating ? "Создаём…" : "Создать проект"}
    </RtButton>
  );
}