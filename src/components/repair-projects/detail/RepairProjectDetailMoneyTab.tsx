"use client";

import { useCallback, useEffect, useState } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RtPill } from "@/components/repair-projects/RtPill";
import { RepairProjectCustomerPaymentDialog } from "@/components/repair-projects/money/RepairProjectCustomerPaymentDialog";
import { RepairProjectFundTable } from "@/components/repair-projects/money/RepairProjectFundTable";
import { RepairProjectMoneyStats } from "@/components/repair-projects/money/RepairProjectMoneyStats";
import { RepairProjectShowCustomerToggle } from "@/components/repair-projects/shared/RepairProjectShowCustomerToggle";
import {
  deleteRepairProjectCustomerPayment,
  fetchRepairProjectMoney,
  patchRepairProjectFundEntry,
  patchRepairProjectStageExpense,
  postRepairProjectCustomerPayment,
} from "@/lib/repair-projects/api";
import type { RepairProjectDetailResponse } from "@/lib/repair-projects/detail-types";
import { formatIsoDateRu, formatRub } from "@/lib/repair-projects/format";
import {
  executorMoneyStatCards,
  leadMoneyStatCards,
  moneyCanMutate,
  myPayStatusLabel,
} from "@/lib/repair-projects/money-logic";
import { viewerSeesAmount } from "@/lib/repair-projects/sees-logic";
import type { RepairProjectMoneyResponse } from "@/lib/repair-projects/money-types";

type Props = {
  projectId: string;
  detail: RepairProjectDetailResponse;
  onSay: (message: string | null) => void;
  /** Увеличить после поручения с fundSum, чтобы подтянуть фонд. */
  reloadKey?: number;
};

