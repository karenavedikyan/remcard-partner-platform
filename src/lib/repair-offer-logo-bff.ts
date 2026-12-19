import { parseRepairOfferLogoStorageUrl } from "@/lib/repair-offer-logo-storage";
import type { ProxyResponseResult } from "@/lib/remcard-proxy";
import { applyUpstreamAuthHeaders } from "@/lib/remcard-upstream-auth";

const MAX_LOGO_BYTES = 5 * 1024 * 1024;
const UPSTREAM_TIMEOUT_MS = 15_000;

function responseMustNotIncludeBody(status: number, method: string): boolean {
  return method.toUpperCase() === "HEAD" || status === 204 || status === 304;
}

export type RepairOfferLogoBffInput = {
  backendBaseUrl: string;
  pathname: string;
  search: string;
  cookieHeader: string | null;
};

function logoProxyFailure(): ProxyResponseResult {
  return {
    ok: false,
    status: 502,
    body: JSON.stringify({ error: "Repair offer logo fetch failed" }),
  };
}

async function readImageBody(response: Response): Promise<ArrayBuffer | null> {
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().startsWith("image/")) return null;
  const body = await response.arrayBuffer();
  if (body.byteLength > MAX_LOGO_BYTES) return null;
  return body;
}

export async function fetchRepairOfferLogoThroughBff(
  input: RepairOfferLogoBffInput,
): Promise<ProxyResponseResult> {
  const targetUrl = new URL(input.pathname, input.backendBaseUrl);
  targetUrl.search = input.search;

  const { filterAllowedCookies } = await import("@/lib/remcard-proxy");
  const headers = new Headers();
  const cookie = filterAllowedCookies(input.cookieHeader);
  if (cookie) headers.set("cookie", cookie);
  const auth = applyUpstreamAuthHeaders(headers);
  if (!auth.ok) {
    return { ok: false, status: 503, body: JSON.stringify({ error: auth.message }) };
  }

  let upstream: Response;
  try {
    upstream = await fetch(targetUrl, {
      method: "GET",
      headers,
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
  } catch {
    return logoProxyFailure();
  }

  if (upstream.status === 200) {
    const body = await readImageBody(upstream);
    if (!body) return logoProxyFailure();
    return {
      ok: true,
      status: 200,
      body,
      contentType: upstream.headers.get("content-type"),
      setCookies: [],
      location: null,
      idempotentReplayed: null,
      contentDisposition: null,
    };
  }

  if (upstream.status !== 301 && upstream.status !== 302 && upstream.status !== 307 && upstream.status !== 308) {
    const body = responseMustNotIncludeBody(upstream.status, "GET")
      ? null
      : await upstream.arrayBuffer();
    return {
      ok: true,
      status: upstream.status,
      body,
      contentType: upstream.headers.get("content-type"),
      setCookies: [],
      location: null,
      idempotentReplayed: null,
      contentDisposition: null,
    };
  }

  const storageUrl = parseRepairOfferLogoStorageUrl(upstream.headers.get("location"));
  if (!storageUrl) return logoProxyFailure();

  let asset: Response;
  try {
    asset = await fetch(storageUrl, {
      method: "GET",
      cache: "no-store",
      redirect: "follow",
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
  } catch {
    return logoProxyFailure();
  }

  if (!asset.ok) return logoProxyFailure();

  const body = await readImageBody(asset);
  if (!body) return logoProxyFailure();

  return {
    ok: true,
    status: 200,
    body,
    contentType: asset.headers.get("content-type"),
    setCookies: [],
    location: null,
    idempotentReplayed: null,
    contentDisposition: null,
  };
}