import { RemcardApiError, remcardFetch } from "@/lib/api-client";
import { formatMoneyRub } from "@/lib/history-format";
import { isIsoCalendarDate, mskCalendarDateFromInstant, MSK_TIME_ZONE } from "./mskCalendar";

export type SettlementPeriodFlow = {
  opening: number;
  obligations: number;
  payments: number;
  cancellations: number;
  closing: number;
};

export type SettlementPeriodEvent = {
  obligationId: string;
  orderId: string;
  counterpartyId: string;
  counterpartyName: string;
  direction: "receivable" | "payable";
  type: "obligation" | "payment" | "cancel";
  at: string;
  amount: number;
};

export type SettlementPeriodByCounterparty = {
  counterpartyId: string;
  counterpartyName: string;
  receivable: SettlementPeriodFlow;
  payable: SettlementPeriodFlow;
};

export type SettlementPeriodResponse = {
  from: string;
  to: string;
  receivable: SettlementPeriodFlow;
  payable: SettlementPeriodFlow;
  byCounterparty: SettlementPeriodByCounterparty[];
  events: SettlementPeriodEvent[];
  excluded: {
    count: number;
    reasons: Array<{ reason: string; count: number }>;
  };
};

export type ReconciliationPeriod = {
  from: string;
  to: string;
};

export type SettlementPeriodNetTone = "in" | "out" | "zero";

export type SettlementPeriodNetBalance = {
  net: number;
  tone: SettlementPeriodNetTone;
  text: string;
  short: string;
};

const RECONCILIATION_INVALID_COPY =
  "Укажите обе даты. Начало периода не должно быть позже окончания.";

export function mskTodayIso(): string {
  return (
    mskCalendarDateFromInstant(new Date().toISOString()) ??
    new Date().toISOString().slice(0, 10)
  );
}

function isoUtcMonthStart(year: number, monthIndex: number): string {
  return new Date(Date.UTC(year, monthIndex, 1)).toISOString().slice(0, 10);
}

export function reconciliationDefaults(today: string = mskTodayIso()): ReconciliationPeriod {
  const [y, m] = today.split("-").map(Number);
  return { from: isoUtcMonthStart(y, m - 1), to: today };
}

export type ReconciliationPresetId = "month" | "prev" | "quarter" | "year";

export function reconciliationPresets(
  today: string = mskTodayIso(),
): ReadonlyArray<readonly [ReconciliationPresetId, string, ReconciliationPeriod]> {
  const [y, m] = today.split("-").map(Number);
  const start = (yy: number, mm: number) => isoUtcMonthStart(yy, mm);
  const endOfPreviousMonth = new Date(Date.UTC(y, m - 1, 0)).toISOString().slice(0, 10);
  return [
    ["month", "Этот месяц", { from: start(y, m - 1), to: today }],
    ["prev", "Прошлый месяц", { from: start(y, m - 2), to: endOfPreviousMonth }],
    ["quarter", "3 месяца", { from: start(y, m - 3), to: today }],
    ["year", "Год", { from: start(y, 0), to: today }],
  ] as const;
}

export function validateReconciliationPeriod(from: string, to: string): string | null {
  if (!from || !to || !isIsoCalendarDate(from) || !isIsoCalendarDate(to) || from > to) {
    return RECONCILIATION_INVALID_COPY;
  }
  return null;
}

export function settlementPeriodNetBalance(
  receivableClosing: number,
  payableClosing: number,
  many = false,
): SettlementPeriodNetBalance {
  const net = Math.round((receivableClosing - payableClosing) * 100) / 100;
  const money = (v: number) => formatMoneyRub(v);
  if (net > 0) {
    return {
      net,
      tone: "in",
      text: `${many ? "Партнёры должны вам" : "Партнёр должен вам"} ${money(net)}`,
      short: `Вам должны ${money(net)}`,
    };
  }
  if (net < 0) {
    return {
      net,
      tone: "out",
      text: `${many ? "Вы должны партнёрам" : "Вы должны партнёру"} ${money(-net)}`,
      short: `Вы должны ${money(-net)}`,
    };
  }
  return {
    net,
    tone: "zero",
    text: `${money(0)} · в расчёте`,
    short: money(0),
  };
}

export type FetchSettlementPeriodOptions = {
  branchId?: string | null;
};

export async function fetchSettlementPeriod(
  from: string,
  to: string,
  options?: FetchSettlementPeriodOptions,
): Promise<SettlementPeriodResponse> {
  const qs = new URLSearchParams({ from, to });
  const branchId = options?.branchId?.trim();
  if (branchId) qs.set("branchId", branchId);
  try {
    return await remcardFetch<SettlementPeriodResponse>(
      `/api/pro/wallet/settlements/period?${qs.toString()}`,
    );
  } catch (error) {
    if (error instanceof RemcardApiError && error.status === 400) {
      throw new RemcardApiError(400, RECONCILIATION_INVALID_COPY);
    }
    throw error;
  }
}

export function formatReconciliationCalendarDate(value: string): string {
  if (!value) return "Не согласован";
  return value.slice(0, 10).split("-").reverse().join(".");
}

export function formatReconciliationEventTime(at: string): { line: string; shortDate: string; shortTime: string } {
  if (!at || !Number.isFinite(Date.parse(at))) {
    return { line: "Не указана", shortDate: "", shortTime: "" };
  }
  const line = `${new Intl.DateTimeFormat("ru-RU", {
    timeZone: MSK_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(at))} МСК`;
  const [datePart, timePart] = line.split(", ");
  return {
    line,
    shortDate: (datePart ?? "").slice(0, 5),
    shortTime: (timePart ?? "").replace(" МСК", ""),
  };
}

export function settlementPeriodEventTitle(type: SettlementPeriodEvent["type"]): string {
  if (type === "obligation") return "Возникло обязательство";
  if (type === "cancel") return "Обязательство отменено";
  return "Получение подтверждено";
}