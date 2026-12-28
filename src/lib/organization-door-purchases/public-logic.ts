import type {
  OrganizationDoorPurchaseAnswerAvailability,
  OrganizationDoorPurchaseStatus,
  PublicDoorPurchaseGetResponse,
  PublicDoorPurchaseLine,
} from "@/lib/organization-door-purchases/types";
import { formatDoorQuoteRub } from "@/lib/organization-door-quotes/copy";

export const DOOR_PURCHASE_PUBLIC_AVAILABILITY_OPTIONS: ReadonlyArray<
  readonly [OrganizationDoorPurchaseAnswerAvailability, string]
> = [
  ["yes", "В наличии"],
  ["order", "Под заказ"],
  ["no", "Нет"],
] as const;

export function publicDoorPurchaseQtyLabel(line: PublicDoorPurchaseLine): string {
  const qty =
    Number.isInteger(line.qty) ? String(line.qty) : String(line.qty).replace(".", ",");
  const unit = line.unit?.trim() || "шт";
  return `${qty} ${unit}`;
}

export function publicDoorPurchasePriceLabel(line: PublicDoorPurchaseLine): string {
  const unit = line.unit?.trim() || "ед.";
  return `Цена за ${unit}, ₽`;
}

export function parsePublicDoorPurchasePrice(raw: string): number | null {
  const t = raw.trim().replace(/\s/g, "").replace(",", ".");
  if (!t) return null;
  const n = Number(t);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n);
}

export function publicDoorPurchaseLineSum(
  line: PublicDoorPurchaseLine,
  priceRaw: string,
  availability: OrganizationDoorPurchaseAnswerAvailability,
): string {
  if (availability === "no") return "—";
  const price = parsePublicDoorPurchasePrice(priceRaw);
  if (price == null || price <= 0) return "—";
  return formatDoorQuoteRub(Math.round(price * line.qty));
}

export function publicDoorPurchaseSellerTotal(
  lines: PublicDoorPurchaseLine[],
  prices: Record<string, number>,
  availability: Record<string, OrganizationDoorPurchaseAnswerAvailability>,
): number {
  return lines.reduce((sum, line) => {
    const av = availability[line.k] ?? "yes";
    if (av === "no") return sum;
    const price = prices[line.k];
    if (typeof price !== "number" || !Number.isFinite(price) || price < 0) return sum;
    return sum + Math.round(price * line.qty);
  }, 0);
}

export function publicDoorPurchaseReadonlyTotal(data: PublicDoorPurchaseGetResponse): string {
  if (!data.answer) return "—";
  const total = publicDoorPurchaseSellerTotal(
    data.lines,
    data.answer.prices,
    data.answer.availability,
  );
  return total > 0 ? formatDoorQuoteRub(total) : "—";
}

export type PublicDoorPurchaseLineDraft = {
  k: string;
  price: string;
  availability: OrganizationDoorPurchaseAnswerAvailability;
};

export function emptyPublicDoorPurchaseLineDrafts(
  lines: PublicDoorPurchaseLine[],
): PublicDoorPurchaseLineDraft[] {
  return lines.map((line) => ({
    k: line.k,
    price: "",
    availability: "yes",
  }));
}

export function draftsFromPublicDoorPurchaseAnswer(
  data: PublicDoorPurchaseGetResponse,
): PublicDoorPurchaseLineDraft[] {
  const answer = data.answer;
  if (!answer) return emptyPublicDoorPurchaseLineDrafts(data.lines);
  return data.lines.map((line) => {
    const av = answer.availability[line.k] ?? "yes";
    const priceNum = answer.prices[line.k];
    const price =
      av === "no" || priceNum == null || !Number.isFinite(priceNum)
        ? ""
        : String(Math.round(priceNum));
    return { k: line.k, price, availability: av };
  });
}

export function validatePublicDoorPurchaseAnswer(input: {
  lines: PublicDoorPurchaseLine[];
  drafts: PublicDoorPurchaseLineDraft[];
  term: string;
  invoice: File | null;
}): { ok: true } | { ok: false; message: string; missKeys?: string[] } {
  if (!input.invoice) {
    return { ok: false, message: "Приложите счёт (PDF, JPG или PNG)." };
  }
  const term = input.term.trim();
  if (!term) {
    return { ok: false, message: "Укажите срок поставки или готовности." };
  }
  const missKeys: string[] = [];
  for (const line of input.lines) {
    const draft = input.drafts.find((d) => d.k === line.k);
    if (!draft) {
      missKeys.push(line.k);
      continue;
    }
    if (draft.availability === "no") continue;
    const price = parsePublicDoorPurchasePrice(draft.price);
    if (price == null || price <= 0) missKeys.push(line.k);
  }
  if (missKeys.length) {
    return {
      ok: false,
      message: "Укажите цену для каждой позиции, кроме отмеченных как «Нет».",
      missKeys,
    };
  }
  return { ok: true };
}

export function buildPublicDoorPurchaseAnswerFormData(input: {
  lines: PublicDoorPurchaseLine[];
  drafts: PublicDoorPurchaseLineDraft[];
  term: string;
  invoice: File;
}): FormData {
  const prices: Record<string, number> = {};
  const availability: Record<string, OrganizationDoorPurchaseAnswerAvailability> = {};
  for (const line of input.lines) {
    const draft = input.drafts.find((d) => d.k === line.k);
    const av = draft?.availability ?? "yes";
    availability[line.k] = av;
    if (av === "no") continue;
    const price = parsePublicDoorPurchasePrice(draft?.price ?? "");
    if (price != null && price > 0) prices[line.k] = price;
  }
  const formData = new FormData();
  formData.append("prices", JSON.stringify(prices));
  formData.append("availability", JSON.stringify(availability));
  formData.append("term", input.term.trim());
  formData.append("invoice", input.invoice, input.invoice.name);
  return formData;
}

export function publicDoorPurchaseCanEdit(status: OrganizationDoorPurchaseStatus): boolean {
  return status === "sent";
}

export function publicDoorPurchaseCanMarkShipped(status: OrganizationDoorPurchaseStatus): boolean {
  return status === "paid";
}

export function publicDoorPurchaseStatusMessage(
  status: OrganizationDoorPurchaseStatus,
): string | null {
  switch (status) {
    case "invoiced":
      return "Ответ отправлен. Ожидаем подтверждение оплаты от покупателя.";
    case "paid":
      return "Оплата подтверждена. Отметьте отгрузку, когда передадите заказ.";
    case "shipped":
      return "Отгружено. Покупатель подтвердит получение в кабинете.";
    case "received":
      return "Заявка закрыта: покупатель подтвердил получение.";
    case "off":
      return "Заявка отменена";
    default:
      return null;
  }
}

export function publicDoorPurchaseFromLabel(from: string | null): string {
  if (from?.trim()) return from.trim();
  return "не указан";
}