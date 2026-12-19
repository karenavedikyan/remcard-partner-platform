"use client";

import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { WizardCustomerPicker } from "@/components/repair-projects/wizard/WizardCustomerPicker";
import type { WizardCliPreview } from "@/components/repair-projects/wizard/WizardCliPicker";
import type {
  WizardClientOption,
  WizardCustomerKind,
  WizardCustomerMode,
  WizardMember,
} from "@/lib/repair-projects/wizard-types";

type Props = {
  custMode: WizardCustomerMode;
  custKind: WizardCustomerKind;
  clientAppealId: string;
  members: WizardMember[];
  org: string;
  error: string;
  creating: boolean;
  onCustMode: (mode: WizardCustomerMode) => void;
  onCustKind: (kind: WizardCustomerKind) => void;
  onClientAppealId: (id: string) => void;
  onMembers: (members: WizardMember[]) => void;
  onOrg: (org: string) => void;
  onBackToPlan: () => void;
  onConfirmOffer: () => void;
  onActiveClientsChange?: (clients: WizardClientOption[]) => void;
  cliPreview?: WizardCliPreview;
};

export function WizardStepOfferWho({
  custMode,
  custKind,
  clientAppealId,
  members,
  org,
  error,
  creating,
  onCustMode,
  onCustKind,
  onClientAppealId,
  onMembers,
  onOrg,
  onBackToPlan,
  onConfirmOffer,
  onActiveClientsChange,
  cliPreview,
}: Props) {
  return (
    <div className="stack rt-offer-who" data-testid="rt-offer-who">
      <button
        type="button"
        className="linkbtn rt-back"
        data-testid="rt-offer-who-plan"
        onClick={onBackToPlan}
      >
        <RtIconByName name="arrow-left" />
        Расчёт
      </button>
      <div className="rt-offer-who-head">
        <h3 tabIndex={-1}>Для какого заказчика КП?</h3>
        <p className="small">
          Имя заказчика будет на листе предложения. КП сохранится в черновике проекта — заказчика
          можно сменить на шаге «Заказчик».
        </p>
      </div>
      <WizardCustomerPicker
        custMode={custMode}
        custKind={custKind}
        clientAppealId={clientAppealId}
        members={members}
        org={org}
        requireExplicitClient
        onCustMode={onCustMode}
        onCustKind={onCustKind}
        onClientAppealId={onClientAppealId}
        onMembers={onMembers}
        onOrg={onOrg}
        onActiveClientsChange={onActiveClientsChange}
        cliPreview={cliPreview}
      />
      {error ? (
        <p className="field-error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="rt-wizard-foot">
        <RtButton type="button" onClick={onBackToPlan}>
          Назад
        </RtButton>
        <RtButton
          type="button"
          variant="primary"
          data-testid="rt-offer-who-go"
          disabled={creating}
          onClick={onConfirmOffer}
        >
          <RtIconByName name="file-plus-2" />
          {creating ? "Создаём…" : "Сформировать КП"}
        </RtButton>
      </div>
    </div>
  );
}