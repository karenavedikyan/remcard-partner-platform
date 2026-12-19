"use client";

import { useEffect, useMemo, useState } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RtPick } from "@/components/repair-projects/RtPick";
import { RtField, RtInput } from "@/components/repair-projects/RtField";
import {
  CUSTOM_CITY_ID,
  LOCALITY_CAVEAT,
  customDraftFootnote,
  customLineEffectiveSum,
  customLineMode,
  formatCustomDraftM2CalcLine,
  parseCustomDraftAmount,
  questionValid,
  validateCustomDraftForAdd,
  shouldShowWqNextButton,
  validateLocalityName,
  validateLocalityRegion,
  visibleWizardQuestions,
  WIZARD_AREA_CHIPS,
  type WizardObjChangePick,
} from "@/lib/repair-projects/wizard-mapper";
import { formatRub, moneyShort, pctRu } from "@/lib/repair-projects/format";
import type {
  CalculatorObjectAnswers,
  RepairCalculatorRef,
  RepairEstimateResponse,
} from "@/lib/repair-projects/wizard-types";

const ROOM_ICONS: Record<string, string> = {
  bathroom: "bath",
  kitchen: "cooking-pot",
  bedroom: "bed",
  living: "sofa",
  hallway: "door-open",
  balcony: "sun",
  children: "baby",
};

type Props = {
  calc: RepairCalculatorRef;
  obj: CalculatorObjectAnswers;
  qIndex: number;
  estimatePreview: RepairEstimateResponse | null;
  segmentComparison: RepairEstimateResponse | null;
  segmentError?: string;
  wqAutoAfterPick: boolean;
  onObjChange: (
    patch: Partial<CalculatorObjectAnswers>,
    pick?: WizardObjChangePick,
  ) => void;
  onCustomChange: (custom: CalculatorObjectAnswers["custom"]) => void;
  onNext: () => void;
  onPrev: () => void;
  onSkip: () => void;
  onSkipAll: () => void;
};

function titleFor(id: string, obj: CalculatorObjectAnswers): string {
  switch (id) {
    case "type":
      return "Что ремонтируем?";
    case "scope":
      return "Весь объект или одна комната?";
    case "room":
      return "Какую комнату?";
    case "city":
      return "Где объект?";
    case "area":
      return obj.scope === "room" ? "Какая площадь всего объекта?" : "Какая площадь?";
    case "rooms":
      return "Сколько комнат?";
    case "stage":
      return "В каком состоянии сейчас?";
    case "segment":
      return "Какой уровень ремонта?";
    case "style":
      return "Какой стиль нравится?";
    case "options":
      return "Что-то из этого нужно?";
    case "furn":
      return "Мебель считать?";
    case "appl":
      return "А технику?";
    default:
      return "";
  }
}

