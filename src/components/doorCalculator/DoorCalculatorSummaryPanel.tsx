"use client";

import { useCallback, useEffect, useState } from "react";
import { RemcardApiError } from "@/lib/api-client";
import { fetchOrganizationDoorCalcSummary } from "@/lib/organization-door-calc-summary/api";
import {
  formatDoorCalcSummaryCount,
  formatDoorCalcSummaryShareOptional,
  formatRub,
} from "@/lib/organization-door-calc-summary/format";
import type {
  DoorCalcSummaryBySourceRow,
  DoorCalcSummaryPeriod,
  DoorCalcSummaryResponse,
} from "@/lib/organization-door-calc-summary/types";
import {
  DOOR_CALC_SUMMARY_SOURCE_ORDER,
  doorCalcSummarySourceLabel,
} from "@/lib/organization-door-calc-summary/source-labels";
import { IcChevronRight, IcInfo } from "@/components/doorCalculator/DoorWizardIcons";

const PERIODS: Array<{ id: DoorCalcSummaryPeriod; label: string }> = [
  { id: "all", label: "Всё время" },
  { id: "0", label: "Сегодня" },
  { id: "7", label: "7 дней" },
  { id: "30", label: "30 дней" },
];

type Props = {
  active: boolean;
  reloadToken: number;
};

function StatCard({
  testId,
  label,
  value,
  lines,
}: {
  testId: string;
  label: string;
  value: string;
  lines: string[];
}) {
  return (
    <article className="cd-st" data-testid={testId}>
      <small>{label}</small>
      <strong>{value}</strong>
      {lines.filter(Boolean).map((line) => (
        <span key={line}>{line}</span>
      ))}
    </article>
  );
}

function FunnelArrow({ text }: { text?: string | null }) {
  return (
    <div className="cd-st-go" aria-hidden="true">
      <IcChevronRight className="i" aria-hidden />
      {text ? <small>{text}</small> : null}
    </div>
  );
}

function summaryHintText(data: DoorCalcSummaryResponse): string {
  const parts = [
    "Стрелки показывают долю: сколько обращений дошло до просчёта и сколько просчётов стало заказом.",
  ];
  if (data.orders.withoutCalc) {
    parts.push("Заказы без просчёта в долю не входят.");
  }
  parts.push("Записи из корзины не считаются.");
  return parts.join(" ");
}

function sortBySourceRows(rows: DoorCalcSummaryBySourceRow[]): DoorCalcSummaryBySourceRow[] {
  const order = new Map<string, number>(
    DOOR_CALC_SUMMARY_SOURCE_ORDER.map((id, i) => [id, i]),
  );
  return [...rows].sort(
    (a, b) =>
      (order.get(a.source) ?? 99) - (order.get(b.source) ?? 99) ||
      a.source.localeCompare(b.source),
  );
}

function visibleBySourceRows(rows: DoorCalcSummaryBySourceRow[]): DoorCalcSummaryBySourceRow[] {
  return sortBySourceRows(rows).filter(
    (row) => row.appeals > 0 || row.calculations > 0 || row.orders > 0,
  );
}

function formatSourceAppealsCell(source: string, appeals: number): string {
  if (source === "none") return "—";
  return formatDoorCalcSummaryCount(appeals);
}

