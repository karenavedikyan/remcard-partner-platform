import { daysRu, formatRub, pluralRu } from "@/lib/repair-projects/format";
import type {
  MaterialRequestLine,
  MaterialRequestReplyDto,
  MaterialRequestReplyLine,
} from "@/lib/repair-projects/purchase-types";

/** Единица из подписи количества («2 шт» → «шт») для заголовка колонки цены на /m. */
export function materialPublicUnitFromQty(qty: string | null): string {
  if (!qty?.trim()) return "ед.";
  const match = qty.trim().match(/[\d\s,.]+\s*(.+)$/u);
  return match?.[1]?.trim() || "ед.";
}

export function materialPublicPriceLabel(qty: string | null): string {
  return `Цена за ${materialPublicUnitFromQty(qty)}, ₽`;
}

export const MATERIAL_PUBLIC_DECLINE_REASONS = [
  "Не можем поставить",
  "Не доставляем по этому адресу",
  "Не успеем к сроку",
  "Нет таких товаров",
  "Другая причина",
] as const;

export const REPLY_STOCK_OPTIONS = [
  ["yes", "В наличии"],
  ["sub", "Замена"],
  ["no", "Нет"],
] as const;

export const REPLY_READY_DAY_OPTIONS = [
  ["0", "сегодня"],
  ["1", "завтра"],
  ["2", "через 2 дня"],
  ["3", "через 3 дня"],
  ["5", "через 5 дней"],
  ["7", "через неделю"],
] as const;

export type ReplyCompareRow = {
  key: string;
  title: string;
  qtyLabel: string;
};

export type ActiveMaterialReply = MaterialRequestReplyDto & { declined?: false };

export function materialRequestHasCompare(status: string): boolean {
  return status === "replied" || status === "chosen" || status === "bought";
}

export function compareReplies(replies: MaterialRequestReplyDto[]): ActiveMaterialReply[] {
  return replies.filter((r): r is ActiveMaterialReply => !r.declined);
}

export function declinedMaterialReplies(
  replies: MaterialRequestReplyDto[],
): MaterialRequestReplyDto[] {
  return replies.filter((r) => r.declined);
}

export function formatDeclinedMaterialReplyLine(reply: MaterialRequestReplyDto): string {
  const reason = reply.declineReason?.trim() || "без комментария";
  return `${reply.sellerName} — отказ: ${reason}`;
}

/** Заголовок вкладки: только ценовые ответы (+ отказов при необходимости). */
export function materialRequestRepliesTabLabel(replies: MaterialRequestReplyDto[]): string {
  const priced = compareReplies(replies);
  const declined = declinedMaterialReplies(replies);
  let label = "Ответы";
  if (priced.length) label += ` · ${priced.length}`;
  if (declined.length) label += ` · + отказов: ${declined.length}`;
  return label;
}

export function replyCheapest(replies: ActiveMaterialReply[]): ActiveMaterialReply | null {
  if (!replies.length) return null;
  return replies.reduce((a, b) => (a.totals.total <= b.totals.total ? a : b));
}

export function replyFastest(replies: ActiveMaterialReply[]): ActiveMaterialReply | null {
  const withDays = replies.filter((r) => r.readyDays != null);
  if (!withDays.length) return null;
  const min = Math.min(...withDays.map((r) => r.readyDays ?? 0));
  const fast = withDays.filter((r) => r.readyDays === min);
  return fast.length === 1 ? fast[0]! : null;
}

export function bestLineSumForKey(replies: ActiveMaterialReply[], key: string): number | null {
  const sums = replies
    .map((r) => r.lines.find((l) => l.key === key))
    .filter((l): l is MaterialRequestReplyLine => Boolean(l && l.stock !== "no"))
    .map((l) => l.sum);
  return sums.length ? Math.min(...sums) : null;
}

export function formatReplyReadyDays(days: number | null | undefined): string {
  if (days == null) return "—";
  if (days === 0) return "сегодня";
  if (days === 1) return "завтра";
  return daysRu(days);
}

export function formatReplyVia(via: MaterialRequestReplyDto["via"]): string {
  return via === "remcard" ? "продавец RemCard" : "ответ по ссылке";
}

export function formatReplyCreatedAt(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("ru-RU", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function positionsRu(n: number): string {
  return `${n} ${pluralRu(n, "позиция", "позиции", "позиций")}`;
}

export type PublicReplyLineDraft = {
  key: string;
  price: string;
  stock: MaterialRequestReplyLine["stock"];
  sub: string;
};

export type PublicMaterialReplyBody =
  | {
      sellerName: string;
      via: "link" | "remcard";
      decline: true;
      reason?: string;
    }
  | {
      sellerName: string;
      via: "link" | "remcard";
      lines: Array<{
        key: string;
        price: number;
        stock: MaterialRequestReplyLine["stock"];
        sub?: string | null;
      }>;
      delivery?: number;
      deliveryRub?: number;
      days?: number;
      note?: string | null;
    };

export function buildPublicMaterialReplyBody(input: {
  sellerName: string;
  via: "link" | "remcard";
  decline: boolean;
  declineReason: string;
  lines: PublicReplyLineDraft[];
  delivery: string;
  days: string;
  note: string;
  fulfillment: "delivery" | "pickup";
}): PublicMaterialReplyBody {
  const sellerName = input.sellerName.trim();
  const via = input.via;

  if (input.decline) {
    const reason = input.declineReason.trim();
    return {
      sellerName,
      via,
      decline: true,
      reason: reason || undefined,
    };
  }

  const lines = input.lines
    .filter((l) => l.stock !== "no")
    .map((l) => {
      const price = Math.round(Number(l.price.replace(/\s/g, "").replace(",", ".")) || 0);
      return {
        key: l.key,
        price,
        stock: l.stock,
        sub: l.stock === "sub" ? l.sub.trim() || null : null,
      };
    })
    .filter((l) => l.price > 0 || l.stock === "no");

  const allNo = input.lines.length > 0 && input.lines.every((l) => l.stock === "no");
  if (allNo) {
    return {
      sellerName,
      via,
      decline: true,
      reason: input.declineReason.trim() || "Не можем поставить",
    };
  }

  const deliveryRaw = input.fulfillment === "delivery" ? input.delivery.trim() : "";
  const delivery = deliveryRaw.length
    ? Math.max(0, Math.round(Number(deliveryRaw.replace(/\s/g, "")) || 0))
    : undefined;
  const days = Math.max(0, Math.min(30, Math.round(Number(input.days) || 0)));

  return {
    sellerName,
    via,
    lines: lines.filter((l) => l.stock !== "no"),
    delivery,
    deliveryRub: delivery,
    days,
    note: input.note.trim() || null,
  };
}

export function compareRowsFromRequest(
  lines: MaterialRequestLine[],
  itemsByKey: Map<string, { title: string; qty: string | null; qtyNumber: number | null }>,
): ReplyCompareRow[] {
  return lines.map((line) => {
    const item = itemsByKey.get(line.key);
    const qtyLabel =
      line.qty?.trim() ||
      (line.qtyNumber != null ? String(line.qtyNumber) : null) ||
      item?.qty?.trim() ||
      (item?.qtyNumber != null ? String(item.qtyNumber) : null) ||
      "количество уточнить";
    return {
      key: line.key,
      title: item?.title ?? line.key,
      qtyLabel,
    };
  });
}