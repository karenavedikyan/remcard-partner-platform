import { formatMoneyRub } from "@/lib/history-format";
import type { OneCReconciliationSummary } from "@/lib/specialist-settlements/ledger";
import hubStyles from "@/components/settlements/settlements.module.css";

type Props = {
  summary: OneCReconciliationSummary;
  incomingOnly?: boolean;
};

export function SettlementOneCSummary({ summary, incomingOnly = false }: Props) {
  if (summary.rows.length === 0) return null;

  const showPayable = !incomingOnly;

  return (
    <section className={hubStyles.settlement1c} data-testid="settlement-1c">
      <h4 className={hubStyles.settlement1cTitle}>Сводка для сверки с 1С</h4>
      <p className={hubStyles.settlement1cLead}>
        По каждому контрагенту: подтверждённый долг и суммы, которые ещё ждут согласования. Эти же
        колонки идут в файле Excel, лист «Партнёры».
      </p>
      <div className={hubStyles.settlement1cScroll}>
        <table className={hubStyles.settlement1cTable}>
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
              <tr key={row.counterpartyId}>
                <th scope="row">
                  {row.counterpartyName}
                  {row.counterpartyInn?.trim() ? (
                    <small className={hubStyles.settlement1cInn}>ИНН {row.counterpartyInn.trim()}</small>
                  ) : null}
                </th>
                <td>{formatMoneyRub(row.receivableConfirmed)}</td>
                <td>{formatMoneyRub(row.receivablePending)}</td>
                {showPayable ? (
                  <>
                    <td>{formatMoneyRub(row.payableConfirmed)}</td>
                    <td>{formatMoneyRub(row.payablePending)}</td>
                  </>
                ) : null}
              </tr>
            ))}
            <tr className={hubStyles.settlement1cTotalRow}>
              <th scope="row">Итого</th>
              <td>
                <strong>{formatMoneyRub(summary.totals.receivableConfirmed)}</strong>
              </td>
              <td>
                <strong>{formatMoneyRub(summary.totals.receivablePending)}</strong>
              </td>
              {showPayable ? (
                <>
                  <td>
                    <strong>{formatMoneyRub(summary.totals.payableConfirmed)}</strong>
                  </td>
                  <td>
                    <strong>{formatMoneyRub(summary.totals.payablePending)}</strong>
                  </td>
                </>
              ) : null}
            </tr>
          </tbody>
        </table>
      </div>
      <p className={hubStyles.settlement1cFootnote}>
        «В ожидании» не входит в подтверждённый долг и не считается долгом в сверке. Показано
        отдельно, чтобы сумма совпадала с остатком в 1С.
      </p>
    </section>
  );
}