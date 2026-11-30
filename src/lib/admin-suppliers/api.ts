import { remcardFetch } from "@/lib/api-client";
import { partnerSuppliersUseFixtures } from "@/lib/partner-catalog-suppliers/constants";
import {
  fixtureAdminSupplierAction,
  fixtureAdminSupplierDetail,
  fixtureListAdminSuppliers,
} from "./fixtures";
import type {
  SupplierApplicationDetail,
  SupplierApplicationStatus,
  SupplierApplicationsListResponse,
  SupplierDecisionPayload,
} from "./types";

const BASE = "/api/admin/suppliers";

export async function fetchAdminSuppliers(
  status?: SupplierApplicationStatus | "ALL",
): Promise<SupplierApplicationsListResponse> {
  if (partnerSuppliersUseFixtures()) {
    return fixtureListAdminSuppliers(status);
  }
  const qs = status && status !== "ALL" ? `?status=${encodeURIComponent(status)}` : "";
  return remcardFetch<SupplierApplicationsListResponse>(`${BASE}${qs}`);
}

export async function fetchAdminSupplierDetail(id: string): Promise<SupplierApplicationDetail> {
  if (partnerSuppliersUseFixtures()) {
    const row = fixtureAdminSupplierDetail(id);
    if (!row) throw new Error("not_found");
    return row;
  }
  return remcardFetch<SupplierApplicationDetail>(`${BASE}/${encodeURIComponent(id)}`);
}

async function postSupplierAction(
  id: string,
  action: "approve" | "revise" | "reject" | "revoke" | "restore",
  payload?: SupplierDecisionPayload,
): Promise<SupplierApplicationDetail> {
  if (partnerSuppliersUseFixtures()) {
    const row = fixtureAdminSupplierAction(id, action, payload);
    if (!row) throw new Error("not_found");
    return row;
  }
  return remcardFetch<SupplierApplicationDetail>(`${BASE}/${encodeURIComponent(id)}/${action}`, {
    method: "POST",
    body: payload ?? {},
  });
}

export const approveAdminSupplier = (id: string, payload?: SupplierDecisionPayload) =>
  postSupplierAction(id, "approve", payload);

export const reviseAdminSupplier = (id: string, payload: SupplierDecisionPayload) =>
  postSupplierAction(id, "revise", payload);

export const rejectAdminSupplier = (id: string, payload: SupplierDecisionPayload) =>
  postSupplierAction(id, "reject", payload);

export const revokeAdminSupplier = (id: string, payload?: SupplierDecisionPayload) =>
  postSupplierAction(id, "revoke", payload);

export const restoreAdminSupplier = (id: string, payload?: SupplierDecisionPayload) =>
  postSupplierAction(id, "restore", payload);