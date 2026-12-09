"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtDeferredInput } from "@/components/repair-projects/RtDeferredInput";
import { RtShowToggle } from "@/components/repair-projects/calc/RtShowToggle";
import { useRepairProjectCalcMutations } from "@/components/repair-projects/calc/useRepairProjectCalcMutations";
import { RepairProjectDetailSkeleton } from "@/components/repair-projects/RepairProjectDetailSkeleton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RepairProjectSay } from "@/components/repair-projects/RepairProjectSay";
import { useRepairProjectsSectionScroll } from "@/lib/repair-projects/useRepairProjectsSectionScroll";
import { RtPill } from "@/components/repair-projects/RtPill";
import { RemcardApiError } from "@/lib/api-client";
import {
  fetchNavigatorRef,
  fetchRepairProjectCalc,
  fetchRepairProjectDetail,
  postRepairProjectCalcApplyRates,
} from "@/lib/repair-projects/api";
import { calcLineRowSum, calcSum } from "@/lib/repair-projects/calc-logic";
import {
  appendManualLine,
  applyLineFieldPatch,
  removeOwnLine,
} from "@/lib/repair-projects/calc-patch";
import {
  calcGroupMeta,
  calcInputFieldDisplayLabel,
  calcInputFieldsForForm,
  isReferenceCalcLine,
  calcOwnMode,
  CALC_SOURCE_LABEL,
  CALC_STATUS,
  formatCalcNum,
  formatVersionHistoryDate,
  isCalcLocked,
  parseCalcDecimal,
  projectHasCustomer,
  projectLeadDisplayName,
  SAY_CALC_REPLACE,
  SAY_CALC_RESET,
  SAY_CALC_RESTORE,
  sayAfterCalcApplyRates,
  sayAfterCalcSend,
  sayAfterCalcVersion,
  sayAfterLineAdd,
  stageNameForCalc,
} from "@/lib/repair-projects/calc-ui";
import type { RepairCalcLineKind, RepairProjectCalcDto } from "@/lib/repair-projects/calc-types";
import type { RepairProjectDetailResponse } from "@/lib/repair-projects/detail-types";
import { formatRub } from "@/lib/repair-projects/format";
import { REPAIR_PROJECTS_RATES_HREF, repairProjectPath } from "@/lib/repair-projects/routes";
import type { RepairNavigatorRef } from "@/lib/repair-projects/wizard-types";

type Props = {
  projectId: string;
  calcId: string;
};

