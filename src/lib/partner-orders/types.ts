import type { CabinetVariantId } from "@/lib/cabinet-variants/types";

/** Варианты кабинета с экраном заказов (С-2…С-5, М-3, К-2, К-3). */
export type PartnerOrderVariantId = Extract<
  CabinetVariantId,
  "c2" | "c3" | "c4" | "c5" | "m3" | "k2" | "k3"
>;

export const PARTNER_ORDER_VARIANT_IDS = [
  "c2",
  "c3",
  "c4",
  "c5",
  "m3",
  "k2",
  "k3",
] as const satisfies readonly PartnerOrderVariantId[];

export function isPartnerOrderVariantId(value: string): value is PartnerOrderVariantId {
  return (PARTNER_ORDER_VARIANT_IDS as readonly string[]).includes(value);
}

export type PartnerOrderListFilter = "open" | "closed" | "all";

/** Элемент списка и тела create/patch (GET/POST/PATCH /api/pro/partner-orders). */
export type PartnerOrderWire = {
  id: string;
  ownerUserId: string;
  variantId: PartnerOrderVariantId;
  number: number;
  title: string;
  clientName: string;
  clientPhone: string;
  address: string;
  sumRub: number;
  paidRub: number;
  stageIndex: number;
  visitAt: string | null;
  waitingCustomer: boolean;
  closedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PartnerOrdersListResponse = {
  items: PartnerOrderWire[];
};

export type PartnerOrderItemResponse = {
  item: PartnerOrderWire;
};

export type CreatePartnerOrderBody = {
  variantId: PartnerOrderVariantId;
  title: string;
  clientName: string;
  clientPhone: string;
  address: string;
  sumRub?: number;
  paidRub?: number;
  visitAt?: string | null;
};

export type PatchPartnerOrderBody = {
  title?: string;
  clientName?: string;
  clientPhone?: string;
  address?: string;
  sumRub?: number;
  paidRub?: number;
  visitAt?: string | null;
  waitingCustomer?: boolean;
  stageStep?: "next" | "prev";
  close?: boolean;
};