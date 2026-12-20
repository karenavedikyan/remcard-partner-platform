"use client";

import { useEffect, useRef, type RefObject } from "react";
import {
  settlementActDayFromIso,
  settlementActMirrorSums,
  settlementActMoney,
  settlementActOurDisplayName,
  settlementActPartyReqLine,
  settlementActPeriodLabel,
  settlementActSaldoCells,
} from "@/lib/specialist-settlements/settlement-act-format";
import type { SettlementActPayload } from "@/lib/specialist-settlements/settlement-act-types";
import sheetStyles from "@/components/specialist-wallet/settlement-act-sheet.module.css";

const ACT_FOOTNOTE =
  "Сформировано в RemCard. В акт входят подтверждённые обязательства и выплаты; суммы «в ожидании» не включены.";

type Props = {
  data: SettlementActPayload;
};

function SumCells({
  cells,
  keepZero,
}: {
  cells: ReturnType<typeof settlementActMirrorSums>;
  keepZero: boolean;
}) {
  const render = (value: number, testAttr: string) => (
    <td
      className={!value && !keepZero ? sheetStyles.zero : undefined}
      data-t={testAttr}
    >
      {value || keepZero ? settlementActMoney(value) : ""}
    </td>
  );
  return (
    <>
      {render(cells.ourDt, "our-dt")}
      {render(cells.ourKt, "our-kt")}
      <td className={sheetStyles.gap} />
      {render(cells.partnerDt, "p-dt")}
      {render(cells.partnerKt, "p-kt")}
    </>
  );
}

function ActPartyBlock({
  label,
  name,
  inn,
  kpp,
}: {
  label: string;
  name: string;
  inn?: string;
  kpp?: string;
}) {
  const req = settlementActPartyReqLine({ name, inn, kpp });
  return (
    <div className={sheetStyles.actParty}>
      <small>{label}</small>
      {name.trim() ? <b>{name}</b> : null}
      {req ? <span>{req}</span> : null}
    </div>
  );
}

function useActPageFit(containerRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    const fit = () => {
      const pages = root.querySelectorAll<HTMLElement>(`.${sheetStyles.page}`);
      const k = Math.min(1, (root.clientWidth - 16) / 794);
      pages.forEach((page) => {
        page.style.setProperty("--act-fit", k.toFixed(3));
      });
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [containerRef]);
}

export function SettlementActSheet({ data }: Props) {
  const pagesRef = useRef<HTMLDivElement>(null);
  useActPageFit(pagesRef);

  const ourLabel = settlementActOurDisplayName(data.our);
  const partnerLabel = data.partner.name.trim() || "Сторона 2";
  const period = settlementActPeriodLabel(data.from, data.to);

  return (
    <div
      ref={pagesRef}
      className={sheetStyles.pages}
      data-testid="settlement-act-pages"
    >
      <article className={sheetStyles.page} data-testid="settlement-act-page">
        <header className={sheetStyles.actTop}>
          <div>
            <h1>Акт сверки взаимных расчётов</h1>
            <p data-testid="settlement-act-period">за период {period}</p>
          </div>
          <span className={sheetStyles.actMark}>RemCard</span>
        </header>

        <section className={sheetStyles.actParties} data-testid="settlement-act-parties">
          <ActPartyBlock
            label="Сторона 1"
            name={data.our.name}
            inn={data.our.inn}
            kpp={data.our.kpp}
          />
          <ActPartyBlock
            label="Сторона 2"
            name={data.partner.name}
            inn={data.partner.inn}
            kpp={data.partner.kpp}
          />
        </section>

        <p className={sheetStyles.actLead}>
          Стороны составили настоящий акт о том, что состояние взаимных расчётов по данным учёта
          следующее:
        </p>

        <table className={sheetStyles.actTable} data-testid="settlement-act-table">
          <colgroup>
            <col className={sheetStyles.colDate} />
            <col />
            <col className={sheetStyles.colSum} />
            <col className={sheetStyles.colSum} />
            <col className={sheetStyles.colGap} />
            <col className={sheetStyles.colSum} />
            <col className={sheetStyles.colSum} />
          </colgroup>
          <thead>
            <tr>
              <th rowSpan={2}>Дата</th>
              <th rowSpan={2} className={sheetStyles.l}>
                Документ
              </th>
              <th colSpan={2} className={sheetStyles.grp}>
                По данным {ourLabel}, ₽
              </th>
              <th rowSpan={2} className={sheetStyles.gap} />
              <th colSpan={2} className={sheetStyles.grp}>
                По данным {partnerLabel}, ₽
              </th>
            </tr>
            <tr>
              <th>Дебет</th>
              <th>Кредит</th>
              <th>Дебет</th>
              <th>Кредит</th>
            </tr>
          </thead>
          <tbody>
            <tr className={sheetStyles.sum} data-testid="settlement-act-opening">
              <td colSpan={2}>Сальдо на {settlementActDayFromIso(data.from)}</td>
              <SumCells cells={settlementActSaldoCells(data.opening)} keepZero />
            </tr>
            {data.rows.length === 0 ? (
              <tr>
                <td colSpan={7} className={sheetStyles.l}>
                  За период операций нет.
                </td>
              </tr>
            ) : (
              data.rows.map((row, index) => (
                <tr key={`${row.date}-${row.doc}-${index}`} data-testid="settlement-act-row">
                  <td>{row.date}</td>
                  <td className={sheetStyles.l}>{row.doc}</td>
                  <SumCells cells={settlementActMirrorSums(row.dt, row.kt)} keepZero={false} />
                </tr>
              ))
            )}
            <tr className={sheetStyles.sum} data-testid="settlement-act-turnover">
              <td colSpan={2}>Обороты за период</td>
              <SumCells cells={settlementActMirrorSums(data.dt, data.kt)} keepZero />
            </tr>
            <tr className={`${sheetStyles.sum} ${sheetStyles.end}`} data-testid="settlement-act-closing">
              <td colSpan={2}>Сальдо на {settlementActDayFromIso(data.to)}</td>
              <SumCells cells={settlementActSaldoCells(data.closing)} keepZero />
            </tr>
          </tbody>
        </table>

        <p className={sheetStyles.actResult} data-testid="settlement-act-result">
          {data.conclusion}
        </p>

        <section className={sheetStyles.actSign} data-testid="settlement-act-sign">
          {[ourLabel, partnerLabel].map((name) => (
            <div key={name}>
              <b>От {name}</b>
              <div className={sheetStyles.signLines}>
                <i>подпись</i>
                <i>фамилия, инициалы</i>
              </div>
              <p className={sheetStyles.mp}>М. П.</p>
            </div>
          ))}
        </section>

        <p className={sheetStyles.actFoot}>{ACT_FOOTNOTE}</p>
      </article>
    </div>
  );
}