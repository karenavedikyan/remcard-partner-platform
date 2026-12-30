import { remcardFetch } from "@/lib/api-client";
import {
  assertOrganizationDoorColleagueAcceptResponse,
  assertOrganizationDoorColleagueLinkResponse,
  assertPublicDoorColleagueGetResponse,
} from "@/lib/organization-door-colleagues/contract";
import type {
  OrganizationDoorColleagueAcceptBody,
  OrganizationDoorColleagueAcceptResponse,
  OrganizationDoorColleagueLinkBody,
  OrganizationDoorColleagueLinkResponse,
  PublicDoorColleagueGetResponse,
} from "@/lib/organization-door-colleagues/types";

const COLLEAGUE_LINK_PATH = "/api/pro/organization/door-quotes/colleague-link";
const COLLEAGUE_ACCEPT_PATH = "/api/pro/organization/door-quotes/colleague-accept";

export async function postOrganizationDoorColleagueLink(
  body: OrganizationDoorColleagueLinkBody,
): Promise<OrganizationDoorColleagueLinkResponse> {
  const res = await remcardFetch<OrganizationDoorColleagueLinkResponse>(COLLEAGUE_LINK_PATH, {
    method: "POST",
    body,
  });
  return assertOrganizationDoorColleagueLinkResponse(res);
}

export async function fetchPublicDoorColleague(token: string): Promise<PublicDoorColleagueGetResponse> {
  const res = await remcardFetch<PublicDoorColleagueGetResponse>(
    `/api/public/door-colleague/${encodeURIComponent(token)}`,
    { method: "GET" },
  );
  return assertPublicDoorColleagueGetResponse(res);
}

export async function postOrganizationDoorColleagueAccept(
  body: OrganizationDoorColleagueAcceptBody,
): Promise<OrganizationDoorColleagueAcceptResponse> {
  const res = await remcardFetch<OrganizationDoorColleagueAcceptResponse>(COLLEAGUE_ACCEPT_PATH, {
    method: "POST",
    body,
  });
  return assertOrganizationDoorColleagueAcceptResponse(res);
}