export function DoorCalculatorSummaryPanel({ active, reloadToken }: Props) {
  const [period, setPeriod] = useState<DoorCalcSummaryPeriod>("all");
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [data, setData] = useState<DoorCalcSummaryResponse | null>(null);

  const load = useCallback(async () => {
    setState("loading");
    try {
      const res = await fetchOrganizationDoorCalcSummary(period);
      setData(res);
      setState("ready");
    } catch (caught) {
      if (caught instanceof RemcardApiError && (caught.status === 403 || caught.status === 404)) {
        setData(null);
        setState("ready");
        return;
      }
      setState("error");
    }
  }, [period]);

  useEffect(() => {
    if (!active) return;
    void load();
  }, [active, load, reloadToken]);

  if (state === "loading") {
    return <p className="muted">Загрузка…</p>;
  }

  if (state === "error") {
    return (
      <section className="ch-empty" data-testid="cd-st-load-error">
        <p>Не удалось загрузить сводку. Проверьте связь и попробуйте снова.</p>
        <button type="button" className="ch-retry" data-testid="cd-st-retry" onClick={() => void load()}>
          Повторить
        </button>
      </section>
    );
  }

  if (!data) {
    return (
      <section className="ch-empty" data-testid="cd-st-empty">
        <p className="muted">Сводка недоступна.</p>
      </section>
    );
  }

  const direct = data.orders.withoutCalc;
  const appealsCalcArrow =
    data.appeals.total > 0
      ? formatDoorCalcSummaryShareOptional(data.appeals.appealsWithCalculationShare) ?? "—"
      : "—";
  const quoteOrderArrow = formatDoorCalcSummaryShareOptional(data.calculations.quoteToOrderShare);
  const proposalsFromCalc = formatDoorCalcSummaryShareOptional(
    data.documents.proposalsFromCalcShare,
  );
  const kpLines = proposalsFromCalc ? [`из просчётов: ${proposalsFromCalc}`] : [];
  const ordersLines = [
    formatRub(data.orders.sum),
    `в работе: ${data.orders.inWork} · выполнено: ${data.orders.completed}`,
    direct ? `без просчёта: ${direct}` : "",
  ];

  const employeeRows = data.employees.filter(
    (e) => e.calculations > 0 || e.orders > 0,
  );
  const sourceRows = visibleBySourceRows(data.bySources);

  return (
    <div className="ch ch--embed cd cd-stats" data-ch-embed data-testid="calc-stats-embed">
      <div className="ch-filters" data-testid="cd-st-per">
        {PERIODS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            className={`ch-chip${period === id ? " is-on" : ""}`}
            data-testid={`cd-st-per-${id}`}
            aria-pressed={period === id}
            onClick={() => setPeriod(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <section className="cd-funnel" data-testid="cd-funnel">
        <StatCard
          testId="cd-st-appeals"
          label="Обращения"
          value={formatDoorCalcSummaryCount(data.appeals.total)}
          lines={[`новых: ${data.appeals.new}`]}
        />
        <FunnelArrow text={appealsCalcArrow} />
        <StatCard
          testId="cd-st-quotes"
          label="Просчёты"
          value={formatDoorCalcSummaryCount(data.calculations.count)}
          lines={[
            formatRub(data.calculations.sum),
            `клиент думает: ${data.calculations.clientThinking} · отказ: ${data.calculations.lost}`,
          ]}
        />
        <FunnelArrow text={quoteOrderArrow} />
        <StatCard testId="cd-st-orders" label="Заказы" value={formatDoorCalcSummaryCount(data.orders.count)} lines={ordersLines} />
      </section>

      <p className="ch-hint">
        <IcInfo className="i" aria-hidden />
        <span>{summaryHintText(data)}</span>
      </p>

      <section className="cd-docsrow" data-testid="cd-st-docs">
        <StatCard
          testId="cd-st-kp"
          label="КП клиентам"
          value={formatDoorCalcSummaryCount(data.documents.proposalsToClients)}
          lines={kpLines}
        />
        <StatCard
          testId="cd-st-buys"
          label="Заявки продавцам"
          value={formatDoorCalcSummaryCount(data.documents.sellerRequests.count)}
          lines={[
            formatRub(data.documents.sellerRequests.sum),
            `ждут ответа или оплаты: ${data.documents.sellerRequests.waiting}`,
          ]}
        />
        <StatCard
          testId="cd-st-tasks"
          label="Задания монтажникам"
          value={formatDoorCalcSummaryCount(data.documents.crewTasks.count)}
          lines={[
            formatRub(data.documents.crewTasks.sum),
            `не назначено: ${data.documents.crewTasks.unassigned} · в работе: ${data.documents.crewTasks.inWork}`,
          ]}
        />
      </section>

      {sourceRows.length ? (
        <section className="panel cd-tblbox" data-testid="cd-st-src">
          <h3>По источникам</h3>
          <div className="cd-tblwrap">
            <table className="cd-tbl">
              <thead>
                <tr>
                  <th>Источник</th>
                  <th className="is-num">Обращения</th>
                  <th className="is-num">Просчёты</th>
                  <th className="is-num">Заказы</th>
                  <th className="is-num">Сумма заказов</th>
                </tr>
              </thead>
              <tbody>
                {sourceRows.map((row) => (
                  <tr key={row.source}>
                    <td>{doorCalcSummarySourceLabel(row.source)}</td>
                    <td className="is-num">{formatSourceAppealsCell(row.source, row.appeals)}</td>
                    <td className="is-num">{formatDoorCalcSummaryCount(row.calculations)}</td>
                    <td className="is-num">{formatDoorCalcSummaryCount(row.orders)}</td>
                    <td className="is-num">{formatRub(row.ordersSum)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {employeeRows.length ? (
        <section className="panel cd-tblbox" data-testid="cd-st-by">
          <h3>По сотрудникам</h3>
          <div className="cd-tblwrap">
            <table className="cd-tbl">
              <thead>
                <tr>
                  <th>Сотрудник</th>
                  <th className="is-num">Просчёты</th>
                  <th className="is-num">Заказы</th>
                  <th className="is-num">Сумма заказов</th>
                  <th className="is-num">В заказ</th>
                </tr>
              </thead>
              <tbody>
                {employeeRows.map((row) => (
                  <tr key={row.userId}>
                    <td>{row.name}</td>
                    <td className="is-num">{formatDoorCalcSummaryCount(row.calculations)}</td>
                    <td className="is-num">{formatDoorCalcSummaryCount(row.orders)}</td>
                    <td className="is-num">{formatRub(row.ordersSum)}</td>
                    <td className="is-num">
                      {formatDoorCalcSummaryShareOptional(row.ordersShare) ?? ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </div>
  );
}