function CalcLineGroup({
  kind,
  title,
  calc,
  locked,
  lineAdd,
  onLineAdd,
  onLineField,
  onRemoveLine,
  onAddSubmit,
}: {
  kind: RepairCalcLineKind;
  title: string;
  calc: RepairProjectCalcDto;
  locked: boolean;
  lineAdd: RepairCalcLineKind | null;
  onLineAdd: (k: RepairCalcLineKind | null) => void;
  onLineField: (index: number, field: "qty" | "price", raw: string) => void;
  onRemoveLine: (index: number) => void;
  onAddSubmit: (form: FormData) => void;
}) {
  const own = calcOwnMode(calc);
  const manual = calc.source === "manual";
  const allKindLines = calc.lines.filter((x) => x.k === kind);
  const lines = allKindLines.filter((x) => !isReferenceCalcLine(x, manual));
  const referenceLines = allKindLines.filter((x) => isReferenceCalcLine(x, manual));
  const allLines = calc.lines;
  const meta = calcGroupMeta(calc.lines, kind, own, manual, calc.hasWorks !== false);
  const groupSum = calcSum(calc.lines, kind);
  const one = kind === "m" ? "материал" : "работу";
  const adding = lineAdd === kind;

  if (!allKindLines.length && locked) return null;

  return (
    <div className="rt-lines rt-group" data-testid={`rt-group-${kind}`}>
      <div className="rt-group-head">
        <span className="rt-ico">
          <RtIconByName name={kind === "m" ? "package" : "hammer"} />
        </span>
        <div className="rt-group-title">
          <h3>{title}</h3>
          {meta ? <small>{meta}</small> : null}
        </div>
        <div className="rt-group-sum">
          <small>Всего</small>
          <strong data-testid={`rt-group-sum-${kind}`}>{formatRub(groupSum)}</strong>
        </div>
      </div>
      {!allKindLines.length && kind === "w" && calc.hasWorks === false ? (
        <p className="muted">Работы вносятся вручную</p>
      ) : null}
      {referenceLines.length ? (
        <div className="rt-calc-refhints">
          {referenceLines.map((x) => (
            <p key={`${x.name}-${x.qty}`} className="muted">
              {x.name}: {formatCalcNum(x.qty)} {x.unit}
            </p>
          ))}
        </div>
      ) : null}
      {lines.length ? (
        <div className="rt-line-row is-head">
          <span>Наименование</span>
          <span>Кол-во</span>
          <span>Цена, ₽</span>
          <span>Сумма</span>
        </div>
      ) : null}
      {lines.map((x) => {
        const idx = allLines.indexOf(x);
        const ch =
          own &&
          !manual &&
          x.base != null &&
          (x.qty !== x.base || x.price !== x.basePrice);
        const edit = own && !locked;
        const canDelete = edit && (manual || x.n == null);
        return (
          <div key={`${idx}-${x.name}`} className={`rt-line-row${ch ? " is-changed" : ""}`}>
            <span data-l={title}>
              <strong>{x.name}</strong>
              {ch && x.base != null && x.basePrice != null ? (
                <small>
                  по калькулятору: {formatCalcNum(x.base)} {x.unit} × {formatCalcNum(x.basePrice)} ₽
                </small>
              ) : null}
            </span>
            <span
              data-l={`Кол-во${edit && x.unit ? `, ${x.unit}` : ""}`}
              className={`rt-line-qty${edit ? " is-edit" : ""}`}
            >
              {edit ? (
                <>
                  <em>{x.unit}</em>
                  <RtDeferredInput
                    className="rt-num"
                    inputMode="decimal"
                    inputKey={`${idx}:qty`}
                    value={String(x.qty)}
                    aria-label={`Количество, ${x.unit}, ${x.name}`}
                    onValueChange={(v) => onLineField(idx, "qty", v)}
                  />
                </>
              ) : (
                <>
                  {formatCalcNum(x.qty)} <em>{x.unit}</em>
                </>
              )}
            </span>
            <span data-l="Цена, ₽">
              {edit ? (
                <RtDeferredInput
                  className="rt-num"
                  inputMode="decimal"
                  inputKey={`${idx}:price`}
                  value={String(x.price)}
                  aria-label={`Цена, ${x.name}`}
                  onValueChange={(v) => onLineField(idx, "price", v)}
                />
              ) : (
                formatCalcNum(x.price)
              )}
              {x.priceSource === "own-rate" ? (
                <small className="rt-line-rate">
                  ваша расценка ·{" "}
                  <Link href={REPAIR_PROJECTS_RATES_HREF} className="linkbtn">
                    Мои расценки
                  </Link>
                </small>
              ) : null}
            </span>
            <span data-l="Сумма" className="rt-line-sum">
              <strong>{formatRub(calcLineRowSum(x.qty, x.price))}</strong>
              {canDelete ? (
                <RtButton
                  type="button"
                  variant="icon"
                  aria-label="Удалить строку"
                  onClick={() => onRemoveLine(idx)}
                >
                  <RtIconByName name="trash-2" />
                </RtButton>
              ) : null}
            </span>
          </div>
        );
      })}
      {own && !locked ? (
        adding ? (
          <form
            className="rt-add rt-add--line"
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget;
              onAddSubmit(new FormData(form));
              form.reset();
            }}
          >
            <input name="name" placeholder={kind === "m" ? "Материал" : "Работа"} aria-label="Название" />
            <input name="unit" placeholder="Ед." aria-label="Единица" className="rt-unit" />
            <input
              name="qty"
              inputMode="decimal"
              placeholder="Кол-во"
              aria-label="Количество"
              className="rt-num"
            />
            <input
              name="price"
              inputMode="decimal"
              placeholder="Цена, ₽"
              aria-label="Цена"
              className="rt-num"
            />
            <RtButton type="submit" variant="primary">
              <RtIconByName name="plus" />
              <span>Добавить</span>
            </RtButton>
            <RtButton type="button" variant="ghost" onClick={() => onLineAdd(null)}>
              Готово
            </RtButton>
          </form>
        ) : (
          <button
            type="button"
            className="rt-line-more"
            data-testid={`rt-line-add-${kind}`}
            onClick={() => onLineAdd(kind)}
          >
            <RtIconByName name="plus" />
            <span>Добавить {one}</span>
          </button>
        )
      ) : null}
    </div>
  );
}