export function WizardStepQuestions({
  calc,
  obj,
  qIndex,
  estimatePreview,
  segmentComparison,
  segmentError = "",
  wqAutoAfterPick,
  onObjChange,
  onCustomChange,
  onNext,
  onPrev,
  onSkip,
  onSkipAll,
}: Props) {
  const visible = useMemo(() => visibleWizardQuestions(obj), [obj]);
  const q = visible[Math.max(0, Math.min(qIndex, visible.length - 1))];
  const valid = q ? questionValid(q, obj, calc.cities) : false;
  const optional = !!q?.optional;
  const last = !!q?.last;
  const showNext =
    q && shouldShowWqNextButton(q, obj, calc.cities, wqAutoAfterPick);

  const customErr = obj.customDraft.err;
  const [customAddTried, setCustomAddTried] = useState(false);
  useEffect(() => {
    if (q?.id !== "options") setCustomAddTried(false);
  }, [q?.id]);
  const draftMode = obj.customDraft.mode ?? "m2";
  const customM2CalcLine =
    draftMode === "m2" ? formatCustomDraftM2CalcLine(obj.customDraft.perM2, obj.area) : null;
  const showCustomErr =
    Boolean(customErr) &&
    (customAddTried ||
      Boolean(obj.customDraft.label.trim()) ||
      Boolean(obj.customDraft.sum.trim()) ||
      Boolean(obj.customDraft.perM2?.trim()));
  const customOn = obj.custom.filter((c) => c.on);
  const optAll =
    calc.options.every((o) => obj.options.includes(o.id)) && obj.custom.every((c) => c.on);
  const optCount = obj.options.length + customOn.length;

  const localityErr =
    obj.city === CUSTOM_CITY_ID && obj.localityName
      ? !validateLocalityName(obj.localityName).ok
        ? validateLocalityName(obj.localityName).msg
        : !validateLocalityRegion(obj.localityRegion).ok
          ? validateLocalityRegion(obj.localityRegion).msg
          : ""
      : "";

  return (
    <div className="rt-q" data-testid="rt-wq" data-rt-q={q?.id}>
      <div className="rt-q-top">
        <RtButton
          type="button"
          variant="icon"
          aria-label="Назад"
          disabled={qIndex === 0}
          onClick={onPrev}
        >
          <RtIconByName name="arrow-left" />
        </RtButton>
        <div
          className="rt-q-bar"
          role="img"
          aria-label={`Вопрос ${qIndex + 1} из ${visible.length}`}
        >
          <i style={{ width: `${((qIndex + 1) / (visible.length + 1)) * 100}%` }} />
        </div>
      </div>
      <div className="rt-q-body">
        <span className="rt-q-eyebrow" data-testid="rt-wq-count">
          Вопрос {qIndex + 1} из {visible.length}
          {optional ? " · необязательно" : ""}
        </span>
        <h3 className="rt-q-title" tabIndex={-1}>
          {q ? titleFor(q.id, obj) : ""}
        </h3>
        {q?.id === "area" && obj.scope === "full" ? (
          <p className="muted rt-q-hint">Примерно — потом можно уточнить</p>
        ) : null}
        {q?.id === "area" && obj.scope === "room" && obj.roomType ? (
          <p className="muted rt-q-hint">
            Как в калькуляторе на сайте: одну комнату считаем долей от ремонта всего объекта.
          </p>
        ) : null}
        {q?.id === "style" ? (
          <p className="muted rt-q-hint">
            Если заказчик уже определился. Стиль влияет на цену материалов.
          </p>
        ) : null}
        {q?.id === "options" ? (
          <p className="muted rt-q-hint">
            Можно несколько. Если нужного нет в списке — добавьте свой пункт.
          </p>
        ) : null}

        <div className="rt-q-content">
          {q?.id === "type" ? (
            <div className="rt-picks rt-picks--2">
              {calc.objectTypes
                .filter((t) => !t.yard)
                .map((t) => (
                  <RtPick
                    key={t.id}
                    pressed={obj.objectType === t.id}
                    onClick={() => onObjChange({ objectType: t.id })}
                  >
                    <span className="rt-pick-ico">
                      <RtIconByName name={t.icon} />
                    </span>
                    <b>{t.label}</b>
                    <span>{t.desc}</span>
                  </RtPick>
                ))}
            </div>
          ) : null}

          {q?.id === "scope" ? (
            <div className="rt-picks rt-picks--2">
              <RtPick
                className="rt-pick--center"
                pressed={obj.scope === "full"}
                onClick={() => onObjChange({ scope: "full" })}
              >
                <span className="rt-pick-ico">
                  <RtIconByName name="home" />
                </span>
                <b>Весь объект</b>
              </RtPick>
              <RtPick
                className="rt-pick--center"
                pressed={obj.scope === "room"}
                onClick={() => onObjChange({ scope: "room" })}
              >
                <span className="rt-pick-ico">
                  <RtIconByName name="door-open" />
                </span>
                <b>Одну комнату</b>
              </RtPick>
            </div>
          ) : null}

          {q?.id === "room" ? (
            <div className="rt-picks rt-picks--3">
              {calc.rooms.map((r) => (
                <RtPick
                  key={r.id}
                  className="rt-pick--center"
                  pressed={obj.roomType === r.id}
                  onClick={() => onObjChange({ roomType: r.id })}
                >
                  <span className="rt-pick-ico">
                    <RtIconByName name={ROOM_ICONS[r.id] ?? "door-open"} />
                  </span>
                  <b>{r.label}</b>
                </RtPick>
              ))}
            </div>
          ) : null}

          {q?.id === "city" ? (
            <>
              <div className="rt-picks rt-picks--3">
                {calc.cities.map((c) => (
                  <RtPick
                    key={c.id}
                    className="rt-pick--center"
                    pressed={obj.city === c.id}
                    onClick={() =>
                      onObjChange({
                        city: c.id,
                        localityName: "",
                        localityRegion: "",
                      })
                    }
                  >
                    <b>{c.label}</b>
                    {c.cost !== 1 ? <span>{pctRu(c.cost)} к ценам</span> : null}
                  </RtPick>
                ))}
                <RtPick
                  className="rt-pick--center"
                  pressed={obj.city === CUSTOM_CITY_ID}
                  onClick={() => onObjChange({ city: CUSTOM_CITY_ID })}
                >
                  <b>Другой населённый пункт</b>
                  <span>село, посёлок, станица…</span>
                </RtPick>
              </div>
              {obj.city === CUSTOM_CITY_ID ? (
                <div className="rt-locality">
                  <RtField label="Населённый пункт">
                    <RtInput
                      type="text"
                      value={obj.localityName}
                      maxLength={100}
                      placeholder="Например, станица Старощербиновская"
                      autoComplete="off"
                      onChange={(e) => onObjChange({ localityName: e.target.value })}
                    />
                  </RtField>
                  <RtField label="Регион · необязательно">
                    <RtInput
                      type="text"
                      value={obj.localityRegion}
                      maxLength={100}
                      placeholder="Краснодарский край"
                      autoComplete="off"
                      onChange={(e) => onObjChange({ localityRegion: e.target.value })}
                    />
                  </RtField>
                  <p className="small">{LOCALITY_CAVEAT}</p>
                  {localityErr ? (
                    <p className="field-error" role="alert" data-rt-wq-err>
                      {localityErr}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </>
          ) : null}

          {q?.id === "area" ? (
            <>
              <div className="rt-bignum">
                <RtInput
                  type="number"
                  inputMode="decimal"
                  min={10}
                  step={1}
                  value={obj.area || ""}
                  placeholder="64"
                  aria-label="Площадь, м²"
                  onChange={(e) =>
                    onObjChange({ area: Number(e.target.value) || 0 }, { kind: "area-input" })
                  }
                />
                <span>м²</span>
              </div>
              <div className="rt-qchips">
                {WIZARD_AREA_CHIPS.map((a) => (
                  <button
                    key={a}
                    type="button"
                    className="rt-chip"
                    aria-pressed={obj.area === a}
                    onClick={() => onObjChange({ area: a }, { kind: "area-chip", value: a })}
                  >
                    {a}
                  </button>
                ))}
              </div>
            </>
          ) : null}

          {q?.id === "rooms" ? (
            <>
              <div className="rt-picks rt-picks--5 rt-picks--num">
                {[1, 2, 3, 4, 5].map((n) => (
                  <RtPick
                    key={n}
                    className="rt-pick--center"
                    pressed={obj.rooms === n || (n === 5 && obj.rooms > 5)}
                    onClick={() => {
                      if (n === 5 && obj.rooms < 5) {
                        onObjChange({ rooms: 5 }, { kind: "rooms-pick", value: 5 });
                        return;
                      }
                      onObjChange({ rooms: n }, { kind: "rooms-pick", value: n });
                    }}
                  >
                    <b>
                      {n}
                      {n === 5 ? "+" : ""}
                    </b>
                  </RtPick>
                ))}
              </div>
              {obj.rooms >= 5 ? (
                <div className="rt-bignum rt-bignum--sm">
                  <RtInput
                    type="number"
                    min={5}
                    step={1}
                    value={obj.rooms}
                    aria-label="Точное количество комнат"
                    onChange={(e) =>
                      onObjChange(
                        { rooms: Number(e.target.value) || 5 },
                        { kind: "rooms-input" },
                      )
                    }
                  />
                  <span>комнат</span>
                </div>
              ) : null}
            </>
          ) : null}

          {q?.id === "stage" ? (
            <div className="rt-picks rt-picks--2">
              {calc.stages.map((s) => (
                <RtPick
                  key={s.id}
                  pressed={obj.stage === s.id}
                  onClick={() => onObjChange({ stage: s.id })}
                >
                  <b>{s.label}</b>
                  <span>{s.desc}</span>
                  {s.cost !== 1 ? (
                    <em className={`rt-pick-tag ${s.cost > 1 ? "is-up" : "is-down"}`}>
                      {pctRu(s.cost)}
                    </em>
                  ) : null}
                </RtPick>
              ))}
            </div>
          ) : null}

          {q?.id === "segment" ? (
            <>
              <div className="rt-picks rt-picks--2">
                {calc.segments.map((s) => {
                  const row = segmentComparison?.comparison.find((c) => c.id === s.id);
                  return (
                    <RtPick
                      key={s.id}
                      pressed={obj.segment === s.id}
                      onClick={() => onObjChange({ segment: s.id })}
                    >
                      {s.popular ? <span className="pill accent">Чаще всего</span> : null}
                      <b className="rt-pick-lg">{s.label}</b>
                      <span>{s.desc}</span>
                      {row ? (
                        <strong>
                          ≈ {moneyShort(row.total)}
                          {row.daysLabel ? ` · ${row.daysLabel}` : ""}
                        </strong>
                      ) : null}
                    </RtPick>
                  );
                })}
              </div>
              {segmentError ? (
                <p className="field-error" role="alert">
                  {segmentError}
                </p>
              ) : null}
            </>
          ) : null}

          {q?.id === "style" ? (
            <div className="rt-styles">
              {calc.styles.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`rt-style${obj.style === s.id ? " is-on" : ""}`}
                  aria-pressed={obj.style === s.id}
                  onClick={() => {
                    const nextStyle = obj.style === s.id ? null : s.id;
                    onObjChange(
                      { style: nextStyle },
                      { kind: "style-pick", styleId: s.id },
                    );
                  }}
                >
                  <span className="rt-style-img">
                    <img src={`/client/assets/styles/${s.id}.webp`} alt="" loading="lazy" />
                  </span>
                  <span className="rt-style-body">
                    <b>{s.label}</b>
                    <em>{s.cost === 1 ? "базовая цена" : `${pctRu(s.cost)} к материалам`}</em>
                  </span>
                </button>
              ))}
            </div>
          ) : null}

          {q?.id === "options" ? (
            <>
              <div className="rt-optbar">
                <small data-testid="rt-opt-count">
                  {optCount ? `Выбрано: ${optCount}` : "Ничего не выбрано"}
                </small>
                <button
                  type="button"
                  className="btn rt-btn-sm"
                  data-testid="rt-opt-all"
                  aria-pressed={optAll}
                  onClick={() => {
                    if (optAll) {
                      onObjChange({ options: [] });
                      onCustomChange(obj.custom.map((c) => ({ ...c, on: false })));
                    } else {
                      onObjChange({ options: calc.options.map((o) => o.id) });
                      onCustomChange(obj.custom.map((c) => ({ ...c, on: true })));
                    }
                  }}
                >
                  {optAll ? (
                    <>
                      <RtIconByName name="square" />
                      Снять все
                    </>
                  ) : (
                    <>
                      <RtIconByName name="check-check" />
                      Выбрать все
                    </>
                  )}
                </button>
              </div>
              <div className="rt-picks rt-picks--2">
                {calc.options.map((o) => {
                  const on = obj.options.includes(o.id);
                  return (
                    <RtPick
                      key={o.id}
                      className="rt-pick--check"
                      pressed={on}
                      onClick={() => {
                        onObjChange({
                          options: on
                            ? obj.options.filter((id) => id !== o.id)
                            : [...obj.options, o.id],
                        });
                      }}
                    >
                      <span className="rt-pick-box">
                        <RtIconByName name="check" />
                      </span>
                      <span className="rt-pick-grow">
                        <b>{o.label}</b>
                        <span>+{o.perM2.toLocaleString("ru-RU")} ₽/м²</span>
                      </span>
                    </RtPick>
                  );
                })}
                {obj.custom.map((c) => (
                  <div
                    key={c.id}
                    className={`rt-pick rt-pick--check rt-pick--custom${c.on ? " is-on" : ""}`}
                    data-testid="rt-custom-item"
                  >
                    <button
                      type="button"
                      className="rt-pick-main"
                      aria-pressed={c.on}
                      onClick={() =>
                        onCustomChange(
                          obj.custom.map((x) => (x.id === c.id ? { ...x, on: !x.on } : x)),
                        )
                      }
                    >
                      <span className="rt-pick-box">
                        <RtIconByName name="check" />
                      </span>
                      <span className="rt-pick-grow">
                        <b>{c.label}</b>
                        <span>
                          {customLineMode(c) === "m2" && c.perM2 != null
                            ? `+${c.perM2.toLocaleString("ru-RU")} ₽/м²`
                            : `+${formatRub(customLineEffectiveSum(c, obj.area))}`}{" "}
                          · свой пункт
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      className="rt-pick-del"
                      aria-label={`Удалить пункт «${c.label}»`}
                      onClick={() => onCustomChange(obj.custom.filter((x) => x.id !== c.id))}
                    >
                      <RtIconByName name="x" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="rt-custom" data-testid="rt-custom">
                <p className="rt-label">Свой пункт</p>
                <div className="rt-custom-mode" role="group" aria-label="Способ расчёта своего пункта">
                  <button
                    type="button"
                    className={`rt-custom-mode-btn${draftMode === "m2" ? " is-on" : ""}`}
                    data-testid="rt-custom-mode-m2"
                    aria-pressed={draftMode === "m2"}
                    onClick={() =>
                      onObjChange({
                        customDraft: { ...obj.customDraft, mode: "m2", err: "" },
                      })
                    }
                  >
                    За м²
                  </button>
                  <button
                    type="button"
                    className={`rt-custom-mode-btn${draftMode === "sum" ? " is-on" : ""}`}
                    data-testid="rt-custom-mode-sum"
                    aria-pressed={draftMode === "sum"}
                    onClick={() =>
                      onObjChange({
                        customDraft: { ...obj.customDraft, mode: "sum", err: "" },
                      })
                    }
                  >
                    Общая сумма
                  </button>
                </div>
                <div className="rt-custom-form">
                  <RtField label="Что добавить">
                    <RtInput
                      type="text"
                      value={obj.customDraft.label}
                      maxLength={60}
                      placeholder="Например, камин или сауна"
                      autoComplete="off"
                      data-testid="rt-custom-add-label"
                      onChange={(e) =>
                        onObjChange({
                          customDraft: { ...obj.customDraft, label: e.target.value, err: "" },
                        })
                      }
                    />
                  </RtField>
                  <RtField label={draftMode === "m2" ? "Цена, ₽/м²" : "Сумма, ₽"}>
                    <RtInput
                      type="text"
                      inputMode="numeric"
                      value={draftMode === "m2" ? obj.customDraft.perM2 : obj.customDraft.sum}
                      maxLength={12}
                      placeholder={draftMode === "m2" ? "1 500" : "150 000"}
                      autoComplete="off"
                      data-testid={draftMode === "m2" ? "rt-custom-add-perm2" : "rt-custom-add-sum"}
                      onChange={(e) =>
                        onObjChange({
                          customDraft:
                            draftMode === "m2"
                              ? { ...obj.customDraft, perM2: e.target.value, err: "" }
                              : { ...obj.customDraft, sum: e.target.value, err: "" },
                        })
                      }
                    />
                  </RtField>
                  <RtButton
                    type="button"
                    data-testid="rt-custom-add"
                    onClick={() => {
                      setCustomAddTried(true);
                      const err = validateCustomDraftForAdd(obj.customDraft);
                      if (err) {
                        onObjChange({
                          customDraft: { ...obj.customDraft, err },
                        });
                        return;
                      }
                      const label = obj.customDraft.label.trim();
                      const amount =
                        draftMode === "m2"
                          ? parseCustomDraftAmount(obj.customDraft.perM2)
                          : parseCustomDraftAmount(obj.customDraft.sum);
                      const line =
                        draftMode === "m2"
                          ? {
                              id: `c-${Date.now()}`,
                              label,
                              mode: "m2" as const,
                              perM2: amount,
                              sum: Math.round(amount * obj.area),
                              on: true,
                            }
                          : {
                              id: `c-${Date.now()}`,
                              label,
                              mode: "sum" as const,
                              sum: amount,
                              on: true,
                            };
                      onCustomChange([...obj.custom, line]);
                      onObjChange({
                        customDraft: {
                          label: "",
                          sum: "",
                          perM2: "",
                          mode: obj.customDraft.mode ?? "m2",
                          err: "",
                        },
                      });
                      requestAnimationFrame(() =>
                        document
                          .querySelector<HTMLInputElement>('[data-testid="rt-custom-add-label"]')
                          ?.focus(),
                      );
                    }}
                  >
                    <RtIconByName name="plus" />
                    Добавить
                  </RtButton>
                </div>
                {customM2CalcLine ? (
                  <p className="muted rt-opt-foot">
                    <b data-testid="rt-custom-calc">{customM2CalcLine}</b>
                  </p>
                ) : null}
                <p className="muted rt-opt-foot">{customDraftFootnote(draftMode, obj.area)}</p>
                {showCustomErr ? (
                  <p className="field-error" role="alert" data-testid="rt-custom-err">
                    {customErr}
                  </p>
                ) : null}
              </div>
            </>
          ) : null}

          {q?.id === "furn" ? (
            <div className="rt-picks rt-picks--2">
              {calc.furniture.map((f) => (
                <RtPick
                  key={f.id}
                  className="rt-pick--center"
                  pressed={obj.furniture === f.id}
                  onClick={() => onObjChange({ furniture: f.id })}
                >
                  <b>{f.label}</b>
                  <span>{f.perM2 ? `${f.perM2.toLocaleString("ru-RU")} ₽/м²` : "не считаем"}</span>
                </RtPick>
              ))}
            </div>
          ) : null}

          {q?.id === "appl" ? (
            <div className="rt-picks rt-picks--2">
              {calc.appliances.map((a) => (
                <RtPick
                  key={a.id}
                  className="rt-pick--center"
                  pressed={obj.appliance === a.id}
                  onClick={() => onObjChange({ appliance: a.id })}
                >
                  <b>{a.label}</b>
                  <span>{a.fixed ? formatRub(a.fixed) : "не считаем"}</span>
                </RtPick>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      <div className="rt-q-foot">
        <div className="rt-q-est" data-rt-wq-est>
          {estimatePreview ? (
            <>
              <small>Пока выходит</small>
              <b>
                {moneyShort(estimatePreview.min)} – {moneyShort(estimatePreview.max)}
              </b>
            </>
          ) : null}
        </div>
        <div className="row rt-q-actions">
          {optional ? (
            <>
              <button type="button" className="linkbtn" data-testid="rt-wq-skip-all" onClick={onSkipAll}>
                Сразу к расчёту
              </button>
              <RtButton type="button" variant="ghost" data-testid="rt-wq-skip" onClick={onSkip}>
                Пропустить
              </RtButton>
            </>
          ) : null}
          {showNext ? (
            <RtButton
              type="button"
              variant="primary"
              data-testid="rt-wq-next"
              disabled={!valid}
              onClick={onNext}
            >
              {last ? "К моим этапам" : "Далее"} <RtIconByName name="arrow-right" />
            </RtButton>
          ) : null}
        </div>
      </div>
    </div>
  );
}