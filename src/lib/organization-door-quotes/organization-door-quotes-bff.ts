import { applyUpstreamAuthHeaders } from "@/lib/remcard-upstream-auth";
import type { ProxyRequestInput, ProxyResponseResult } from "@/lib/remcard-proxy";
import { filterAllowedCookies } from "@/lib/remcard-proxy";
import {
  applyOrganizationDoorQuoteStatus,
  createOrganizationDoorQuoteStore,
  getOrganizationDoorQuoteDetail,
  listOrganizationDoorQuotesMine,
  listOrganizationDoorQuotesPublic,
  saveOrganizationDoorQuote,
  type DoorQuoteSaveInput,
  type OrganizationDoorQuoteStore,
} from "@/lib/organization-door-quotes/server-logic";

const UPSTREAM_TIMEOUT_MS = 15_000;
let localStore: OrganizationDoorQuoteStore | null = null;
let seq = 0;

function ensureStore(): OrganizationDoorQuoteStore {
  if (!localStore) localStore = createOrganizationDoorQuoteStore();
  return localStore;
}

export function resetOrganizationDoorQuotesBffForTests(): void {
  localStore = null;
  seq = 0;
}

export function organizationDoorQuotesBffEnabled(): boolean {
  return process.env.ORGANIZATION_DOOR_QUOTES_BFF_STUB === "1";
}

function jsonOk(body: unknown, status = 200): ProxyResponseResult {
  const bytes = new TextEncoder().encode(JSON.stringify(body));
  const buf = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buf).set(bytes);
  return {
    ok: true,
    status,
    body: buf,
    contentType: "application/json",
    setCookies: [],
    location: null,
    idempotentReplayed: null,
    contentDisposition: null,
  };
}

function jsonErr(status: number, message: string): ProxyResponseResult {
  return { ok: false, status, body: JSON.stringify({ error: message }) };
}

async function resolveAuthorId(
  backendBaseUrl: string,
  cookieHeader: string | null,
): Promise<string | null> {
  const targetUrl = new URL("/api/auth/me", backendBaseUrl);
  const headers = new Headers();
  const cookie = filterAllowedCookies(cookieHeader);
  if (cookie) headers.set("cookie", cookie);
  const auth = applyUpstreamAuthHeaders(headers);
  if (!auth.ok) return null;
  try {
    const res = await fetch(targetUrl, {
      method: "GET",
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const data: unknown = await res.json();
    if (!data || typeof data !== "object") return null;
    const user = (data as { user?: { id?: unknown } }).user;
    if (!user || typeof user.id !== "string" || !user.id.trim()) return null;
    return user.id.trim();
  } catch {
    return null;
  }
}

function newLocalId(): string {
  seq += 1;
  return `dq-local-${seq}`;
}

const DOOR_QUOTES_ROOT = /^\/api\/pro\/organization\/door-quotes$/;
const DOOR_QUOTES_ITEM = /^\/api\/pro\/organization\/door-quotes\/([\w-]+)$/;
const DOOR_QUOTES_STATUS =
  /^\/api\/pro\/organization\/door-quotes\/([\w-]+)\/status$/;

export async function tryOrganizationDoorQuotesBff(
  input: ProxyRequestInput,
  backendBaseUrl: string,
): Promise<ProxyResponseResult | null> {
  if (!organizationDoorQuotesBffEnabled()) return null;

  const method = input.method.toUpperCase();
  const pathname = input.pathname;
  const authorId = await resolveAuthorId(backendBaseUrl, input.cookieHeader);
  if (!authorId) return jsonErr(403, "Unauthorized");

  const store = ensureStore();
  const canManageOrders = true;

  if (method === "GET" && DOOR_QUOTES_ROOT.test(pathname)) {
    const params = new URLSearchParams(input.search.startsWith("?") ? input.search.slice(1) : input.search);
    if (params.get("mine") === "1") {
      return jsonOk({
        items: listOrganizationDoorQuotesMine(store, authorId),
        canManageOrders,
      });
    }
    return jsonOk({
      items: listOrganizationDoorQuotesPublic(store),
      canManageOrders,
    });
  }

  const itemMatch = pathname.match(DOOR_QUOTES_ITEM);
  if (method === "GET" && itemMatch) {
    const id = itemMatch[1] ?? "";
    const detail = getOrganizationDoorQuoteDetail(store, id, authorId);
    if (!detail.ok) return jsonErr(404, "Not found");
    const { authorId: _a, state, ...item } = detail.item;
    return jsonOk({ item: { ...item, state } });
  }

  function requestJson(): unknown {
    if (input.bodyText !== undefined) return JSON.parse(input.bodyText);
    if (input.bodyBinary !== undefined) {
      return JSON.parse(new TextDecoder("utf-8", { fatal: false }).decode(input.bodyBinary));
    }
    return null;
  }

  if (method === "POST" && DOOR_QUOTES_ROOT.test(pathname)) {
    let body: unknown;
    try {
      body = requestJson();
    } catch {
      return jsonErr(400, "Invalid JSON");
    }
    if (!body || typeof body !== "object") return jsonErr(400, "Invalid body");
    const saveBody = body as DoorQuoteSaveInput;
    if (typeof saveBody.state !== "object" || !saveBody.state) {
      return jsonErr(400, "state required");
    }
    const result = saveOrganizationDoorQuote(store, authorId, saveBody, newLocalId);
    if (!result.ok) return jsonErr(result.status, "Save failed");
    return jsonOk({ item: result.item, locked: result.locked });
  }

  const statusMatch = pathname.match(DOOR_QUOTES_STATUS);
  if (method === "POST" && statusMatch) {
    let body: unknown;
    try {
      body = requestJson();
    } catch {
      return jsonErr(400, "Invalid JSON");
    }
    const action =
      body && typeof body === "object"
        ? (body as { action?: unknown }).action
        : undefined;
    if (typeof action !== "string") return jsonErr(400, "action required");
    const id = statusMatch[1] ?? "";
    const applied = applyOrganizationDoorQuoteStatus(
      store,
      id,
      action as "order" | "lost" | "back" | "done" | "reopen",
    );
    if (!applied.ok) return jsonErr(applied.status, "Status failed");
    return jsonOk({ item: applied.item });
  }

  return null;
}