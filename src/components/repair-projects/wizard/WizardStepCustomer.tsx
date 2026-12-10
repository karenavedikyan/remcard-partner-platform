"use client";

import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName, RtIconInfo } from "@/components/repair-projects/RepairProjectIcons";
import { RtNote } from "@/components/repair-projects/RtNote";
import { RtRadio, RtChoice } from "@/components/repair-projects/RtChoice";
import { RtField, RtInput } from "@/components/repair-projects/RtField";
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
  clients: WizardClientOption[];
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
  /** На экране добавления заказчика к существующему проекту — без «Добавлю позже». */
  hideLaterMode?: boolean;
};

export function WizardStepCustomer({
  calc,
  obj,
  estimate,
  custMode,
  custKind,
  clientAppealId,
  clients,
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
}: Props) {
  const placeLabel = estimate.placeLabel || displayCityLabel(obj, calc.cities);
  const durationHint =
    estimate.summary?.durationLabel ?? durationRange(estimate.dmin, estimate.dmax);
  const modes: Array<[WizardCustomerMode, string]> = [
    ["existing", "Из моих клиентов"],
    ["new", "Новый заказчик"],
    ...(hideLaterMode ? [] : ([["later", "Добавлю позже"]] as Array<[WizardCustomerMode, string]>)),
  ];

  return (
    <>
      <div className="tabs proc-tabs rt-seg rt-cust-tabs">
        {modes.map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={custMode === key ? "selected" : ""}
            onClick={() => onCustMode(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {custMode === "existing" ? (
        <div className="rt-form rt-form--one">
          <RtField label="Клиент">
            <select value={clientAppealId} onChange={(e) => onClientAppealId(e.target.value)}>
              {clients.map((c) => (
                <option key={c.appealId} value={c.appealId}>
                  {c.label}
                </option>
              ))}
            </select>
            <small>Из раздела «Клиенты».</small>
          </RtField>
        </div>
      ) : null}

      {custMode === "new" ? (
        <>
          <RtChoice legend="Кто заказчик" columns={3}>
            {(
              [
                ["person", "Один человек", "user-round"],
                ["group", "Несколько человек", "users-round"],
                ["org", "Организация", "building-2"],
              ] as const
            ).map(([key, title, icon]) => (
              <RtRadio
                key={key}
                name="rt-ck"
                value={key}
                checked={custKind === key}
                onChange={() => onCustKind(key)}
                label={
                  <>
                    <RtIconByName name={icon} />
                    <strong>{title}</strong>
                  </>
                }
              />
            ))}
          </RtChoice>
          {custKind === "org" ? (
            <div className="rt-form rt-form--one">
              <RtField label="Название организации">
                <RtInput
                  value={org}
                  placeholder="ООО «Светлый интерьер»"
                  onChange={(e) => onOrg(e.target.value)}
                />
              </RtField>
            </div>
          ) : null}
          <div className="rt-members">
            {members.map((m, n) => (
              <div key={n} className="rt-member">
                <RtField
                  label={
                    custKind === "org"
                      ? "Представитель"
                      : n === 0
                        ? "Имя заказчика"
                        : `Участник ${n + 1}`
                  }
                >
                  <RtInput
                    value={m.name}
                    placeholder="Имя"
                    onChange={(e) =>
                      onMembers(
                        members.map((row, i) =>
                          i === n ? { ...row, name: e.target.value } : row,
                        ),
                      )
                    }
                  />
                </RtField>
                {custKind !== "person" ? (
                  <label className="rt-check">
                    <input
                      type="radio"
                      name="rt-main"
                      checked={m.main}
                      onChange={() =>
                        onMembers(
                          members.map((row, i) => ({ ...row, main: i === n })),
                        )
                      }
                    />
                    <span>Главный</span>
                  </label>
                ) : null}
                {n > 0 ? (
                  <RtButton
                    type="button"
                    variant="icon"
                    aria-label="Убрать участника"
                    onClick={() => onMembers(members.filter((_, i) => i !== n))}
                  >
                    <RtIconByName name="x" />
                  </RtButton>
                ) : null}
              </div>
            ))}
          </div>
          {custKind !== "person" ? (
            <MemberAddBlock members={members} onMembers={onMembers} />
          ) : null}
          <RtNote>
            После создания вы получите ссылку-приглашение. Заказчик откроет её и увидит проект у
            себя на remcard.ru в разделе «Мой ремонт».
          </RtNote>
        </>
      ) : null}

      {custMode === "later" ? (
        <RtNote>
          Проект можно создать без заказчика: расчёт по объекту уже готов, этапы выбраны. Заказчика
          добавите позже на вкладке «Команда».
        </RtNote>
      ) : null}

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

function MemberAddBlock({
  members,
  onMembers,
}: {
  members: WizardMember[];
  onMembers: (members: WizardMember[]) => void;
}) {
  return (
    <div>
      <RtButton type="button" onClick={() => onMembers([...members, { name: "", main: false }])}>
        <RtIconByName name="user-plus" /> Добавить участника
      </RtButton>
      <RtNote>
        Сторона заказчика одна. Проект видят все её участники. Сметы и этапы принимает главный
        заказчик.
      </RtNote>
    </div>
  );
}