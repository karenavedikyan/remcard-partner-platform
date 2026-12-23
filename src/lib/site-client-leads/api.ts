import { remcardFetch } from "@/lib/api-client";
import {
  assertSiteClientLeadRepliesResponse,
  assertSiteClientLeadsListResponse,
} from "@/lib/site-client-leads/contract";
import type {
  SiteClientLeadDetailResponse,
  SiteClientLeadPatchStatus,
  SiteClientLeadRepliesResponse,
  SiteClientLeadsListResponse,
} from "@/lib/site-client-leads/types";

const LIST_PATH = "/api/leads?role=executor&limit=100";

export async function fetchSiteClientLeads(): Promise<SiteClientLeadsListResponse> {
  const res = await remcardFetch<SiteClientLeadsListResponse>(LIST_PATH);
  assertSiteClientLeadsListResponse(res);
  return res;
}

/** 200 — назначен и можно отвечать; 403 — только просмотр (данные из списка). */
export async function fetchSiteClientLeadDetail(id: string): Promise<SiteClientLeadDetailResponse> {
  return remcardFetch<SiteClientLeadDetailResponse>(`/api/leads/${encodeURIComponent(id)}`);
}

export async function patchSiteClientLeadStatus(
  leadId: string,
  body: { status: SiteClientLeadPatchStatus; refuseReason?: string },
): Promise<void> {
  await remcardFetch(`/api/leads/${encodeURIComponent(leadId)}/status`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export async function fetchSiteClientLeadReplies(
  leadId: string,
): Promise<SiteClientLeadRepliesResponse> {
  const res = await remcardFetch<SiteClientLeadRepliesResponse>(
    `/api/leads/${encodeURIComponent(leadId)}/replies`,
  );
  assertSiteClientLeadRepliesResponse(res);
  return res;
}

export async function postSiteClientLeadReply(leadId: string, text: string): Promise<void> {
  await remcardFetch(`/api/leads/${encodeURIComponent(leadId)}/replies`, {
    method: "POST",
    body: JSON.stringify({ text }),
  });
}