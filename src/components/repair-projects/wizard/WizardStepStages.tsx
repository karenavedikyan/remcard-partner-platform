"use client";

import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RtNote } from "@/components/repair-projects/RtNote";
import { RtRadio, RtChoice } from "@/components/repair-projects/RtChoice";
import { RtField } from "@/components/repair-projects/RtField";
import { RtButton } from "@/components/repair-projects/RtButton";
import { memberInitials } from "@/lib/repair-projects/team-logic";
import {
  stageWhoButtonMeta,
  whoSubLabel,
  wizDelegatedStageCount,
  wizPartsForPerson,
  wizPeopleFromAssignees,
  assigneeDisplayName,
  wizWhoKeyForWork,
  WIZARD_LEAD_KEY,
  type WizardTeamPerson,
} from "@/lib/repair-projects/wizard-assignment-logic";
import { personKeyFromLinkDisplayName } from "@/lib/repair-projects/wizard-worker-link-logic";
import { sumPickedStageTotals } from "@/lib/repair-projects/wizard-mapper";
import { daysRu, durationRange, moneyShort } from "@/lib/repair-projects/format";
import type {
  CalculatorObjectAnswers,
  RepairCalculatorRef,
  RepairEstimateResponse,
  RepairNavigatorRef,
  RepairProjectScope,
  WizardWorkAssignee,
} from "@/lib/repair-projects/wizard-types";

type Props = {
  calc: RepairCalculatorRef;
  navigator: RepairNavigatorRef;
  obj: CalculatorObjectAnswers;
  estimate: RepairEstimateResponse;
  scope: RepairProjectScope;
  kind: string;
  works: Set<string>;
  workAssignees: Record<string, WizardWorkAssignee>;
  stages: RepairNavigatorRef["stages"];
  onEditAnswers: () => void;
  onScopeChange: (scope: RepairProjectScope) => void;
  onKindChange: (kind: string) => void;
  onToggleWork: (workId: string) => void;
  onOpenWhoForStage: (stageId: string) => void;
  onOpenWhoForPerson: (person: WizardTeamPerson | "new-link") => void;
  onOpenTeamLink: (name: string, partsLine: string) => void;
  workerLinkLoadingKey?: string | null;
};

