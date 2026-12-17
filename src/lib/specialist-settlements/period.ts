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

function moneyCents(value: number): number {
  return Math.round(value * 100);
}

function fromMoneyCents(cents: number): number {
  return Math.round(cents) / 100;
}

function sumFlow(a: SettlementPeriodFlow, b: SettlementPeriodFlow): SettlementPeriodFlow {
  return {
    opening: fromMoneyCents(moneyCents(a.opening) + moneyCents(b.opening)),
    obligations: fromMoneyCents(moneyCents(a.obligations) + moneyCents(b.obligations)),
    payments: fromMoneyCents(moneyCents(a.payments) + moneyCents(b.payments)),
    cancellations: fromMoneyCents(moneyCents(a.cancellations) + moneyCents(b.cancellations)),
    closing: fromMoneyCents(moneyCents(a.closing) + moneyCents(b.closing)),
  };
}

function eventSortKey(at: string): number {
  const parsed = Date.parse(at);
  return Number.isFinite(parsed) ? parsed : 0;
}

function sortEventsNewestFirst(events: SettlementPeriodEvent[]): SettlementPeriodEvent[] {
  return [...events].sort((a, b) => eventSortKey(b.at) - eventSortKey(a.at));
}

/** Складывает ответы period API по филиалам (суммы — в копейках). */
export function mergeSettlementPeriodResponses(
  responses: SettlementPeriodResponse[],
): SettlementPeriodResponse {
  if (responses.length === 0) {
    throw new Error("mergeSettlementPeriodResponses: empty input");
  }
  if (responses.length === 1) {
    return responses[0]!;
  }

  const first = responses[0]!;
  let receivable = { ...first.receivable };
  let payable = { ...first.payable };
  const byCounterparty = new Map<string, SettlementPeriodByCounterparty>();
  let events: SettlementPeriodEvent[] = [...first.events];
  let excludedCount = first.excluded.count;
  const excludedReasons = new Map<string, number>();

  for (const { reason, count } of first.excluded.reasons) {
    excludedReasons.set(reason, (excludedReasons.get(reason) ?? 0) + count);
  }

  const seedCounterparty = (row: SettlementPeriodByCounterparty) => {
    byCounterparty.set(row.counterpartyId, {
      counterpartyId: row.counterpartyId,
      counterpartyName: row.counterpartyName,
      receivable: { ...row.receivable },
      payable: { ...row.payable },
    });
  };

  for (const row of first.byCounterparty) {
    seedCounterparty(row);
  }

  for (const chunk of responses.slice(1)) {
    receivable = sumFlow(receivable, chunk.receivable);
    payable = sumFlow(payable, chunk.payable);
    events = events.concat(chunk.events);
    excludedCount += chunk.excluded.count;
    for (const { reason, count } of chunk.excluded.reasons) {
      excludedReasons.set(reason, (excludedReasons.get(reason) ?? 0) + count);
    }

    for (const row of chunk.byCounterparty) {
      const existing = byCounterparty.get(row.counterpartyId);
      if (!existing) {
        seedCounterparty(row);
        continue;
      }
      if (row.counterpartyName.trim()) {
        existing.counterpartyName = row.counterpartyName;
      }
      existing.receivable = sumFlow(existing.receivable, row.receivable);
      existing.payable = sumFlow(existing.payable, row.payable);
    }
  }

  return {
    from: first.from,
    to: first.to,
    receivable,
    payable,
    byCounterparty: [...byCounterparty.values()].sort((a, b) =>
      a.counterpartyName.localeCompare(b.counterpartyName, "ru"),
    ),
    events: sortEventsNewestFirst(events),
    excluded: {
      count: excludedCount,
      reasons: [...excludedReasons.entries()].map(([reason, count]) => ({ reason, count })),
    },
  };
}

export function mskTodayIso(): string {
  const day = mskCalendarDateFromInstant(new Date().toISOString());
  if (!day) {
    throw new Error("Unable to resolve MSK calendar date.");
  }
  return day;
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

function normalizeBranchIds(ids?: string[] | null): string[] {
  if (!ids?.length) return [];
  return [...new Set(ids.map((id) => id.trim()).filter(Boolean))].sort();
}

export type FetchSettlementPeriodOptions = {
  /** Org staff: fetch each granted branch via ?branchId= and merge. */
  walletLedgerBranchIds?: string[] | null;
};

async function fetchSettlementPeriodUnscoped(
  from: string,
  to: string,
): Promise<SettlementPeriodResponse> {
  const qs = new URLSearchParams({ from, to });
  return remcardFetch<SettlementPeriodResponse>(
    `/api/pro/wallet/settlements/period?${qs.toString()}`,
  );
}

async function fetchSettlementPeriodForBranch(
  from: string,
  to: string,
  branchId: string,
): Promise<SettlementPeriodResponse> {
  const qs = new URLSearchParams({ from, to, branchId });
  return remcardFetch<SettlementPeriodResponse>(
    `/api/pro/wallet/settlements/period?${qs.toString()}`,
  );
}

export async function fetchSettlementPeriod(
  from: string,
  to: string,
  options?: FetchSettlementPeriodOptions,
): Promise<SettlementPeriodResponse> {
  if (options && "walletLedgerBranchIds" in options) {
    const branchIds = normalizeBranchIds(options.walletLedgerBranchIds);
    if (branchIds.length === 0) {
      throw new RemcardApiError(403, "Нет филиалов для просмотра расчётов.");
    }
    if (branchIds.length === 1) {
      return fetchSettlementPeriodForBranch(from, to, branchIds[0]!);
    }
    const responses = await Promise.all(
      branchIds.map((branchId) => fetchSettlementPeriodForBranch(from, to, branchId)),
    );
    return mergeSettlementPeriodResponses(responses);
  }
  return fetchSettlementPeriodUnscoped(from, to);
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