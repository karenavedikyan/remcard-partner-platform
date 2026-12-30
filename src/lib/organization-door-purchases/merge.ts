import type { OrganizationDoorPurchaseListItem } from "@/lib/organization-door-purchases/types";
import { doorPurchasesDeskSellerKey } from "@/lib/organization-door-purchases/desk-logic";

export const DOOR_PURCHASE_MERGE_NEED_TWO = "Выберите две заявки или больше";
export const DOOR_PURCHASE_MERGE_DRAFT_ONLY = "Объединить можно только неотправленные заявки";
export const DOOR_PURCHASE_MERGE_SAME_SELLER = "Объединить можно заявки одному продавцу";

export function doorPurchaseMergeValidationError(
  items: OrganizationDoorPurchaseListItem[],
): string | null {
  if (items.length < 2) return DOOR_PURCHASE_MERGE_NEED_TWO;
  if (items.some((item) => item.status !== "draft")) return DOOR_PURCHASE_MERGE_DRAFT_ONLY;
  const sellerKeys = new Set(items.map((item) => doorPurchasesDeskSellerKey(item.seller)));
  if (sellerKeys.size > 1) return DOOR_PURCHASE_MERGE_SAME_SELLER;
  return null;
}

export function doorPurchaseMergeSuccessSay(mergedCount: number): string {
  return `Заявки объединены в одну: ${mergedCount}`;
}