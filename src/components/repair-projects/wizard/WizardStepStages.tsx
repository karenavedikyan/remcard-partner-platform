"use client";

import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RtNote } from "@/components/repair-projects/RtNote";
import { RtRadio, RtChoice } from "@/components/repair-projects/RtChoice";
import { RtField } from "@/components/repair-projects/RtField";
import { sumPickedStageTotals } from "@/lib/repair-projects/wizard-mapper";
import { daysRu, durationRange, moneyShort } from "@/lib/repair-projects/format";
import type {
  CalculatorObjectAnswers,
  RepairCalculatorRef,
  RepairEstimateResponse,
  RepairNavigatorRef,
  RepairProjectScope,
} from "@/lib/repair-projects/wizard-types";

type Props = {
  calc: RepairCalculatorRef;
  navigator: RepairNavigatorRef;
  obj: CalculatorObjectAnswers;
  estimate: RepairEstimateResponse;
  scope: RepairProjectScope;
  kind: string;
  works: Set<string>;
  stages: RepairNavigatorRef["stages"];
  onEditAnswers: () => void;
  onScopeChange: (scope: RepairProjectScope) => void;
  onKindChange: (kind: string) => void;
  onToggleWork: (workId: string) => void;
};

export function WizardStepStages({
  calc,
  navigator,
  obj,
  estimate,
  scope,
  kind,
  works,
  stages,
  onEditAnswers,
  onScopeChange,
  onKindChange,
  onToggleWork,
}: Props) {
  const planBars = estimate.planBars ?? [];
  const barById = new Map(planBars.map((b) => [b.id, b]));
  const estAll = estimate.displayTotal;
  const mine = stages.filter((st) => st.works.some((w) => works.has(w.id)));
  const mineSum = sumPickedStageTotals(planBars, stages, works);
  const changed = estimate.planTouched;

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
                <small>Отвечаю за отдельные работы: например, электрику или двери.</small>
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
        <div className="rt-stagepick">
          {stages.map((st) => {
            const selected = st.works.filter((w) => works.has(w.id)).length;
            const bar = barById.get(st.id);
            return (
              <div key={st.id} className={`rt-stagepick-row ${selected ? "is-on" : ""}`}>
                <div className="rt-stagepick-name">
                  <span className="rt-ico">
                    <RtIconByName name={st.icon} />
                  </span>
                  <div>
                    <strong>{st.title}</strong>
                    <small>
                      {selected
                        ? `Мои работы: ${selected} из ${st.works.length}`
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
                  {st.works.map((w) => (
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
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <p className="rt-picked" data-testid="rt-wiz-picked">
        <RtIconByName name="sigma" />
        <span>
          {scope === "whole" && mine.length === stages.length ? (
            <>
              Все {stages.length} этапов проекта ваши. По расчёту:{" "}
              <strong>{moneyShort(estAll)}</strong>.
            </>
          ) : (
            <>
              Этапов с вашими работами: {mine.length} из {stages.length}.
              {mineSum > 0 ? (
                <>
                  {" "}
                  По расчёту эти этапы целиком: <strong>≈ {moneyShort(mineSum)}</strong> из{" "}
                  {moneyShort(estAll)}.
                </>
              ) : null}
            </>
          )}{" "}
          Суммы по этапам — ориентир; точную сумму дадут калькуляторы работ.
        </span>
      </p>

      <p className="muted rt-stage-hint">
        Подэтапы навигатора по вашим работам станут задачами этапов.
      </p>
      <p className="muted rt-stage-hint">В любом калькуляторе можно включить «Свой расчёт».</p>

      <RtNote>
        <RtIconByName name="calculator" /> — для работы есть калькулятор: площадь, комнаты и город
        подставятся из ваших ответов. Где калькулятора нет, смету можно внести вручную.
      </RtNote>
    </>
  );
}