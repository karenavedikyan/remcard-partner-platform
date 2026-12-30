import type { ReactNode } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  IcCheck,
  IcChevronRight,
  IcDoorOpen,
  IcPencil,
  IcPlus,
} from "@/components/doorCalculator/DoorWizardIcons";
import { bladeOf, perOpeningGoodsLinesForUi } from "@/lib/doorCalculator";
import { catalogBladeUnbillable } from "@/lib/doorCalculator/door-opening-pick";
import { formatInstallMeasureSummary } from "@/lib/doorCalculator";
import { DoorAccessoryPriceField, DoorSpecRow } from "./DoorAccessorySpecRow";
import { DoorCompareSection } from "./DoorCompareSection";
import { DoorPurchaseResultCard } from "./DoorPurchaseResultCard";
import { DoorCrewResultCard } from "./DoorCrewResultCard";
import { DoorProfitResultCard } from "./DoorProfitResultCard";
import { DoorResultViewToggle } from "./DoorResultViewToggle";
import { DoorServicesCard } from "./DoorServicesCard";
import type { DoorResultView } from "@/lib/doorCalculator/door-result-view";
import type { DoorCrewLine } from "@/lib/doorCalculator/door-crew";
import type { DoorProfitReadiness } from "@/lib/doorCalculator/door-profit";
import { bladeOptionsForOpening } from "./DoorSceneSvg";
import type { DoorWizardState } from "./useDoorWizard";
import type { DoorRatesLoadProps } from "./DoorCalculatorWizard";

export type DoorStep4TabId = "cmp" | "goods" | "svc" | "per" | "who";

const STEPS = ["Проёмы", "Размеры", "Модель", "Расчёт"];

type Props = {
  w: DoorWizardState;
  context: "lk" | "site";
  oneWindow: boolean;
  showInstallUi: boolean;
  buyViewActive: boolean;
  crewViewActive: boolean;
  profitViewActive: boolean;
  masterViewActive: boolean;
  resAsideVisible: boolean;
  canShowPurchaseView: boolean;
  resultView: DoorResultView;
  setResultView: (v: DoorResultView) => void;
  doorsAndInstallGoods: boolean;
  purchaseCatalogModelId: string | null;
  purchaseDraft: Record<string, string>;
  setPurchaseDraft: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  crewDraft: Record<string, string>;
  setCrewDraft: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  crewLines: DoorCrewLine[];
  crewRooms: string[];
  profitReadiness: DoorProfitReadiness;
  onCopyPurchaseList?: () => void;
  onCopyCrewTask?: () => void;
  doorRatesLoad?: DoorRatesLoadProps;
  quoteId: string | null;
  onStartNewQuote: () => void;
  onGoStep: (step: number) => void;
  onAddCompareVariant: () => void;
  accessoryMissBar: (count: number, names: string[], onStart: () => void) => ReactNode;
};

