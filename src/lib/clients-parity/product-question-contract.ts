/**
 * П7 — вопрос по товару (кабинет receiving). Канонический wire: docs/tz-cursor-k8-product-question.md
 */

export const PRODUCT_QUESTION_ORIGIN = "PRODUCT_QUESTION" as const;
export type ProductQuestionOriginKind = typeof PRODUCT_QUESTION_ORIGIN;

export type ProductQuestionStatus = "new" | "answered";

export type ProductQuestionThreadMessage = {
  id: string;
  at: string;
  authorLabel: string;
  side: "client" | "partner";
  text: string;
};

export type ProductQuestionBotWire = {
  connected: boolean;
  channel?: "telegram" | "max" | null;
};

export type ProductQuestionWire = {
  status: ProductQuestionStatus;
  productTitle: string;
  productPublicUrl: string;
  summary: string;
  thread: ProductQuestionThreadMessage[];
  bot?: ProductQuestionBotWire | null;
};

/** K8 list filter query value: `source=question`. */
export const PRODUCT_QUESTION_SOURCE_FILTER = "question" as const;

export type ReceivingListSourceKey =
  | "all"
  | "cert"
  | "manual"
  | typeof PRODUCT_QUESTION_SOURCE_FILTER;

export const PRODUCT_QUESTION_LIST_SOURCE_LABEL = "Вопрос по товару" as const;
export const PRODUCT_QUESTION_SITE_SOURCE_LABEL = "Клиент с сайта" as const;

export const PRODUCT_QUESTION_STATUS_LABELS: Record<ProductQuestionStatus, string> = {
  new: "Новый вопрос",
  answered: "Отвечен",
};

export const PRODUCT_QUESTION_ANSWER_MAX = 500;

export function normalizeAppealOriginKind(
  raw: string | null | undefined,
): "CERTIFICATE" | "MANUAL" | ProductQuestionOriginKind {
  const v = (raw ?? "").trim().toUpperCase();
  if (v === "MANUAL") return "MANUAL";
  if (v === PRODUCT_QUESTION_ORIGIN || v === "PRODUCT_QUESTION") return PRODUCT_QUESTION_ORIGIN;
  return "CERTIFICATE";
}

export function isProductQuestionOrigin(
  originKind: string | null | undefined,
  sourceKey?: string | null,
): boolean {
  const a = (originKind ?? "").trim().toUpperCase();
  const b = (sourceKey ?? "").trim().toLowerCase();
  return (
    a === PRODUCT_QUESTION_ORIGIN ||
    b === PRODUCT_QUESTION_SOURCE_FILTER ||
    b === "product_question"
  );
}

export function parseProductQuestionWire(raw: unknown): ProductQuestionWire | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const status = o.status === "answered" || o.status === "new" ? o.status : null;
  const productTitle = typeof o.productTitle === "string" ? o.productTitle.trim() : "";
  const productPublicUrl = typeof o.productPublicUrl === "string" ? o.productPublicUrl.trim() : "";
  const summary = typeof o.summary === "string" ? o.summary.trim() : "";
  if (!status || !productTitle || !summary) return null;
  const threadRaw = Array.isArray(o.thread) ? o.thread : [];
  const thread: ProductQuestionThreadMessage[] = [];
  for (const item of threadRaw) {
    if (!item || typeof item !== "object") continue;
    const m = item as Record<string, unknown>;
    const id = typeof m.id === "string" ? m.id.trim() : "";
    const at = typeof m.at === "string" ? m.at : "";
    const authorLabel = typeof m.authorLabel === "string" ? m.authorLabel.trim() : "";
    const text = typeof m.text === "string" ? m.text : "";
    const side = m.side === "client" || m.side === "partner" ? m.side : null;
    if (!id || !at || !text || !side) continue;
    thread.push({ id, at, authorLabel: authorLabel || (side === "client" ? "Клиент" : "Вы"), side, text });
  }
  const botRaw = o.bot;
  let bot: ProductQuestionBotWire | null = null;
  if (botRaw && typeof botRaw === "object") {
    const b = botRaw as Record<string, unknown>;
    if (typeof b.connected === "boolean") {
      const channel =
        b.channel === "telegram" || b.channel === "max" ? b.channel : null;
      bot = { connected: b.connected, channel };
    }
  }
  return {
    status,
    productTitle,
    productPublicUrl: productPublicUrl || "https://remcard.ru/",
    summary,
    thread,
    bot,
  };
}

/** @deprecated envelope-level; K8 nests `bot` inside `productQuestion`. */
export function parsePartnerLeadBotWire(raw: unknown): ProductQuestionBotWire | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.connected !== "boolean") return null;
  const channel =
    o.channel === "telegram" || o.channel === "max" ? o.channel : null;
  return { connected: o.connected, channel };
}

export function productQuestionListTheme(pq: ProductQuestionWire): string {
  const title = pq.productTitle.trim();
  const summary = pq.summary.trim();
  if (title && summary) return `${title} — ${summary}`;
  return title || summary || "—";
}

export function productQuestionStatusPillClass(status: ProductQuestionStatus): "new" | "answered" {
  return status === "new" ? "new" : "answered";
}