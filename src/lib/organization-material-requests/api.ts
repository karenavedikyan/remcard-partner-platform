import { remcardFetch } from "@/lib/api-client";
import type { PublicMaterialReplyBody } from "@/lib/repair-projects/material-reply-logic";
import {
  assertOrganizationMaterialRequestDetailResponse,
  assertOrganizationMaterialRequestReplyResponse,
  assertOrganizationMaterialRequestsListResponse,
  assertOrganizationMaterialRequestsNewCountResponse,
} from "@/lib/organization-material-requests/contract";
import type {
  OrganizationMaterialRequestDetailResponse,
  OrganizationMaterialRequestReplyResponse,
  OrganizationMaterialRequestsListResponse,
  OrganizationMaterialRequestsNewCountResponse,
} from "@/lib/organization-material-requests/types";

const BASE = "/api/pro/organization/material-requests";

export async function fetchOrganizationMaterialRequests(): Promise<OrganizationMaterialRequestsListResponse> {
  const res = await remcardFetch<OrganizationMaterialRequestsListResponse>(BASE);
  assertOrganizationMaterialRequestsListResponse(res);
  return res;
}

export async function fetchOrganizationMaterialRequestsNewCount(): Promise<OrganizationMaterialRequestsNewCountResponse> {
  const res = await remcardFetch<OrganizationMaterialRequestsNewCountResponse>(`${BASE}/new-count`);
  assertOrganizationMaterialRequestsNewCountResponse(res);
  return res;
}

export async function fetchOrganizationMaterialRequest(
  id: string,
): Promise<OrganizationMaterialRequestDetailResponse> {
  const res = await remcardFetch<OrganizationMaterialRequestDetailResponse>(
    `${BASE}/${encodeURIComponent(id)}`,
  );
  assertOrganizationMaterialRequestDetailResponse(res);
  return res;
}

export async function postOrganizationMaterialRequestReply(
  id: string,
  body: PublicMaterialReplyBody,
): Promise<OrganizationMaterialRequestReplyResponse> {
  const res = await remcardFetch<OrganizationMaterialRequestReplyResponse>(
    `${BASE}/${encodeURIComponent(id)}/reply`,
    { method: "POST", body: JSON.stringify(body) },
  );
  assertOrganizationMaterialRequestReplyResponse(res);
  return res;
}