export function RepairProjectDetailMoneyTab({ projectId, detail, onSay, reloadKey = 0 }: Props) {
  const [money, setMoney] = useState<RepairProjectMoneyResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);

  const isLead = detail.viewer.isLead;
  const canMutate = moneyCanMutate(isLead, detail.r.state);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchRepairProjectMoney(projectId);
      setMoney(res);
    } catch {
      onSay("Не удалось загрузить вкладку «Деньги».");
      setMoney(null);
    } finally {
      setLoading(false);
    }
  }, [projectId, onSay]);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  const runMoney = async (fn: () => Promise<RepairProjectMoneyResponse>) => {
    setBusy(true);
    try {
      setMoney(await fn());
      return true;
    } catch {
      onSay("Не удалось сохранить изменения.");
      return false;
    } finally {
      setBusy(false);
    }
  };

  if (loading && !money) {
    return <p className="muted" data-testid="rt-money-loading">Загрузка…</p>;
  }
  if (!money) return null;

  const executorSeesAmount = viewerSeesAmount(isLead, detail.viewer.sees);
  const stats = isLead
    ? leadMoneyStatCards(money)
    : executorMoneyStatCards(money, { hideAssignedPay: !executorSeesAmount });

  return (
    <div className="stack rt-tabbody" data-testid="rt-tab-body-money">
      <RepairProjectMoneyStats cards={stats} />

      {!isLead ? (
        <>
          {!executorSeesAmount ? (
            <section className="panel stack" data-testid="rt-pay-closed">
              <h3>Моя оплата</h3>
              <p className="muted">Сумму за работу ведущий вам не открыл.</p>
            </section>
          ) : (
          <section className="panel stack">
            <h3>Моя оплата</h3>
            {(money.myPay?.rows ?? []).length ? (
              money.myPay!.rows.map((row) => (
                <div key={row.id} className="rt-row" data-testid="rt-my-pay-row">
                  <div className="rt-row-main">
                    <strong>
                      {row.stageName} · {row.workLabel}
                    </strong>
                    <small>Сумму назначил ведущий проекта</small>
                  </div>
                  <strong className="rt-sum">{formatRub(row.assignedSum)}</strong>
                  <RtPill tone={row.paidSum >= row.assignedSum && row.assignedSum ? "good" : ""}>
                    {myPayStatusLabel(row.assignedSum, row.paidSum)}
                  </RtPill>
                </div>
              ))
            ) : (
              <p className="muted">Строка фонда для вас пока не назначена.</p>
            )}
            <small>
              Вы видите только свою строку фонда оплаты. Суммы других исполнителей, общая смета и
              оплаты заказчика вам не показываются.
            </small>
          </section>
          )}
          <section className="panel stack">
            <h3>Мои расходы</h3>
            {money.expenses.length ? (
              money.expenses.map((e) => (
                <div key={e.id} className="rt-row">
                  <div className="rt-row-main">
                    <strong>{e.title}</strong>
                    <small>
                      {e.stageName} · {formatIsoDateRu(e.date) ?? e.date}
                      {e.hasBill ? " · чек приложен" : ""}
                    </small>
                  </div>
                  <strong className="rt-sum">{formatRub(e.sum)}</strong>
                </div>
              ))
            ) : (
              <p className="muted">Расходы вносятся внутри этапа.</p>
            )}
            <small>Ваши расходы видит ведущий. Что показать заказчику, решает он.</small>
          </section>
        </>
      ) : (
        <>
          <section className="panel stack" data-testid="rt-customer-payments">
            <div className="row between">
              <h3>Оплаты заказчика</h3>
              {canMutate ? (
                <RtButton
                  className="rt-btn-sm"
                  variant="ghost"
                  disabled={busy}
                  data-testid="rt-payment-add"
                  onClick={() => setPaymentOpen(true)}
                >
                  <RtIconByName name="plus" />
                  Отметить оплату
                </RtButton>
              ) : null}
            </div>
            {(money.customerPayments ?? []).length ? (
              money.customerPayments!.map((p, index) => {
                const title =
                  p.comment?.trim() || (index === 0 ? "Аванс по смете" : "Оплата по смете");
                const dateLabel = formatIsoDateRu(p.date) ?? p.date;
                return (
                  <div key={p.id} className="rt-row" data-testid="rt-customer-payment-row">
                    <div className="rt-row-main">
                      <strong>{title}</strong>
                      <small>
                        {dateLabel} · отметили вы, заказчик подтвердил
                      </small>
                    </div>
                    <strong className="rt-sum">{formatRub(p.sum)}</strong>
                    <RtPill tone="good">Видит заказчик</RtPill>
                    {canMutate ? (
                      <RtButton
                        className="rt-btn-sm"
                        variant="ghost"
                        disabled={busy}
                        onClick={() =>
                          void runMoney(() =>
                            deleteRepairProjectCustomerPayment(projectId, p.id),
                          )
                        }
                      >
                        Удалить
                      </RtButton>
                    ) : null}
                  </div>
                );
              })
            ) : (
              <p className="muted">Оплат пока нет.</p>
            )}
          </section>

          <section className="panel stack" data-testid="rt-money-expenses">
            <h3>Расходы и материалы</h3>
            {money.expenses.length ? (
              money.expenses.map((e) => (
                <div key={e.id} className="rt-row">
                  <div className="rt-row-main">
                    <strong>{e.title}</strong>
                    <small>
                      {e.stageName} · {formatIsoDateRu(e.date) ?? e.date} · внёс: {e.authorName}
                      {e.hasBill ? " · чек приложен" : ""}
                    </small>
                  </div>
                  <strong className="rt-sum">{formatRub(e.sum)}</strong>
                  {canMutate ? (
                    <RepairProjectShowCustomerToggle
                      checked={e.showToCustomer}
                      disabled={busy}
                      onChange={(showToCustomer) =>
                        void (async () => {
                          setBusy(true);
                          try {
                            await patchRepairProjectStageExpense(projectId, e.stageId, e.id, {
                              showToCustomer,
                            });
                            await load();
                          } catch {
                            onSay("Не удалось обновить видимость расхода.");
                          } finally {
                            setBusy(false);
                          }
                        })()
                      }
                    />
                  ) : null}
                </div>
              ))
            ) : (
              <p className="muted">Расходы вносятся внутри этапа.</p>
            )}
            <small>
              Заказчик видит только расходы с отметкой «Показать заказчику». Остальное остаётся вашим
              внутренним учётом.
            </small>
          </section>

          {money.fund ? (
            <section className="panel stack" data-testid="rt-fund">
              <h3>Фонд оплаты мастерам</h3>
              <p className="muted">
                Вы сами вносите сумму по каждому типу работ и каждому ответственному. Формулы нет.
                Заказчик фонд не видит, мастер видит только свою строку.
              </p>
              {money.fund.rows.length ? (
                <RepairProjectFundTable
                  rows={money.fund.rows}
                  totals={money.fund.totals}
                  editable={canMutate}
                  onPatch={(fundId, patch) =>
                    void runMoney(() => patchRepairProjectFundEntry(projectId, fundId, patch))
                  }
                />
              ) : (
                <p className="muted">Фонд пока пуст. Строки добавляются внутри этапа.</p>
              )}
            </section>
          ) : null}
        </>
      )}

      <p className="notice small" data-testid="rt-money-disclaimer">
        {money.disclaimer}
      </p>

      <RepairProjectCustomerPaymentDialog
        open={paymentOpen}
        busy={busy}
        onClose={() => setPaymentOpen(false)}
        onSubmit={(body) =>
          runMoney(() =>
            postRepairProjectCustomerPayment(projectId, {
              sum: body.sum,
              date: body.date,
              comment: body.comment || null,
            }),
          )
        }
      />
    </div>
  );
}