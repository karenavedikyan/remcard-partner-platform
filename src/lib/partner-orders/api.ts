import { remcardFetch } from "@/lib/api-client";
import type {
  CreatePartnerOrderBody,
  PartnerOrderItemResponse,
  PartnerOrderListFilter,
  PartnerOrdersListResponse,
  PatchPartnerOrderBody,
} from "@/lib/partner-orders/types";

export async function fetchPartnerOrders(input: {
  filter: PartnerOrderListFilter;
  day?: string | null;
}): Promise<PartnerOrdersListResponse> {
  const params = new URLSearchParams({ filter: input.filter });
  if (input.day?.trim()) params.set("day", input.day.trim());
  return remcardFetch<PartnerOrdersListResponse>(`/api/pro/partner-orders?${params.toString()}`);
}

export async function createPartnerOrder(body: CreatePartnerOrderBody): Promise<PartnerOrderItemResponse> {
  return remcardFetch<PartnerOrderItemResponse>("/api/pro/partner-orders", {
    method: "POST",
    body,
  });
}

export async function patchPartnerOrder(
  id: string,
  body: PatchPartnerOrderBody,
): Promise<PartnerOrderItemResponse> {
  return remcardFetch<PartnerOrderItemResponse>(`/api/pro/partner-orders/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body,
  });
}