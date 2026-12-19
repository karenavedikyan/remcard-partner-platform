"use client";

import { RtIconInfo } from "@/components/repair-projects/RepairProjectIcons";
import { RtField, RtInput } from "@/components/repair-projects/RtField";
import { WizardCustomerPicker } from "@/components/repair-projects/wizard/WizardCustomerPicker";
import type { WizardCliPreview } from "@/components/repair-projects/wizard/WizardCliPicker";
import { displayCityLabel } from "@/lib/repair-projects/wizard-mapper";
import { durationRange } from "@/lib/repair-projects/format";
import type {
  CalculatorObjectAnswers,
  RepairCalculatorRef,
  RepairEstimateResponse,
  WizardClientOption,
  WizardCustomerKind,
  WizardCustomerMode,
  WizardMember,
} from "@/lib/repair-projects/wizard-types";

type Props = {
  calc: RepairCalculatorRef;
  obj: CalculatorObjectAnswers;
  estimate: RepairEstimateResponse;
  custMode: WizardCustomerMode;
  custKind: WizardCustomerKind;
  clientAppealId: string;
  members: WizardMember[];
  org: string;
  address: string;
  start: string;
  finish: string;
  onCustMode: (mode: WizardCustomerMode) => void;
  onCustKind: (kind: WizardCustomerKind) => void;
  onClientAppealId: (id: string) => void;
  onMembers: (members: WizardMember[]) => void;
  onOrg: (org: string) => void;
  onAddress: (value: string) => void;
  onStart: (value: string) => void;
  onFinish: (value: string) => void;
  hideLaterMode?: boolean;
  onActiveClientsChange?: (clients: WizardClientOption[]) => void;
  cliPreview?: WizardCliPreview;
};

export function WizardStepCustomer({
  calc,
  obj,
  estimate,
  custMode,
  custKind,
  clientAppealId,
  members,
  org,
  address,
  start,
  finish,
  onCustMode,
  onCustKind,
  onClientAppealId,
  onMembers,
  onOrg,
  onAddress,
  onStart,
  onFinish,
  hideLaterMode,
  onActiveClientsChange,
  cliPreview,
}: Props) {
  const placeLabel = estimate.placeLabel || displayCityLabel(obj, calc.cities);
  const durationHint =
    estimate.summary?.durationLabel ?? durationRange(estimate.dmin, estimate.dmax);

  return (
    <>
      <WizardCustomerPicker
        custMode={custMode}
        custKind={custKind}
        clientAppealId={clientAppealId}
        members={members}
        org={org}
        hideLaterMode={hideLaterMode}
        onCustMode={onCustMode}
        onCustKind={onCustKind}
        onClientAppealId={onClientAppealId}
        onMembers={onMembers}
        onOrg={onOrg}
        onActiveClientsChange={onActiveClientsChange}
        cliPreview={cliPreview}
      />

      <div className="rt-block rt-block--line">
        <p className="rt-label">Адрес и сроки</p>
        <div className="rt-form rt-form--addr">
          <RtField
            label={`Адрес объекта · ${placeLabel}`}
            hint="Можно добавить позже. Вы вносите адрес сами. Его увидят заказчик и специалисты, которым вы поручите этапы. Больше никто."
          >
            <RtInput
              value={address}
              placeholder="Улица, дом, квартира"
              onChange={(e) => onAddress(e.target.value)}
            />
          </RtField>
          <RtField label="Начало работ">
            <RtInput type="date" value={start} onChange={(e) => onStart(e.target.value)} />
          </RtField>
          <label className="field rt-tipfield" data-testid="rt-finish-field">
            <span className="rt-tipfield-label">
              Сдача объекта
              <span className="rt-tip-ico" tabIndex={0}>
                <RtIconInfo />
              </span>
            </span>
            <RtInput type="date" value={finish} onChange={(e) => onFinish(e.target.value)} />
            <span className="rt-tip" role="tooltip">
              По расчёту работы займут {durationHint}. Дату можно поправить.
            </span>
          </label>
        </div>
      </div>
    </>
  );
}