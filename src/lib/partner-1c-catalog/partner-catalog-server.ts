import { fetchRemcardUpstream } from "@/lib/remcard-server";
import { partnerCatalogListSearchParams, type PartnerCatalogListQuery } from "./list-query";
import type {
  NavigatorCabinetListResponse,
  NavigatorCatalogAccessResponse,
} from "./navigator-types";

export type PartnerCatalogUpstreamFailure = {
  ok: false;
  status: number;
  message: string;
  configured: boolean;
};

export type PartnerCatalogAccessResult =
  | { ok: true; data: NavigatorCatalogAccessResponse }
  | PartnerCatalogUpstreamFailure;

export type PartnerCatalogListResult =
  | { ok: true; data: NavigatorCabinetListResponse }
  | PartnerCatalogUpstreamFailure;

function headersWithCookie(cookieHeader?: string | null): HeadersInit | undefined {
  const cookie = cookieHeader?.trim();
  if (!cookie) return undefined;
  return { cookie };
}

function pathWithSearch(path: string, searchParams: Record<string, string>): string {
  const keys = Object.keys(searchParams);
  if (keys.length === 0) return path;
  const qs = new URLSearchParams(searchParams).toString();
  return `${path}?${qs}`;
}

export async function fetchPartnerCatalogAccessUpstream(
  cookieHeader?: string | null,
): Promise<PartnerCatalogAccessResult> {
  const result = await fetchRemcardUpstream<NavigatorCatalogAccessResponse>(
    "/api/pro/organization/partner-products/access",
    { headers: headersWithCookie(cookieHeader) },
  );
  if (!result.ok) {
    return {
      ok: false,
      status: result.status,
      message: result.message,
      configured: result.configured,
    };
  }
  return { ok: true, data: result.data };
}

export async function fetchPartnerCatalogListUpstream(
  cookieHeader: string | null | undefined,
  query: PartnerCatalogListQuery,
): Promise<PartnerCatalogListResult> {
  const path = pathWithSearch(
    "/api/pro/organization/partner-products",
    partnerCatalogListSearchParams(query),
  );
  const result = await fetchRemcardUpstream<NavigatorCabinetListResponse>(path, {
    headers: headersWithCookie(cookieHeader),
  });
  if (!result.ok) {
    return {
      ok: false,
      status: result.status,
      message: result.message,
      configured: result.configured,
    };
  }
  return { ok: true, data: result.data };
}