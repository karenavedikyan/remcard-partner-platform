import Link from "next/link";
import { useMemo, type ReactNode } from "react";
import { formatMoneyRub } from "@/lib/history-format";
import { settlementAccrualHref, settlementPurchaseHref } from "@/lib/settlements-links";
import type { SettlementObligation } from "@/lib/settlements-types";
import {
  formatReconciliationCalendarDate,
  formatReconciliationEventTime,
  reconciliationPresets,
  settlementPeriodEventTitle,
  settlementPeriodNetBalance,
  validateReconciliationPeriod,
  type ReconciliationPeriod,
  type ReconciliationPresetId,
  type SettlementPeriodFlow,
  type SettlementPeriodEvent,
  type SettlementPeriodResponse,
} from "@/lib/specialist-settlements/period";
import { Button } from "@/components/ui/Button";
import recStyles from "@/components/specialist-wallet/specialist-wallet.module.css";
import hubStyles from "@/components/settlements/settlements.module.css";

const FLOW_COLUMNS = [
  ["opening", "На начало", "Долг на начало периода", ""],
  ["obligations", "Начислено", "Новые обязательства", "plus"],
  ["payments", "Выплачено", "Подтверждённые выплаты", "minus"],
  ["cancellations", "Отменено", "Отмены и возвраты", "minus"],
] as const;

type DirectionRow = {
  id: "receivable" | "payable";
  label: string;
  flow: SettlementPeriodFlow;
};

type Props = {
  incomingOnly?: boolean;
  partner: { counterpartyId: string; counterpartyName: string } | null;
  period: ReconciliationPeriod;
  onPeriodChange: (patch: Partial<ReconciliationPeriod>) => void;
  data: SettlementPeriodResponse | null;
  events: SettlementPeriodEvent[];
  eventsTotal: number;
  loading?: boolean;
  loadError?: string;
  obligationsIndex: Map<string, SettlementObligation>;
  afterBalance?: ReactNode;
};

function flowCellClass(
  amount: number,
  op: string,
  styles: typeof recStyles,
): string {
  return [
    op === "plus" ? styles.flowPlus : op === "minus" ? styles.flowMinus : "",
    !amount ? styles.flowZero : "",
  ]
    .filter(Boolean)
    .join(" ");
}

function eventKey(event: SettlementPeriodEvent): string {
  return `${event.direction}-${event.type}-${event.at}-${event.obligationId}`;
}

