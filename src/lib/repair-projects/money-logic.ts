import type { RepairProjectMoneyResponse } from "@/lib/repair-projects/money-types";
import { formatRub } from "@/lib/repair-projects/format";

export type MoneyStatCard = {
  label: string;
  value: string;
  hint?: string;
};

export function moneyCanMutate(isLead: boolean, projectState: string): boolean {
  return isLead && projectState !== "done";
}

export function leadMoneyStatCards(money: RepairProjectMoneyResponse): MoneyStatCard[] {
  const s = money.summary;
  const cards: MoneyStatCard[] = [
    {
      label: s.planLabel,
      value: s.plan != null ? formatRub(s.plan) : "—",
    },
    {
      label: "Получено от заказчика",
      value: formatRub(s.received ?? 0),
      hint:
        s.receivedRemaining != null && s.plan != null
          ? `осталось ${formatRub(s.receivedRemaining)}`
          : undefined,
    },
    {
      label: "Расходы",
      value: formatRub(s.spent),
    },
  ];
  if (money.fund) {
    cards.push({
      label: "Фонд оплаты мастерам",
      value: formatRub(money.fund.totals.assigned),
      hint: `выплачено ${formatRub(money.fund.totals.paid)}`,
    });
  }
  return cards;
}

export function executorMoneyStatCards(
  money: RepairProjectMoneyResponse,
  options?: { hideAssignedPay?: boolean },
): MoneyStatCard[] {
  const s = money.summary;
  const cards: MoneyStatCard[] = [
    {
      label: s.planLabel,
      value: s.plan != null ? formatRub(s.plan) : "—",
      hint: "по моей части",
    },
  ];
  if (!options?.hideAssignedPay) {
    cards.push(
      {
        label: "Назначено мне",
        value: s.myAssigned != null ? formatRub(s.myAssigned) : "—",
        hint: s.myAssigned ? undefined : "сумму вносит ведущий",
      },
      {
        label: "Получено мной",
        value: formatRub(s.myPaid ?? 0),
        hint:
          s.myRemainder != null && s.myAssigned != null
            ? `осталось ${formatRub(s.myRemainder)}`
            : undefined,
      },
    );
  }
  cards.push({
    label: "Мои расходы",
    value: formatRub(s.spent),
  });
  return cards;
}

export function myPayStatusLabel(assigned: number, paid: number): string {
  if (!assigned) return "Не выплачено";
  if (paid >= assigned) return "Выплачено";
  if (paid > 0) return "Выплачено частично";
  return "Не выплачено";
}

export function parseMoneyInput(raw: string): number {
  const n = Math.round(
    Number(String(raw).replace(/\s/g, "").replace(",", ".")) || 0,
  );
  return Math.max(0, n);
}