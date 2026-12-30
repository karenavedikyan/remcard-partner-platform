export type DoorCalcQuoteFromList = "orders" | "quotes" | "buys" | "tasks";

const FROM_LIST = new Set<string>(["orders", "quotes", "buys", "tasks"]);

export const DOOR_CALC_QUOTE_FROM_LABEL: Record<DoorCalcQuoteFromList, string> = {
  orders: "Все заказы",
  quotes: "Все просчёты",
  buys: "Все закупки",
  tasks: "Все задания",
};

export function parseDoorCalcQuoteFromList(raw: string | null | undefined): DoorCalcQuoteFromList | null {
  if (!raw) return null;
  return FROM_LIST.has(raw) ? (raw as DoorCalcQuoteFromList) : null;
}

export function doorCalculatorQuoteOpenHref(
  quoteId: string,
  opts?: { from?: DoorCalcQuoteFromList; view?: "buy" },
): string {
  const params = new URLSearchParams();
  params.set("quote", quoteId);
  if (opts?.from) params.set("from", opts.from);
  if (opts?.view === "buy") params.set("view", "buy");
  return `/doors-calculator?${params.toString()}`;
}

export function doorCalculatorOrderCalcOpenHref(orderId: string): string {
  const params = new URLSearchParams();
  params.set("order", orderId);
  params.set("from", "orders");
  return `/doors-calculator?${params.toString()}`;
}