export function SettlementPeriodReconciliation({
  incomingOnly = false,
  partner,
  period,
  onPeriodChange,
  data,
  events,
  eventsTotal,
  loading = false,
  loadError = "",
  obligationsIndex,
  afterBalance = null,
}: Props) {
  const periodError = validateReconciliationPeriod(period.from, period.to);
  const showPayable = !incomingOnly;

  const directions = useMemo((): DirectionRow[] => {
    if (!data) {
      const empty: SettlementPeriodFlow = {
        opening: 0,
        obligations: 0,
        payments: 0,
        cancellations: 0,
        closing: 0,
      };
      return showPayable
        ? [
            { id: "receivable", label: "Партнёр должен вам", flow: empty },
            { id: "payable", label: "Вы должны партнёру", flow: empty },
          ]
        : [{ id: "receivable", label: "Партнёр должен вам", flow: empty }];
    }

    if (partner) {
      const row = data.byCounterparty.find((r) => r.counterpartyId === partner.counterpartyId);
      const empty: SettlementPeriodFlow = {
        opening: 0,
        obligations: 0,
        payments: 0,
        cancellations: 0,
        closing: 0,
      };
      const receivable = row?.receivable ?? empty;
      const payable = row?.payable ?? empty;
      return showPayable
        ? [
            { id: "receivable", label: "Партнёр должен вам", flow: receivable },
            { id: "payable", label: "Вы должны партнёру", flow: payable },
          ]
        : [{ id: "receivable", label: "Партнёр должен вам", flow: receivable }];
    }

    return showPayable
      ? [
          { id: "receivable", label: "Партнёр должен вам", flow: data.receivable },
          { id: "payable", label: "Вы должны партнёру", flow: data.payable },
        ]
      : [{ id: "receivable", label: "Партнёр должен вам", flow: data.receivable }];
  }, [data, incomingOnly, partner, showPayable]);

  const net = useMemo(() => {
    if (!showPayable || directions.length < 2) return null;
    const receivable = directions.find((d) => d.id === "receivable")?.flow.closing ?? 0;
    const payable = directions.find((d) => d.id === "payable")?.flow.closing ?? 0;
    return settlementPeriodNetBalance(receivable, payable, !partner);
  }, [directions, partner, showPayable]);

  const title = partner ? `Сверка с партнёром ${partner.counterpartyName}` : "Сверка за период";

  const lead = partner
    ? `${incomingOnly ? "Только ваши расчёты к получению." : "Оба направления отдельно."} По всем расчётам этого партнёра, независимо от поиска и фильтров вкладки «Обязательства». Это сводка. Документ для подписи — кнопка «Акт сверки».`
    : "Сводка по всем учебным расчётам кабинета за выбранный период. Демо, без юридической силы.";

  const presets = reconciliationPresets();

  return (
    <section className={recStyles.settlementReconciliation} data-testid="settlement-reconciliation">
      <header className={recStyles.recHead}>
        <div>
          <h3 className={hubStyles.groupTitle}>{title}</h3>
          {!periodError ? (
            <p className={recStyles.recRange}>
              {formatReconciliationCalendarDate(period.from)} —{" "}
              {formatReconciliationCalendarDate(period.to)}
            </p>
          ) : null}
        </div>
      </header>

      <div className={recStyles.recPeriod}>
        <label className={recStyles.recDate}>
          <span>С</span>
          <input
            type="date"
            required
            aria-label="Начало периода"
            data-testid="reconciliation-from"
            value={period.from}
            onChange={(e) => onPeriodChange({ from: e.target.value })}
          />
        </label>
        <label className={recStyles.recDate}>
          <span>По</span>
          <input
            type="date"
            required
            aria-label="Конец периода включительно"
            data-testid="reconciliation-to"
            value={period.to}
            onChange={(e) => onPeriodChange({ to: e.target.value })}
          />
        </label>
        <div className={recStyles.recPresets} role="group" aria-label="Быстрый выбор периода">
          {presets.map(([id, label, range]) => (
            <Button
              key={id}
              type="button"
              variant="secondary"
              data-testid={id === "month" ? "reconciliation-reset" : `reconciliation-preset:${id}`}
              aria-pressed={range.from === period.from && range.to === period.to}
              onClick={() => onPeriodChange(range)}
            >
              {label}
            </Button>
          ))}
        </div>
      </div>

      {periodError ? (
        <p role="alert" className={hubStyles.error} data-testid="reconciliation-error">
          {periodError}
        </p>
      ) : (
        <>
          {loadError ? (
            <p className={hubStyles.error} role="alert">
              {loadError}
            </p>
          ) : null}
          {loading ? <p className={hubStyles.loading}>Загружаем сверку…</p> : null}
          <div className={recStyles.recBalance} data-testid="reconciliation-balance">
            <table className={recStyles.recBalanceTable}>
              <thead>
                <tr>
                  <th scope="col">
                    <span className={recStyles.recSr}>Направление</span>
                  </th>
                  {FLOW_COLUMNS.map(([, label, full]) => (
                    <th key={label} scope="col" title={full}>
                      {label}
                    </th>
                  ))}
                  <th scope="col" title="Долг на конец периода">
                    На конец
                  </th>
                </tr>
              </thead>
              <tbody>
                {directions.map((direction) => (
                  <tr key={direction.id} data-testid={`reconciliation-${direction.id}`}>
                    <th scope="row">{direction.label}</th>
                    {FLOW_COLUMNS.map(([key, label, , op]) => (
                      <td
                        key={key}
                        data-label={label}
                        className={flowCellClass(direction.flow[key], op, recStyles)}
                      >
                        <span
                          {...(key === "opening" || key === "payments"
                            ? {
                                "data-testid": `reconciliation-${direction.id}-${key}`,
                              }
                            : {})}
                        >
                          {formatMoneyRub(direction.flow[key])}
                        </span>
                      </td>
                    ))}
                    <td data-label="На конец" className={recStyles.recEnd}>
                      <strong data-testid={`reconciliation-${direction.id}-closing`}>
                        {formatMoneyRub(direction.flow.closing)}
                      </strong>
                    </td>
                  </tr>
                ))}
              </tbody>
              {net ? (
                <tfoot>
                  <tr
                    className={`${recStyles.recNetLine} ${recStyles[`recNetTone_${net.tone}`] ?? ""}`}
                    data-testid="reconciliation-net"
                  >
                    <th scope="row" colSpan={2}>
                      <span>Итого на конец периода</span>
                    </th>
                    <td colSpan={4}>
                      <strong>{net.text}</strong>
                    </td>
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>

          {afterBalance}

          <section className={recStyles.recOps}>
            <div className={recStyles.recSectionHead}>
              <h4>Операции за период · {eventsTotal}</h4>
            </div>
            <div
              className={`${recStyles.settlementReconciliationEvents} ${hubStyles.list}`}
              data-testid="reconciliation-events"
            >
              {events.length === 0 ? (
                <div className={hubStyles.empty}>
                  <h4>За этот период операций нет</h4>
                  <p>
                    Начальный и конечный долг могут быть ненулевыми, если обязательства возникли
                    раньше.
                  </p>
                </div>
              ) : (
                events.map((event) => {
                  const { shortDate, shortTime } = formatReconciliationEventTime(event.at);
                  const meta = [
                    event.direction === "receivable" ? "Мне должны" : "Я должен",
                    partner ? "" : event.counterpartyName,
                  ]
                    .filter(Boolean)
                    .join(" · ");
                  const obligation = obligationsIndex.get(event.obligationId);
                  return (
                    <article
                      key={eventKey(event)}
                      className={`${recStyles.settlementReconciliationEvent} ${
                        event.type === "cancel" ? recStyles.eventCancel : ""
                      }`}
                    >
                      <details>
                        <summary className={recStyles.settlementReconciliationEventTop}>
                          <time className={recStyles.recOpDate}>
                            {shortDate}
                            <small>{shortTime}</small>
                          </time>
                          <span className={recStyles.recOpMain}>
                            <strong>{settlementPeriodEventTitle(event.type)}</strong>
                            <small>{meta}</small>
                            <small className={hubStyles.meta}>{event.orderId}</small>
                          </span>
                          <strong className={recStyles.recOpSum}>
                            {event.type === "obligation" ? "+" : "−"}
                            {formatMoneyRub(event.amount)}
                          </strong>
                        </summary>
                        <div className={hubStyles.recordDetail}>
                          {obligation ? (
                            <div className={hubStyles.actions}>
                              <Link
                                href={settlementAccrualHref(obligation)}
                                className={hubStyles.linkButton}
                              >
                                Начисление
                              </Link>
                              <Link
                                href={settlementPurchaseHref(obligation)}
                                className={hubStyles.linkButton}
                              >
                                Покупка
                              </Link>
                            </div>
                          ) : (
                            <p className={hubStyles.meta}>
                              Заказ: {event.orderId} · ID начисления: {event.obligationId}
                            </p>
                          )}
                        </div>
                      </details>
                    </article>
                  );
                })
              )}
            </div>
          </section>
        </>
      )}

      <div className={recStyles.recMore}>
        <details className={recStyles.recHow} data-testid="reconciliation-how">
          <summary>Как считается</summary>
          <p className={recStyles.recFormula} data-testid="reconciliation-formula">
            Долг на начало + новые обязательства − подтверждённые выплаты − отмены = долг на конец
          </p>
          <p className={hubStyles.note}>{lead}</p>
          {!periodError ? (
            <>
              <p className={hubStyles.note}>
                Период: {formatReconciliationCalendarDate(period.from)} —{" "}
                {formatReconciliationCalendarDate(period.to)}. Отбор по датам событий: обязательств,
                фактически подтверждённых выплат и отмен. Все даты в МСК; учебный снимок на
                14.10.2026.
              </p>
              <p className={hubStyles.note}>
                Начальный долг + новые обязательства − подтверждённые выплаты − отменённые
                обязательства = конечный долг. Скидка клиенту не списывается из долга повторно.
                Несогласованные обязательства и запросы без подтверждения в расчёт не входят.
              </p>
              <p className={hubStyles.note}>
                «В ожидании» не входит в подтверждённый долг и не считается долгом в сверке. Показано
                отдельно, чтобы сумма совпадала с остатком в 1С.
              </p>
            </>
          ) : null}
          <p className={hubStyles.note}>
            Сверка ничего не оплачивает и не подтверждает за партнёра. Данные вымышленные;
            реального согласования акта и выгрузки пока нет.
          </p>
        </details>
      </div>
    </section>
  );
}

export type { ReconciliationPresetId, ReconciliationPeriod };