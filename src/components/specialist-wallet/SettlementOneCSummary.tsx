import { formatMoneyRub } from "@/lib/history-format";
import type { OneCReconciliationSummary } from "@/lib/specialist-settlements/ledger";
import { settlementPeriodNetBalance } from "@/lib/specialist-settlements/period";
import hubStyles from "@/components/settlements/settlements.module.css";
import recStyles from "@/components/specialist-wallet/specialist-wallet.module.css";

type Props = {
  summary: OneCReconciliationSummary;
  incomingOnly?: boolean;
  onPartnerClick?: (counterpartyId: string, counterpartyName: string) => void;
};

export function SettlementOneCSummary({
  summary,
  incomingOnly = false,
  onPartnerClick,
}: Props) {
  if (summary.rows.length === 0) return null;

  const showPayable = !incomingOnly;
  const showNet = showPayable;

  const groupAttrs = (row: OneCReconciliationSummary["rows"][number]) =>
    showPayable
      ? {
          "data-g1": "Партнёр должен вам",
          "data-g2": "Вы должны партнёру",
        }
      : { "data-g1": "Партнёр должен вам" };

  function confirmedCell(label: string, value: number, pending = false, strong = false) {
    const className = [
      !value ? recStyles.settlement1cZero : "",
      pending && value ? recStyles.settlement1cPending : "",
    ]
      .filter(Boolean)
      .join(" ");
    const body = strong ? <strong>{formatMoneyRub(value)}</strong> : formatMoneyRub(value);
    return (
      <td data-group={label} data-label={pending ? "В ожидании" : "Подтверждено"} className={className}>
        {body}
      </td>
    );
  }

  function netCell(
    receivableConfirmed: number,
    payableConfirmed: number,
    strong = false,
  ) {
    if (!showNet) return null;
    const net = settlementPeriodNetBalance(receivableConfirmed, payableConfirmed);
    return (
      <td
        className={`${recStyles.settlement1cNet} ${recStyles[`recNetTone_${net.tone}`] ?? ""}`}
        data-label="Итого"
        data-testid="settlement-1c-net"
      >
        {strong ? <strong>{net.short}</strong> : net.short}
      </td>
    );
  }

  function partnerNameCell(row: OneCReconciliationSummary["rows"][number]) {
    const inn = row.counterpartyInn?.trim();
    if (onPartnerClick) {
      return (
        <button
          type="button"
          className={recStyles.recPartnerLink}
          data-testid="settlement-1c-partner"
          title="Открыть сверку с партнёром"
          onClick={() => onPartnerClick(row.counterpartyId, row.counterpartyName)}
        >
          {row.counterpartyName}
          <span aria-hidden="true"> ›</span>
        </button>
      );
    }
    return row.counterpartyName;
  }

  return (
    <section className={recStyles.settlement1cBlock} data-testid="settlement-1c">
      <div className={recStyles.recSectionHead}>
        <h4 className={hubStyles.settlement1cTitle}>Сводка для сверки с 1С</h4>
        <span className={recStyles.recHint}>
          {onPartnerClick
            ? "Нажмите на партнёра — откроется сверка с ним и акт сверки. "
            : ""}
          Те же колонки — в Excel, лист «Партнёры»
        </span>
      </div>
      <div className={recStyles.settlement1cScroll}>
        <table className={recStyles.settlement1cTable}>
          <thead>
            <tr>
              <th rowSpan={2} scope="col">
                Контрагент
              </th>
              <th colSpan={2} scope="colgroup">
                Партнёр должен вам
              </th>
              {showPayable ? (
                <th colSpan={2} scope="colgroup">
                  Вы должны партнёру
                </th>
              ) : null}
              {showNet ? (
                <th rowSpan={2} scope="col" className={recStyles.settlement1cNetHead}>
                  Итого
                </th>
              ) : null}
            </tr>
            <tr>
              <th scope="col">Подтверждено</th>
              <th scope="col">В ожидании</th>
              {showPayable ? (
                <>
                  <th scope="col">Подтверждено</th>
                  <th scope="col">В ожидании</th>
                </>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {summary.rows.map((row) => (
              <tr key={row.counterpartyId} {...groupAttrs(row)}>
                <th scope="row">
                  {partnerNameCell(row)}
                  {row.counterpartyInn?.trim() ? (
                    <small>ИНН {row.counterpartyInn.trim()}</small>
                  ) : null}
                </th>
                {confirmedCell("Партнёр должен вам", row.receivableConfirmed)}
                {confirmedCell("Партнёр должен вам", row.receivablePending, true)}
                {showPayable ? (
                  <>
                    {confirmedCell("Вы должны партнёру", row.payableConfirmed)}
                    {confirmedCell("Вы должны партнёру", row.payablePending, true)}
                  </>
                ) : null}
                {netCell(row.receivableConfirmed, row.payableConfirmed)}
              </tr>
            ))}
            {summary.rows.length > 1 ? (
              <tr className={recStyles.settlement1cTotal} {...groupAttrs(summary.rows[0]!)}>
                <th scope="row">Итого</th>
                {confirmedCell("Партнёр должен вам", summary.totals.receivableConfirmed, false, true)}
                {confirmedCell(
                  "Партнёр должен вам",
                  summary.totals.receivablePending,
                  true,
                  true,
                )}
                {showPayable ? (
                  <>
                    {confirmedCell(
                      "Вы должны партнёру",
                      summary.totals.payableConfirmed,
                      false,
                      true,
                    )}
                    {confirmedCell(
                      "Вы должны партнёру",
                      summary.totals.payablePending,
                      true,
                      true,
                    )}
                  </>
                ) : null}
                {netCell(
                  summary.totals.receivableConfirmed,
                  summary.totals.payableConfirmed,
                  true,
                )}
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
      {showNet ? (
        <p className={recStyles.recHint} data-testid="settlement-1c-net-note">
          «Итого» — разница подтверждённых сумм: кто кому остаётся должен. «В ожидании» не входит.
          Взаимозачёт сам не проводится.
        </p>
      ) : (
        <p className={hubStyles.settlement1cFootnote}>
          «В ожидании» не входит в подтверждённый долг и не считается долгом в сверке. Показано
          отдельно, чтобы сумма совпадала с остатком в 1С.
        </p>
      )}
    </section>
  );
}