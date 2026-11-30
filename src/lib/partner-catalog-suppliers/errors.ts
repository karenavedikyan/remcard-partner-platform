import { RemcardApiError } from "@/lib/api-client";

const CODE_MESSAGES: Record<string, string> = {
  batch_limit: "Можно добавить не больше 200 моделей за раз",
  connection_required: "Доступно после подтверждения сотрудничества",
  already_added: "Модель уже в вашем каталоге",
  own_catalog: "Модель уже есть в вашей 1С",
  listing_not_found: "Листинг не найден",
  invalid_markup: "Укажите наценку от 0 до 300 %.",
};

export function parseSupplierApiError(error: unknown): string {
  if (error instanceof RemcardApiError) {
    const code = String(error.body?.error ?? error.body?.code ?? "").trim();
    if (code && CODE_MESSAGES[code]) return CODE_MESSAGES[code]!;
    const fromBody = error.body?.error?.trim() || error.body?.message?.trim();
    if (fromBody) return fromBody;
    if (error.message.trim()) return error.message.trim();
  }
  return "Не удалось выполнить действие с каталогом поставщика";
}