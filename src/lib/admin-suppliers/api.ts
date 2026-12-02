import { remcardFetch } from "@/lib/api-client";
import { partnerSuppliersUseFixtures } from "@/lib/partner-catalog-suppliers/constants";
import {
  fixtureAdminSupplierAction,
  fixtureAdminSupplierDetail,
  fixtureListAdminSuppliers,
} from "./fixtures";
import type {
  AdminApproveBody,
  AdminRejectBody,
  AdminReviseBody,
  AdminRevokeBody,
  AdminSupplierDetailWire,
  AdminSupplierListItemWire,
  SupplierApplicationStatus,
} from "./types";

const BASE = "/api/admin/suppliers";

export async function fetchAdminSuppliers(
  status?: SupplierApplicationStatus | "ALL",
): Promise<AdminSupplierListItemWire[]> {
  if (partnerSuppliersUseFixtures()) {
    return fixtureListAdminSuppliers(status);
  }
  const qs = status && status !== "ALL" ? `?status=${encodeURIComponent(status)}` : "";
  const data = await remcardFetch<
    AdminSupplierListItemWire[] | { items: AdminSupplierListItemWire[] }
  >(`${BASE}${qs}`);
  return Array.isArray(data) ? data : (data.items ?? []);
}

export async function fetchAdminSupplierDetail(
  organizationId: string,
): Promise<AdminSupplierDetailWire> {
  if (partnerSuppliersUseFixtures()) {
    const row = fixtureAdminSupplierDetail(organizationId);
    if (!row) throw new Error("not_found");
    return row;
  }
  return remcardFetch<AdminSupplierDetailWire>(`${BASE}/${encodeURIComponent(organizationId)}`);
}

async function postSupplierAction<TBody>(
  organizationId: string,
  action: "approve" | "revise" | "reject" | "revoke" | "restore",
  body?: TBody,
): Promise<AdminSupplierDetailWire> {
  if (partnerSuppliersUseFixtures()) {
    const row = fixtureAdminSupplierAction(
      organizationId,
      action,
      body as AdminApproveBody | AdminReviseBody | AdminRejectBody | AdminRevokeBody,
    );
    if (!row) throw new Error("not_found");
    return row;
  }
  return remcardFetch<AdminSupplierDetailWire>(
    `${BASE}/${encodeURIComponent(organizationId)}/${action}`,
    {
      method: "POST",
      body: body ?? {},
    },
  );
}

export const approveAdminSupplier = (organizationId: string, body: AdminApproveBody) =>
  postSupplierAction(organizationId, "approve", body);

export const reviseAdminSupplier = (organizationId: string, body: AdminReviseBody) =>
  postSupplierAction(organizationId, "revise", body);

export const rejectAdminSupplier = (organizationId: string, body: AdminRejectBody) =>
  postSupplierAction(organizationId, "reject", body);

export const revokeAdminSupplier = (organizationId: string, body: AdminRevokeBody) =>
  postSupplierAction(organizationId, "revoke", body);

export const restoreAdminSupplier = (organizationId: string) =>
  postSupplierAction(organizationId, "restore");