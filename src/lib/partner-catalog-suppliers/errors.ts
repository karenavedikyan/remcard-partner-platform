import { RemcardApiError } from "@/lib/api-client";

const CODE_MESSAGES: Record<string, string> = {
  SUPPLIER_NOT_VISIBLE: "Поставщик недоступен",
  MODEL_NOT_FOUND: "Модель не найдена",
  MODEL_NOT_PUBLISHED: "Модель не опубликована",
  SECTION_NOT_ALLOWED: "Раздел недоступен",
  DUPLICATE: "Модель уже добавлена",
  OWN_CATALOG: "Модель уже есть в вашем каталоге",
  SELF_SUPPLIER: "Нельзя подключить позиции собственного каталога",
  INVALID_PRICE_MODE: "Неверный режим цены",
  INVALID_STOCK_MODE: "Неверный режим остатка",
  INVALID_MARKUP: "Укажите наценку от 0 до 300 %",
  BATCH_TOO_LARGE: "Можно добавить не больше 200 моделей за раз",
};

export function parseSupplierApiError(error: unknown): string {
  if (error instanceof RemcardApiError) {
    const errorCode =
      typeof error.body?.errorCode === "string" ? error.body.errorCode.trim() : "";
    if (errorCode && CODE_MESSAGES[errorCode]) return CODE_MESSAGES[errorCode]!;
    const code = String(error.body?.error ?? error.body?.code ?? "").trim();
    if (code && CODE_MESSAGES[code]) return CODE_MESSAGES[code]!;
    const fromBody =
      typeof error.body?.error === "string" ? error.body.error.trim() : error.body?.message?.trim();
    if (fromBody) return fromBody;
    if (error.message.trim()) return error.message.trim();
  }
  if (error instanceof Error && error.message.trim()) return error.message.trim();
  return "Не удалось выполнить действие с каталогом поставщика";
}