export function RepairProjectCalcWorkspace({ projectId, calcId }: Props) {
  const router = useRouter();
  const [detail, setDetail] = useState<RepairProjectDetailResponse | null>(null);
  const [calc, setCalc] = useState<RepairProjectCalcDto | null>(null);
  const [navigator, setNavigator] = useState<RepairNavigatorRef | null>(null);
  const [sayMessage, setSayMessage] = useState<string | null>(null);
  const [lineAdd, setLineAdd] = useState<RepairCalcLineKind | null>(null);
  const [initialLoad, setInitialLoad] = useState(true);
  const redirected = useRef(false);

  const say = useCallback((message: string | null) => setSayMessage(message), []);
  const mutations = useRepairProjectCalcMutations(projectId, calc, setCalc, say);

  const refresh = useCallback(async () => {
    try {
      const [d, c] = await Promise.all([
        fetchRepairProjectDetail(projectId),
        fetchRepairProjectCalc(projectId, calcId),
      ]);
      const roomType = d.r.roomScope === "room" ? d.r.roomType : null;
      const nav = await fetchNavigatorRef(d.r.obj.objectType, roomType);
      setDetail(d);
      setCalc(c);
      setNavigator(nav);
    } catch (caught) {
      if (caught instanceof RemcardApiError && caught.status === 404 && !redirected.current) {
        redirected.current = true;
        router.replace(repairProjectPath(projectId, "calcs"));
        return;
      }
      if (caught instanceof RemcardApiError) say(caught.message);
    } finally {
      setInitialLoad(false);
    }
  }, [projectId, calcId, router, say]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useRepairProjectsSectionScroll(projectId, calcId);

  const locked = calc ? isCalcLocked(calc) : false;
  const own = calc ? calcOwnMode(calc) : false;
  const manual = calc?.source === "manual";

  const inputFields = useMemo(() => (calc ? calcInputFieldsForForm(calc) : []), [calc]);

  useRepairProjectsSectionScroll(projectId, calcId);

  if (initialLoad && !calc) return <RepairProjectDetailSkeleton />;

  if (!detail || !calc || !navigator) {
    return (
      <p className="muted" role="alert">
        Не удалось загрузить расчёт.
      </p>
    );
  }

  const { r, viewer } = detail;
  const status = CALC_STATUS[calc.status];
  const stageName = stageNameForCalc(calc.stageL1Id, r, navigator);
  const hasCustomer = projectHasCustomer(r.customer);
  const leadName = projectLeadDisplayName(r);
  const mat = calc.sums.material;
  const total = calc.sums.total;

  const patchInputs = async (key: string, raw: string) => {
    const next = { ...calc.inputs };
    const field = calc.inputFields?.find((f) => f.key === key);
    if (field?.kind === "text" || field?.kind === "select") next[key] = raw;
    else next[key] = parseCalcDecimal(raw);
    await mutations.patch({ inputs: next });
  };

  const onLineField = (index: number, field: "qty" | "price", raw: string) => {
    const value = parseCalcDecimal(raw);
    const patchState = applyLineFieldPatch(calc, index, field, value);
    const body: Parameters<typeof mutations.patch>[0] = { over: patchState.over, extra: patchState.extra };
    if (patchState.lines) body.lines = patchState.lines;
    void mutations.patch(body);
  };

  const onAddLine = (form: FormData) => {
    const name = String(form.get("name") ?? "").trim();
    if (!name) {
      say("Укажите название строки.");
      return;
    }
    const kind = lineAdd ?? "m";
    const line = {
      k: kind,
      name,
      unit: String(form.get("unit") ?? "").trim() || "шт",
      qty: parseCalcDecimal(String(form.get("qty") ?? "")) || 1,
      price: parseCalcDecimal(String(form.get("price") ?? "")),
    };
    const next = appendManualLine(calc, kind, line);
    const body: Parameters<typeof mutations.patch>[0] = { extra: next.extra };
    if (next.lines) body.lines = next.lines;
    void mutations.patch(body).then((ok) => {
      if (ok) say(sayAfterLineAdd(name));
    });
  };

  const onRemoveLine = (index: number) => {
    const next = removeOwnLine(calc, index);
    if (!next) return;
    const body: Parameters<typeof mutations.patch>[0] = { extra: next.extra };
    if (next.lines) body.lines = next.lines;
    void mutations.patch(body);
  };

  const onMode = (source: "calc" | "own") => {
    if (calc.source === source) return;
    void mutations.patch({ source });
  };

  const onReset = () => {
    void mutations.patch({ over: {}, extra: [] }).then((ok) => {
      if (ok) say(SAY_CALC_RESET);
    });
  };

  const onReplace = () => {
    void mutations.patch({ source: "manual", lines: [], replaced: true, over: {}, extra: [] }).then(
      (ok) => {
        if (ok) say(SAY_CALC_REPLACE);
      },
    );
  };

  const onApplyRates = () => {
    void postRepairProjectCalcApplyRates(projectId, calc.id)
      .then((next) => {
        setCalc(next);
        const hit = next.lines.filter((line) => line.priceSource === "own-rate").length;
        say(sayAfterCalcApplyRates(hit));
      })
      .catch((caught) => {
        say(caught instanceof RemcardApiError ? caught.message : "Не удалось подставить расценки.");
      });
  };

  const onRestore = () => {
    void mutations.patch({
      source: "calc",
      replaced: false,
      lines: [],
      over: {},
      extra: [],
    }).then((ok) => {
      if (ok) say(SAY_CALC_RESTORE);
    });
  };

  const onVersion = async () => {
    const prev = calc.version;
    const ok = await mutations.saveVersion(CALC_SOURCE_LABEL[calc.source]);
    if (ok) {
      say(sayAfterCalcVersion(prev, prev + 1));
      void refresh();
    }
  };

  const onSend = async () => {
    const ok = await mutations.sendCalc();
    if (ok) {
      say(sayAfterCalcSend(viewer.isLead, hasCustomer, leadName));
      void refresh();
    }
  };

  const sendLabel = viewer.isLead
    ? "Отправить заказчику"
    : `Передать ${leadName?.split(" ")[0] ?? "ведущему"}`;

  return (
    <div className="stack rt-section" data-rt-view="calc" data-testid="rt-calc-page">
      <RepairProjectSay>{sayMessage}</RepairProjectSay>
      <Link
        href={repairProjectPath(projectId, "calcs")}
        className="rt-back"
        data-testid="rt-back"
      >
        <RtIconByName name="arrow-left" />
        <span>
          {r.name} · Расчёты
        </span>
      </Link>
      <section className="panel rt-head">
        <div className="rt-head-top">
          <div>
            <h2>{calc.title}</h2>
            <small>
              {stageName} · версия {calc.version}
              {manual
                ? calc.replaced
                  ? " · расчёт заменён своим"
                  : " · калькулятора для этой работы нет"
                : ""}
            </small>
          </div>
          <div className="rt-head-pills">
            <RtPill tone={status.tone}>{status.label}</RtPill>
          </div>
        </div>
        {!manual ? (
          <div className="tabs proc-tabs rt-seg" role="group" aria-label="Способ расчёта">
            <button
              type="button"
              className={!own ? "selected" : ""}
              data-testid="rt-mode-calc"
              disabled={locked}
              onClick={() => onMode("calc")}
            >
              <RtIconByName name="calculator" />
              По калькулятору
            </button>
            <button
              type="button"
              className={own ? "selected" : ""}
              data-testid="rt-mode-own"
              disabled={locked}
              onClick={() => onMode("own")}
            >
              <RtIconByName name="pencil" />
              Свой расчёт
            </button>
          </div>
        ) : null}
        <p className="muted">
          {locked
            ? "Расчёт согласован заказчиком. Строки закрыты от правок."
            : manual
              ? "Внесите материалы и работы вручную."
              : own
                ? "Меняйте количество и цену в любой строке, добавляйте свои строки или замените расчёт целиком. Изменённые строки подсвечены, рядом видно значение калькулятора."
                : "Количество и цены посчитал калькулятор по данным ниже. Если считаете иначе, включите «Свой расчёт»."}
        </p>
        {calc.customerComment ? (
          <p className="notice">
            <RtIconByName name="info" />
            <span>{calc.customerComment}</span>
          </p>
        ) : null}
      </section>
      {!manual ? (
        <section className="panel stack">
          <h3>Данные для калькулятора</h3>
          <div className="rt-form rt-form--calc">
            {inputFields.map((field) => {
              const label = calcInputFieldDisplayLabel(field);
              if (field.kind === "select" && field.options?.length) {
                return (
                  <label key={field.key} className="field">
                    {label}
                    <select
                      value={String(calc.inputs[field.key] ?? field.default ?? "")}
                      disabled={locked}
                      onChange={(e) => void patchInputs(field.key, e.target.value)}
                    >
                      {field.options.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </label>
                );
              }
              if (field.kind === "text") {
                return (
                  <label key={field.key} className="field">
                    {label}
                    <RtDeferredInput
                      inputKey={field.key}
                      disabled={locked}
                      value={String(calc.inputs[field.key] ?? field.default ?? "")}
                      onValueChange={(v) => void patchInputs(field.key, v)}
                    />
                  </label>
                );
              }
              return (
                <label key={field.key} className="field">
                  {label}
                  <RtDeferredInput
                    inputKey={field.key}
                    inputMode="decimal"
                    disabled={locked}
                    min={field.min}
                    max={field.max}
                    step={field.step}
                    value={String(calc.inputs[field.key] ?? field.default ?? "")}
                    onValueChange={(v) => void patchInputs(field.key, v)}
                  />
                </label>
              );
            })}
          </div>
        </section>
      ) : null}
      <section className="panel stack rt-calc-lines" data-testid="rt-calc-lines">
        <CalcLineGroup
          kind="m"
          title="Материалы"
          calc={calc}
          locked={locked}
          lineAdd={lineAdd}
          onLineAdd={setLineAdd}
          onLineField={onLineField}
          onRemoveLine={onRemoveLine}
          onAddSubmit={onAddLine}
        />
        <CalcLineGroup
          kind="w"
          title="Работы"
          calc={calc}
          locked={locked}
          lineAdd={lineAdd}
          onLineAdd={setLineAdd}
          onLineField={onLineField}
          onRemoveLine={onRemoveLine}
          onAddSubmit={onAddLine}
        />
        {own && !manual && !locked ? (
          <div className="rt-calc-tools">
            <small>Весь расчёт</small>
            <div className="row">
              <RtButton type="button" className="rt-btn-sm" data-testid="rt-calc-rates" onClick={() => onApplyRates()}>
                <RtIconByName name="tags" />
                Подставить мои расценки
              </RtButton>
              <RtButton type="button" variant="ghost" className="rt-btn-sm" onClick={() => onReset()}>
                <RtIconByName name="rotate-ccw" />
                Вернуть значения калькулятора
              </RtButton>
              <RtButton type="button" variant="ghost" className="rt-btn-sm" onClick={() => onReplace()}>
                <RtIconByName name="pencil" />
                Заменить расчёт целиком
              </RtButton>
            </div>
          </div>
        ) : null}
        {manual && !locked ? (
          <div className="rt-calc-tools">
            <small>Весь расчёт</small>
            <div className="row">
              <RtButton type="button" className="rt-btn-sm" data-testid="rt-calc-rates" onClick={() => onApplyRates()}>
                <RtIconByName name="tags" />
                Подставить мои расценки
              </RtButton>
              {calc.replaced ? (
                <RtButton type="button" variant="ghost" className="rt-btn-sm" onClick={() => onRestore()}>
                  <RtIconByName name="calculator" />
                  Вернуть калькулятор
                </RtButton>
              ) : null}
            </div>
          </div>
        ) : null}
      </section>
      <section className="panel stack rt-total">
        <div className="rt-totals">
          <div>
            <small>Материалы</small>
            <strong>{formatRub(mat)}</strong>
          </div>
          <div>
            <small>Работы</small>
            <strong>{formatRub(total - mat)}</strong>
          </div>
          <div className="is-main">
            <small>Итого</small>
            <strong>{formatRub(total)}</strong>
          </div>
        </div>
        <div className="rt-calc-foot">
          <RtShowToggle
            checked={calc.show}
            disabled={locked}
            onChange={(show) => void mutations.patch({ show })}
          />
          <div className="row">
            {locked ? (
              <RtButton type="button" onClick={() => void onVersion()}>
                Создать новую версию
              </RtButton>
            ) : (
              <>
                <RtButton type="button" onClick={() => void onVersion()}>
                  Сохранить версию
                </RtButton>
                <RtButton type="button" variant="primary" data-testid="rt-calc-send" onClick={() => void onSend()}>
                  <RtIconByName name="send" />
                  {sendLabel}
                </RtButton>
              </>
            )}
          </div>
        </div>
        {calc.versions?.length ? (
          <details className="rt-history">
            <summary>История версий · {calc.versions.length}</summary>
            {calc.versions.map((h) => (
              <div key={h.id} className="rt-row">
                <div className="rt-row-main">
                  <strong>Версия {h.version}</strong>
                  <small>
                    {formatVersionHistoryDate(h.createdAt)} · {h.note}
                  </small>
                </div>
              </div>
            ))}
          </details>
        ) : null}
        <small>
          {locked
            ? "Расчёт согласован заказчиком и закрыт от правок. Чтобы изменить, создайте новую версию — заказчик согласует её отдельно."
            : viewer.isLead
              ? "Заказчик увидит расчёт после отправки. Он может согласовать его или попросить правки."
              : `${leadName ?? "Ведущий"} включит ваш расчёт в общую смету и согласует её с заказчиком.`}
        </small>
      </section>
    </div>
  );
}