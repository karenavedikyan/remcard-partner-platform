import { encodeOfferPayload } from "@/lib/doorCalculator/offer";
import type { OfferPayload } from "@/lib/doorCalculator/types";
import { doorPurchasePublicUrl } from "@/lib/organization-door-purchases/public-url";
import type { OrganizationDoorPurchaseListItem } from "@/lib/organization-door-purchases/types";

export function buildDoorPurchaseDeskSellerOfferPayload(
  item: OrganizationDoorPurchaseListItem,
): OfferPayload {
  const link = item.token ? doorPurchasePublicUrl(item.token) : undefined;
  const quoteId = item.quoteId?.trim() ?? "";
  return {
    obj: { client: item.client.trim(), phone: "", address: "" },
    model: { name: item.title, maker: "" },
    disc: 0,
    per: [],
    rows: [],
    doc: "seller_request",
    seller: item.seller.trim(),
    hideMe: false,
    quoteId,
    showCustomerInDoc: Boolean(quoteId),
    showPartnerInDoc: true,
    purchaseLines: item.lines.map((line) => ({
      k: line.k,
      name: line.name,
      qty: line.qty,
      unit: line.unit,
    })),
    ...(link ? { link } : {}),
  };
}

export function doorPurchaseDeskSellerOfferHref(item: OrganizationDoorPurchaseListItem): string {
  return `/doors-calculator/offer#${encodeOfferPayload(buildDoorPurchaseDeskSellerOfferPayload(item))}`;
}