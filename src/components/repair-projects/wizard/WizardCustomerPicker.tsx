"use client";

import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RtNote } from "@/components/repair-projects/RtNote";
import { RtRadio, RtChoice } from "@/components/repair-projects/RtChoice";
import { RtField, RtInput } from "@/components/repair-projects/RtField";
import type {
  WizardClientOption,
  WizardCustomerKind,
  WizardCustomerMode,
  WizardMember,
} from "@/lib/repair-projects/wizard-types";

export type WizardCustomerPickerProps = {
  custMode: WizardCustomerMode;
  custKind: WizardCustomerKind;
  clientAppealId: string;
  clients: WizardClientOption[];
  members: WizardMember[];
  org: string;
  onCustMode: (mode: WizardCustomerMode) => void;
  onCustKind: (kind: WizardCustomerKind) => void;
  onClientAppealId: (id: string) => void;
  onMembers: (members: WizardMember[]) => void;
  onOrg: (org: string) => void;
  hideLaterMode?: boolean;
  /** Подпись режима «later» (на экране КП черновика — «Без имени»). */
  laterModeLabel?: string;
  /** Экран КП: не выбирать первого клиента по умолчанию в списке. */
  requireExplicitClient?: boolean;
  /** Экран КП черновика: без подсказок шага мастера (приглашение, «Команда»). */
  hideMasterHints?: boolean;
};

export function WizardCustomerPicker({
  custMode,
  custKind,
  clientAppealId,
  clients,
  members,
  org,
  onCustMode,
  onCustKind,
  onClientAppealId,
  onMembers,
  onOrg,
  hideLaterMode,
  laterModeLabel = "Добавлю позже",
  requireExplicitClient,
  hideMasterHints,
}: WizardCustomerPickerProps) {
  const modes: Array<[WizardCustomerMode, string]> = [
    ["existing", "Из моих клиентов"],
    ["new", "Новый заказчик"],
    ...(hideLaterMode ? [] : ([["later", laterModeLabel]] as Array<[WizardCustomerMode, string]>)),
  ];

  return (
    <>
      <div className="tabs proc-tabs rt-seg rt-cust-tabs">
        {modes.map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={custMode === key ? "selected" : ""}
            data-testid={`rt-cust-mode-${key}`}
            onClick={() => onCustMode(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {custMode === "existing" ? (
        <div className="rt-form rt-form--one">
          <RtField label="Клиент">
            <select
              value={clientAppealId}
              data-testid="rt-cust-existing"
              onChange={(e) => onClientAppealId(e.target.value)}
            >
              {requireExplicitClient ? <option value="">Выберите клиента</option> : null}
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
                    data-testid={n === 0 ? "rt-cust-member-0" : undefined}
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
                        onMembers(members.map((row, i) => ({ ...row, main: i === n })))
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
          {hideMasterHints ? null : (
            <RtNote data-testid="rt-cust-hint-new">
              После создания вы получите ссылку-приглашение. Заказчик откроет её и увидит проект у
              себя на remcard.ru в разделе «Мой ремонт».
            </RtNote>
          )}
        </>
      ) : null}

      {custMode === "later" && !hideMasterHints ? (
        <RtNote data-testid="rt-cust-hint-later">
          Проект можно создать без заказчика: расчёт по объекту уже готов, этапы выбраны. Заказчика
          добавите позже на вкладке «Команда».
        </RtNote>
      ) : null}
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