export function DoorCalculatorStep4Result({
  w,
  context,
  oneWindow,
  showInstallUi,
  buyViewActive,
  crewViewActive,
  profitViewActive,
  masterViewActive,
  resAsideVisible,
  canShowPurchaseView,
  resultView,
  setResultView,
  doorsAndInstallGoods,
  purchaseCatalogModelId,
  purchaseDraft,
  setPurchaseDraft,
  crewDraft,
  setCrewDraft,
  crewLines,
  crewRooms,
  profitReadiness,
  onCopyPurchaseList,
  onCopyCrewTask,
  doorRatesLoad,
  quoteId,
  onStartNewQuote,
  onGoStep,
  onAddCompareVariant,
  accessoryMissBar,
}: Props) {
  const showGoods = !masterViewActive && !w.installOnly;
  const showSvc = !masterViewActive && showInstallUi;
  const showCmp = showGoods && w.variants.length > 1;

  const tabDefs = useMemo(() => {
    const defs: { id: DoorStep4TabId; label: string }[] = [];
    if (showCmp) defs.push({ id: "cmp", label: "Сравнение" });
    if (showGoods) defs.push({ id: "goods", label: showInstallUi ? "Товары" : "Спецификация" });
    if (showSvc) defs.push({ id: "svc", label: "Услуги" });
    defs.push({ id: "per", label: "По проёмам" });
    defs.push({ id: "who", label: context === "lk" ? "Заказчик" : "Ваши данные" });
    return defs;
  }, [showCmp, showGoods, showSvc, showInstallUi, context]);

  const [tab, setTab] = useState<DoorStep4TabId>(tabDefs[0]?.id ?? "per");
  const paneRefs = useRef<Partial<Record<DoorStep4TabId, HTMLDivElement | null>>>({});

  useEffect(() => {
    if (!tabDefs.some((d) => d.id === tab)) setTab(tabDefs[0]?.id ?? "per");
  }, [tabDefs, tab]);

  useEffect(() => {
    if (!oneWindow) return;
    const pane = paneRefs.current[tab];
    if (!pane) return;
    pane.scrollTop = 0;
    pane.querySelectorAll("details.pl").forEach((d) => {
      if (d instanceof HTMLDetailsElement) d.open = true;
    });
  }, [tab, oneWindow]);

  const svcAdjNote =
    w.svcTotals.adjPct > 0
      ? `, ${w.svcAdjMode === "discount" ? "скидка" : "надбавка"} ${w.svcTotals.adjPct} %`
      : "";

  const specCard = showGoods ? (
    <div className="card">
      <div className="card__h">
        <h2>{showInstallUi ? "Товары" : "Спецификация"}</h2>
        <small>Количество по заказу, округлено вверх</small>
      </div>
      <div id="specTop">
        {w.accessoryPickNote ? (
          <div
            className={`flash${w.accessoryPickNote.ok ? "" : " flash--warn"}`}
            data-testid="acc-flash"
          >
            <IcCheck className="i" aria-hidden />
            <span>{w.accessoryPickNote.text}</span>
          </div>
        ) : null}
        {w.catalogHasAccessories && w.missedAccessoryRowKeys.length > 0
          ? accessoryMissBar(
              w.missedAccessoryRowKeys.length,
              w.displayRows
                .filter((r) => w.missedAccessoryRowKeys.includes(r.k))
                .map((r) => {
                  const label = w.priceLabels.find(([k]) => k === r.pk)?.[1] ?? r.name;
                  return label.toLowerCase();
                })
                .filter((n, i, arr) => arr.indexOf(n) === i),
              w.startAccessoryPickSequence,
            )
          : null}
      </div>
      <div className="shead">
        <span>Позиция</span>
        <span>Цена за шт.</span>
        <span>Сумма</span>
      </div>
      {w.displayRows.map((r) => (
        <DoorSpecRow
          key={r.k}
          row={r}
          pickName={
            r.pk === "blade" || r.pk === "entry"
              ? undefined
              : w.accessoryPicks[r.pk as Exclude<typeof r.pk, "blade" | "entry">]
          }
          prices={w.prices}
          items={w.accessories}
          formatRub={w.formatRub}
          flash={w.accessoryPickFlashKey === r.k}
          onOpenPicker={w.openAccessoryPicker}
          onPriceChange={(v) => w.setPriceKey(r.pk, v)}
        />
      ))}
      <label className="chk">
        <input type="checkbox" checked={w.share} onChange={(e) => w.setShare(e.target.checked)} />
        <span>Делить добор между проёмами</span>
      </label>
    </div>
  ) : null;

  const measureGapsCard =
    showSvc && w.measureGaps.length ? (
      <div className="card measure-gaps">
        <div className="card__h">
          <h2>В замере есть пропуски</h2>
        </div>
        <ul>
          {w.measureGaps.map((g) => (
            <li key={g.openingId}>
              <button
                type="button"
                className="linkish"
                onClick={() => {
                  w.setCur(g.openingIndex);
                  onGoStep(2);
                }}
              >
                {g.room}
              </button>
              : {g.missing.join(", ")}
            </li>
          ))}
        </ul>
      </div>
    ) : null;

  const perCard = !masterViewActive ? (
    <div className="card">
      <div className="card__h">
        <h2>По проёмам</h2>
      </div>
      {w.installOnly
        ? w.openings.map((op, i) => {
            const measureLines = formatInstallMeasureSummary(op);
            return (
              <div key={op.id} className="pr" data-id={op.id}>
                <div className="pr__h">
                  <span className="pr__n">{i + 1}</span>
                  <b>{op.room || `Проём ${i + 1}`}</b>
                  <small>
                    {op.w || "?"} × {op.h || "?"}
                    {op.depth ? ` · стена ${op.depth}` : ""}
                  </small>
                </div>
                {measureLines.length ? (
                  <ul>
                    {measureLines.map((l) => (
                      <li key={l}>{l}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="note">Замер заполнен частично</p>
                )}
              </div>
            );
          })
        : w.calcResult.per.map((inf) => {
            const op = inf.o;
            const resolved = w.modelForOpening(op);
            const modelForOp =
              resolved && !catalogBladeUnbillable(resolved, op) ? resolved : null;
            const bl = bladeOf(modelForOp, op);
            const ask =
              op.type === "inter" &&
              op.interKind !== "double" &&
              (bl.src === "std" || bl.src === "manual" || bl.src === "out" || bl.src === "nowidth");
            const { opts } = bladeOptionsForOpening(resolved, op);
            const bladeHint =
              bl.src === "std"
                ? " · по стандартной сетке"
                : bl.src === "out"
                  ? " · проём вне диапазона"
                  : "";
            const installLines = showInstallUi ? formatInstallMeasureSummary(op) : [];
            return (
              <div key={op.id} className="pr" data-id={op.id}>
                <div className="pr__h">
                  <span className="pr__n">{inf.i + 1}</span>
                  <b>{op.room || `Проём ${inf.i + 1}`}</b>
                  <small>
                    {op.w || "?"} × {op.h || "?"}
                    {op.depth ? ` · стена ${op.depth}` : ""}
                  </small>
                </div>
                <ul>
                  {(doorsAndInstallGoods
                    ? [...perOpeningGoodsLinesForUi(inf.lines), ...installLines]
                    : inf.lines
                  ).map((l) => (
                    <li key={l}>{l}</li>
                  ))}
                </ul>
                {ask ? (
                  <label className="f f--inline">
                    Ширина полотна{bladeHint}
                    <select
                      value={op.blade || (bl.w ? String(bl.w) : "")}
                      onChange={(e) => w.updateOpening(op.id, { blade: e.target.value })}
                    >
                      {!bl.w ? <option value="">выберите</option> : null}
                      {opts.map((x) => (
                        <option key={x} value={x}>
                          {x} мм
                        </option>
                      ))}
                    </select>
                  </label>
                ) : null}
              </div>
            );
          })}
    </div>
  ) : null;

  const whoCard = !masterViewActive ? (
    <details className="card pl" open={oneWindow}>
      <summary>
        <span>
          <b>{context === "lk" ? "Данные заказчика" : "Ваши данные"}</b>
          <small>Попадут в предложение, необязательно</small>
        </span>
        <IcChevronRight className="i" aria-hidden />
      </summary>
      <div className="g2" style={{ marginTop: 14 }}>
        <label className="f">
          {context === "lk" ? "Заказчик" : "Имя"}
          <input
            value={w.obj.client}
            onChange={(e) => w.setObj({ ...w.obj, client: e.target.value })}
          />
        </label>
        <label className="f">
          Телефон
          <input
            inputMode="tel"
            value={w.obj.phone}
            onChange={(e) => w.setObj({ ...w.obj, phone: e.target.value })}
          />
        </label>
        <label className="f f--wide">
          Адрес объекта
          <input
            value={w.obj.address}
            onChange={(e) => w.setObj({ ...w.obj, address: e.target.value })}
          />
        </label>
      </div>
    </details>
  ) : null;

  const aside =
    resAsideVisible ? (
      <aside className="res__side">
        <div className="sumc">
          <span className="eyebrow">Итого</span>
          <div className="sumc__total">
            {w.formatRub(showInstallUi ? w.grandTotal : w.calcTotals.total)}
          </div>
          {showInstallUi ? (
            <dl className="sumc__rows">
              {w.installOnly ? (
                <div>
                  <dt>Проёмов</dt>
                  <dd>{w.openings.length}</dd>
                </div>
              ) : (
                <div>
                  <dt>
                    Товары
                    {w.calcTotals.dp ? `, скидка ${w.calcTotals.dp} %` : ""}
                  </dt>
                  <dd>{w.formatRub(w.calcTotals.total)}</dd>
                </div>
              )}
              <div>
                <dt>Услуги{svcAdjNote}</dt>
                <dd>{w.formatRub(w.svcTotals.total)}</dd>
              </div>
            </dl>
          ) : (
            <>
              <dl className="sumc__rows">
                <div>
                  <dt>Без скидки</dt>
                  <dd>{w.formatRub(w.calcTotals.sum)}</dd>
                </div>
                <div>
                  <dt>Скидка {w.calcTotals.dp ? `${w.calcTotals.dp} %` : ""}</dt>
                  <dd>{w.calcTotals.dsc ? `− ${w.formatRub(w.calcTotals.dsc)}` : "—"}</dd>
                </div>
              </dl>
              {w.calcTotals.dsc ? (
                <div className="sumc__gain">
                  <IcCheck className="i" aria-hidden /> Выгода клиента:{" "}
                  {w.formatRub(w.calcTotals.dsc)}
                </div>
              ) : null}
            </>
          )}
          {showInstallUi ? (
            w.grandNone ? (
              <div className="sumc__warn">
                Цена не задана: {w.grandNone} поз. Сумма посчитана без них.
              </div>
            ) : null
          ) : w.calcTotals.none ? (
            <div className="sumc__warn">
              Цена не задана: {w.calcTotals.none} поз. Сумма посчитана без них.
            </div>
          ) : null}
          {!w.installOnly ? (
            <label className="sumc__disc">
              <span>{showInstallUi ? "Скидка на товары, %" : "Скидка, %"}</span>
              <span className="unit">
                <input
                  data-disc
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={100}
                  value={w.disc}
                  placeholder="0"
                  onChange={(e) => w.setDisc(e.target.value)}
                />
                <i>%</i>
              </span>
            </label>
          ) : null}
        </div>
        <div className="res__edit">
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => onGoStep(2)}>
            <IcPencil className="i" /> {showInstallUi ? "Изменить замер" : "Изменить проёмы"}
          </button>
          {!w.installOnly ? (
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => onGoStep(3)}>
              <IcDoorOpen className="i" /> Изменить двери
            </button>
          ) : null}
          {!w.installOnly && w.variants.length < 2 ? (
            <button
              type="button"
              className="btn btn--ghost btn--sm res__add"
              onClick={onAddCompareVariant}
            >
              <IcPlus className="i" /> Добавить вариант для сравнения
            </button>
          ) : null}
          {context === "lk" && quoteId && !oneWindow ? (
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              data-testid="door-new-quote"
              onClick={onStartNewQuote}
            >
              Новый расчёт
            </button>
          ) : null}
        </div>
      </aside>
    ) : null;

  const purchaseCard = buyViewActive ? (
    <DoorPurchaseResultCard
      rows={w.displayRows}
      model={w.curModel}
      catalogModelId={purchaseCatalogModelId}
      accessories={w.accessories}
      picks={w.accessoryPicks}
      draftByKey={purchaseDraft}
      onDraftChange={(draftKey, value) =>
        setPurchaseDraft((prev) => ({ ...prev, [draftKey]: value }))
      }
      formatRub={w.formatRub}
      onCopyList={onCopyPurchaseList}
    />
  ) : null;

  const crewCard = crewViewActive ? (
    <DoorCrewResultCard
      lines={crewLines}
      rooms={crewRooms}
      draftByKey={crewDraft}
      onDraftChange={(draftKey, value) =>
        setCrewDraft((prev) => ({ ...prev, [draftKey]: value }))
      }
      formatRub={w.formatRub}
      onCopyTask={onCopyCrewTask}
    />
  ) : null;

  const profitCard = profitViewActive ? (
    <DoorProfitResultCard readiness={profitReadiness} formatRub={w.formatRub} />
  ) : null;

  const masterCard = purchaseCard ?? crewCard ?? profitCard;

  const mainStacked = (
    <>
      {specCard}
      {measureGapsCard}
      {showSvc ? (
        <DoorServicesCard
          w={w}
          ratesLink={context === "lk"}
          onOpenRates={() => w.setSubView("rates")}
          onRetryRates={doorRatesLoad?.onRetry}
        />
      ) : null}
      {perCard}
      {whoCard}
    </>
  );

  const pane = (id: DoorStep4TabId, children: ReactNode) => (
    <div
      key={id}
      ref={(el) => {
        paneRefs.current[id] = el;
      }}
      className={`res__pane${tab === id ? " is-on" : ""}`}
      data-pane={id}
    >
      {children}
    </div>
  );

  const mainTabbed = (
    <>
      <div className="res__tabs" role="group" aria-label="Части расчёта" data-testid="res-tabs">
        {tabDefs.map((d) => (
          <button
            key={d.id}
            type="button"
            className={d.id === tab ? "is-on" : ""}
            aria-pressed={d.id === tab}
            data-testid={`res-tab-${d.id}`}
            onClick={() => setTab(d.id)}
          >
            {d.label}
          </button>
        ))}
      </div>
      {showCmp
        ? pane(
            "cmp",
            <div className="cmp" id="cmp">
              <DoorCompareSection w={w} oneWindow={oneWindow} />
            </div>,
          )
        : null}
      {showGoods ? pane("goods", specCard) : null}
      {showSvc
        ? pane(
            "svc",
            <>
              {measureGapsCard}
              <DoorServicesCard
                w={w}
                ratesLink={context === "lk"}
                onOpenRates={() => w.setSubView("rates")}
                onRetryRates={doorRatesLoad?.onRetry}
              />
            </>,
          )
        : null}
      {pane("per", perCard)}
      {pane("who", whoCard)}
    </>
  );

  return (
    <section className="scr">
      {context !== "lk" ? (
        <>
          <span className="eyebrow">Шаг 4 из 4 · {STEPS[3]}</span>
          <h1>Расчёт готов</h1>
          <p className="lead">
            {w.installOnly
              ? `${w.openings.length} проёмов · замер для установки`
              : `${w.curModel?.name ?? ""}${w.curModel?.maker ? ` · ${w.curModel.maker}` : ""} · ${w.openings.length} проёмов`}
          </p>
          {canShowPurchaseView ? (
            <DoorResultViewToggle
              view={resultView}
              onChange={setResultView}
              className="res-view-toggle ch-seg"
            />
          ) : null}
        </>
      ) : null}
      {!oneWindow && showCmp ? (
        <div className="cmp" id="cmp">
          <DoorCompareSection w={w} />
        </div>
      ) : (
        <div className="cmp" id="cmp" />
      )}
      <div
        className={`res${w.installOnly ? " res--install-only" : ""}${showInstallUi ? " res--with-services" : ""}${masterViewActive ? " res--buy res--master" : ""}`}
      >
        {aside}
        <div className="res__main">
          {masterViewActive && oneWindow
            ? masterCard
            : masterViewActive
              ? masterCard
              : oneWindow
                ? mainTabbed
                : mainStacked}
        </div>
      </div>
    </section>
  );
}