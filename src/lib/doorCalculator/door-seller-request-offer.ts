import type { DoorPurchaseLine } from "@/lib/doorCalculator/door-purchase";
import { buildOfferPayload, encodeOfferPayload, type BuildOfferServicesInput } from "@/lib/doorCalculator/offer";
import type { DoorRateItem } from "@/lib/doorCalculator/partner-door-rates";
import type {
  DoorAccessoryPicks,
  DoorCatalogModel,
  DoorOpening,
  DoorPrices,
  OfferPayload,
} from "@/lib/doorCalculator/types";

export type DoorSellerRequestOfferInput = {
  openings: DoorOpening[];
  model: DoorCatalogModel | null;
  prices: DoorPrices;
  discount: string | number;
  shareDobor: boolean;
  obj: { client: string; phone: string; address: string };
  accessoryPicks: DoorAccessoryPicks;
  doorsAndInstallGoods: boolean;
  installOnly: boolean;
  rateItems: DoorRateItem[];
  servicesInput: BuildOfferServicesInput | null;
  seller: string;
  hideMe: boolean;
  quoteId: string;
  showCustomerInDoc: boolean;
  showPartnerInDoc: boolean;
  purchaseLines: DoorPurchaseLine[];
  link?: string;
};

export function buildDoorSellerRequestOfferPayload(input: DoorSellerRequestOfferInput): OfferPayload {
  const base = buildOfferPayload(
    input.openings,
    input.model,
    input.prices,
    input.discount,
    input.shareDobor,
    input.obj,
    input.accessoryPicks,
    input.doorsAndInstallGoods,
    input.installOnly,
    input.rateItems,
    input.servicesInput,
  );
  return {
    ...base,
    doc: "seller_request",
    seller: input.seller.trim(),
    hideMe: input.hideMe,
    quoteId: input.quoteId.trim(),
    showCustomerInDoc: input.showCustomerInDoc,
    showPartnerInDoc: input.showPartnerInDoc,
    purchaseLines: input.purchaseLines.map((line) => ({
      k: line.k,
      name: line.name,
      qty: line.qty,
      unit: "шт",
    })),
    rows: [],
    services: undefined,
    goods: undefined,
    grandTotal: undefined,
    grandNone: undefined,
    disc: 0,
    ...(input.link?.trim() ? { link: input.link.trim() } : {}),
  };
}

export function doorSellerRequestOfferHref(input: DoorSellerRequestOfferInput): string {
  return `/doors-calculator/offer#${encodeOfferPayload(buildDoorSellerRequestOfferPayload(input))}`;
}