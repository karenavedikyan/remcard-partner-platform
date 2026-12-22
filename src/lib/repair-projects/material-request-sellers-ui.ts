import type { MaterialRequestDto, MaterialRequestSellerOption } from "@/lib/repair-projects/purchase-types";

export const MATERIAL_REQUEST_NO_SELLERS_IN_CITY =
  "В городе объекта пока нет продавцов RemCard. Отправьте заявку ссылкой или PDF-файлом.";

export const MATERIAL_REQUEST_SELLERS_LOADING = "Загружаем список продавцов…";

export type MaterialRequestSellersLoadState = "loading" | "ready" | "error";

export function materialRequestSellerSendButtonLabel(
  pickedCount: number,
  freshCount: number,
): string {
  if (pickedCount > 0 && freshCount === 0) return "Отправить ещё раз";
  if (freshCount > 0) return `Отправить · ${freshCount}`;
  return "Отправить";
}

export function materialRequestSellerSendPrimary(
  pickedCount: number,
  freshCount: number,
): boolean {
  return freshCount > 0 || pickedCount === 0;
}

export type MaterialRequestSellerRowStatus = "replied" | "waiting" | null;

export function materialRequestSellerRowStatus(
  seller: MaterialRequestSellerOption,
  request: MaterialRequestDto,
  dispatchedSellerIds: ReadonlySet<string>,
): MaterialRequestSellerRowStatus {
  const replied = request.replies.some(
    (r) => r.via === "remcard" && r.sellerName.trim() === seller.name.trim(),
  );
  if (replied) return "replied";
  if (dispatchedSellerIds.has(seller.id)) return "waiting";
  if (request.status !== "draft" && request.sentSellerIds.includes(seller.id)) return "waiting";
  return null;
}

export function materialRequestFreshSellerIds(
  pickedIds: ReadonlySet<string>,
  dispatchedIds: ReadonlySet<string>,
): string[] {
  return [...pickedIds].filter((id) => !dispatchedIds.has(id));
}