export function WizardStepStages({
  calc,
  navigator,
  obj,
  estimate,
  scope,
  kind,
  works,
  workAssignees,
  stages,
  onEditAnswers,
  onScopeChange,
  onKindChange,
  onToggleWork,
  onOpenWhoForStage,
  onOpenWhoForPerson,
  onOpenTeamLink,
  workerLinkLoadingKey = null,
}: Props) {
  const planBars = estimate.planBars ?? [];
  const barById = new Map(planBars.map((b) => [b.id, b]));
  const estAll = estimate.displayTotal;
  const mine = stages.filter((st) => st.works.some((w) => works.has(w.id)));
  const mineSum = sumPickedStageTotals(planBars, stages, works);
  const changed = estimate.planTouched;
  const people = wizPeopleFromAssignees(workAssignees);
  const given = wizDelegatedStageCount(stages, works, workAssignees);
  const whole = scope === "whole";

  return (
    <>
      <div className="rt-est" data-testid="rt-wiz-est">
        <div>
          <small>
            {changed
              ? "Расчёт по объекту — калькулятор «Весь ремонт» с вашими правками"
              : "Расчёт по объекту — как в калькуляторе «Весь ремонт»"}
          </small>
          <strong>
            {changed
              ? moneyShort(estAll)
              : `${moneyShort(estimate.min)} – ${moneyShort(estimate.max)}`}
          </strong>
          <span>
            {estimate.objectSummary} · срок{" "}
            {estimate.summary?.durationLabel ?? durationRange(estimate.dmin, estimate.dmax)}
          </span>
        </div>
        <button type="button" className="btn rt-btn-sm" onClick={onEditAnswers}>
          <RtIconByName name="pencil" /> Изменить ответы
        </button>
      </div>

      <div className="rt-block">
        <p className="rt-label" id="rt-scope-label">
          Что вы берёте на себя
        </p>
        <RtChoice aria-labelledby="rt-scope-label">
          <RtRadio
            name="rt-scope"
            value="whole"
            checked={scope === "whole"}
            onChange={() => onScopeChange("whole")}
            label={
              <>
                <strong>Весь ремонт</strong>
                <small>Веду проект от старта до финиша и поручаю этапы своей команде.</small>
              </>
            }
          />
          <RtRadio
            name="rt-scope"
            value="part"
            checked={scope === "part"}
            onChange={() => onScopeChange("part")}
            label={
              <>
                <strong>Только свою часть</strong>
                <small>Отвечаю за отдельные работы: например, электрику или двери. Их тоже можно поручить.</small>
              </>
            }
          />
        </RtChoice>
      </div>

      <div className="rt-form rt-form--one">
        <RtField label="Специализация">
          <select value={kind} onChange={(e) => onKindChange(e.target.value)}>
            {Object.entries(calc.kinds).map(([key, v]) => (
              <option key={key} value={key}>
                {v.label}
              </option>
            ))}
          </select>
          <small>Отметьте или снимите работы — список можно менять и после создания.</small>
        </RtField>
      </div>

      <div className="rt-block">
        <p className="rt-label">План по этапам — тот же путь, что в навигаторе на сайте</p>
        <p className="rt-wteam-hint" data-testid="rt-wiz-who-hint">
          <RtIconByName name="users-round" />
          <span>
            Делаете сами — ничего не меняйте. Чтобы поручить этап сотруднику или внешнему мастеру,
            нажмите «Кто делает».
          </span>
        </p>
        <div className="rt-stagepick">
          {stages.map((st) => {
            const selected = st.works.filter((w) => works.has(w.id)).length;
            const pickedIds = st.works.filter((w) => works.has(w.id)).map((w) => w.id);
            const bar = barById.get(st.id);
            const whoMeta = stageWhoButtonMeta(pickedIds, workAssignees);
            return (
              <div
                key={st.id}
                className={`rt-stagepick-row ${selected ? "is-on" : ""}${selected ? " has-who" : ""}`}
              >
                <div className="rt-stagepick-name">
                  <span className="rt-ico">
                    <RtIconByName name={st.icon} />
                  </span>
                  <div>
                    <strong>{st.title}</strong>
                    <small>
                      {selected
                        ? `${whole ? "Работ" : "Мои работы"}: ${selected} из ${st.works.length}`
                        : whole
                          ? "Не входит в проект"
                          : "Не моя часть"}
                    </small>
                    {bar ? (
                      <small className="rt-stagepick-plan">
                        {bar.total ? `≈ ${moneyShort(bar.total)} · ` : ""}
                        {daysRu(bar.days)}
                      </small>
                    ) : null}
                  </div>
                </div>
                <div className="rt-works">
                  {st.works.map((w) => {
                    const whoKey = wizWhoKeyForWork(w.id, workAssignees);
                    const delegated = works.has(w.id) && whoKey !== WIZARD_LEAD_KEY;
                    const whoName = workAssignees[w.id]
                      ? assigneeDisplayName(workAssignees[w.id]!)
                      : "";
                    return (
                      <label key={w.id} className={`rt-work ${works.has(w.id) ? "is-on" : ""}`}>
                        <input
                          type="checkbox"
                          checked={works.has(w.id)}
                          onChange={() => onToggleWork(w.id)}
                          data-rt-work={w.id}
                        />
                        <span>
                          {w.name}
                          {w.calc.length ? (
                            <em title="Есть калькулятор">
                              <RtIconByName name="calculator" />
                            </em>
                          ) : null}
                          {delegated ? (
                            <i className="rt-work-who" title={whoName}>
                              {memberInitials(whoName)}
                            </i>
                          ) : null}
                        </span>
                      </label>
                    );
                  })}
                </div>
                {selected ? (
                  <button
                    type="button"
                    className={`rt-stagewho ${whoMeta.isSet ? "is-set" : ""}`}
                    data-testid="rt-wiz-who"
                    aria-label={`Кто делает этап «${st.title}»: ${whoMeta.label}. Изменить`}
                    onClick={() => onOpenWhoForStage(st.id)}
                  >
                    <span className="rt-ava">
                      {whoMeta.avatarKind === "user" ? (
                        <RtIconByName name="user" />
                      ) : whoMeta.avatarKind === "count" ? (
                        whoMeta.avatarText
                      ) : (
                        whoMeta.avatarText
                      )}
                    </span>
                    <span>
                      <small>Кто делает</small>
                      <b>{whoMeta.label}</b>
                    </span>
                    <RtIconByName name="chevron-down" />
                  </button>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      <div className="rt-block rt-wteam" data-testid="rt-wiz-team">
        <p className="rt-label">Команда проекта</p>
        <div className="rt-wteam-list">
          {people.map((m) => {
            const parts = wizPartsForPerson(stages, works, workAssignees, m.key);
            return (
              <div
                key={m.key}
                className={`rt-wteam-row ${parts.length ? "is-on" : ""}`}
                data-testid="rt-wiz-team-row"
              >
                <span className="rt-ava">{memberInitials(m.name)}</span>
                <div className="rt-row-main">
                  <strong>{m.name}</strong>
                  <small>{whoSubLabel(m)}</small>
                  {parts.length ? (
                    <small className="rt-wteam-parts">{parts.join("; ")}</small>
                  ) : null}
                </div>
                {m.kind === "link" && parts.length ? (
                  <RtButton
                    type="button"
                    variant="primary"
                    className="rt-btn-sm"
                    data-testid="rt-wiz-team-link"
                    disabled={workerLinkLoadingKey === personKeyFromLinkDisplayName(m.name)}
                    onClick={() => onOpenTeamLink(m.name, parts.join("; "))}
                  >
                    <RtIconByName name="link" />
                    Ссылка
                  </RtButton>
                ) : null}
                <RtButton
                  type="button"
                  className="rt-btn-sm"
                  data-testid="rt-wiz-team-give"
                  onClick={() => onOpenWhoForPerson(m)}
                >
                  {parts.length ? (
                    "Изменить"
                  ) : (
                    <>
                      <RtIconByName name="user-plus" /> Поручить
                    </>
                  )}
                </RtButton>
              </div>
            );
          })}
          <button
            type="button"
            className="rt-wteam-row rt-wteam-add"
            data-testid="rt-wiz-team-ext"
            onClick={() => onOpenWhoForPerson("new-link")}
          >
            <span className="rt-ava">
              <RtIconByName name="link" />
            </span>
            <span className="rt-row-main">
              <strong>Внешний мастер</strong>
              <small>Не из команды: вы сразу получите ссылку для него</small>
            </span>
            <RtIconByName name="plus" />
          </button>
        </div>
        <small className="rt-wteam-note">
          Сотрудники увидят поручения у себя в кабинете. Внешнему мастеру отправьте ссылку — кнопка
          «Ссылка» рядом с его именем.
        </small>
      </div>

      <p className="rt-picked" data-testid="rt-wiz-picked">
        <RtIconByName name="sigma" />
        <span>
          {scope === "whole" && mine.length === stages.length ? (
            <>
              Все {stages.length} этапов проекта ваши
              {given ? `, команде поручено: ${given}` : ""}. По расчёту:{" "}
              <strong>{moneyShort(estAll)}</strong>.
            </>
          ) : (
            <>
              Этапов с вашими работами: {mine.length} из {stages.length}
              {given ? `, команде поручено: ${given}` : ""}.
              {mineSum > 0 ? (
                <>
                  {" "}
                  По расчёту эти этапы целиком: <strong>≈ {moneyShort(mineSum)}</strong> из{" "}
                  {moneyShort(estAll)}.
                </>
              ) : null}
            </>
          )}{" "}
          Суммы по этапам — ориентир; точную сумму дадут калькуляторы работ. Подэтапы навигатора по
          вашим работам станут задачами этапов.
        </span>
      </p>

      <RtNote>
        <RtIconByName name="calculator" /> — для работы есть калькулятор: площадь, комнаты и город
        подставятся из ваших ответов. Где калькулятора нет, смету можно внести вручную. В любом
        калькуляторе можно включить «Свой расчёт».
      </RtNote>
    </>
  );
}