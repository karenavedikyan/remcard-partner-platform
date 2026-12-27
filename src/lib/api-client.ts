import { withCsrfHeaders } from "@/lib/client-csrf";
import { appConfig } from "@/lib/config";
import { parseContentDispositionFilename } from "@/lib/proxy-content-disposition";
import type { AuthMeResponse } from "@/lib/types";

export type ApiErrorBody = {
  error?: string;
  message?: string;
  code?: string;
  errorCode?: string;
  returnTo?: string;
  fields?: Record<string, string>;
  /** Additive: partnership remind cooldown / limit payloads. */
  nextRemindAt?: string;
  remindCount?: number;
  delivery?: {
    cabinet?: boolean;
    messenger?: boolean;
  };
};

export type { AuthMeResponse };

/** User-visible message when the response body/statusText are empty or unhelpful. */
export function remcardApiErrorMessage(
  status: number,
  statusText: string,
  errorBody: ApiErrorBody | null,
): string {
  const fromBody = errorBody?.error?.trim() || errorBody?.message?.trim();
  if (fromBody) return fromBody;
  const st = statusText?.trim();
  if (st) return st;
  if (status === 0) return "Сетевая ошибка";
  return `Ошибка сервера (${status})`;
}

export class RemcardApiError extends Error {
  status: number;
  body: ApiErrorBody | null;

  constructor(status: number, message: string, body: ApiErrorBody | null = null) {
    super(message);
    this.name = "RemcardApiError";
    this.status = status;
    this.body = body;
  }
}

/** Request body for remcardFetch (remcardFetch applies JSON.stringify). Top-level strings are excluded to catch double-stringify. */
export type RemcardFetchBody = Exclude<unknown, string>;

type FetchOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: RemcardFetchBody;
  cookieHeader?: string;
  signal?: AbortSignal;
  /** Required for POST /api/store/order purchase attempts. */
  idempotencyKey?: string;
  /** Logout mutations require CSRF (ACCOUNT-EXIT). */
  requireCsrf?: boolean;
  /** Query string for store order branch scoping (?branchId=). */
  searchParams?: Record<string, string>;
  /** Additional request headers (e.g. mini-app platform hints). */
  extraHeaders?: Record<string, string>;
};

function pathWithSearch(path: string, searchParams?: Record<string, string>): string {
  if (!searchParams || Object.keys(searchParams).length === 0) {
    return path;
  }
  const qs = new URLSearchParams(searchParams);
  const joiner = path.includes("?") ? "&" : "?";
  return `${path}${joiner}${qs.toString()}`;
}

export type RemcardFetchMeta = {
  idempotentReplayed: boolean;
};

async function buildRemcardFetchHeaders(options: FetchOptions): Promise<HeadersInit> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (options.idempotencyKey) {
    headers["Idempotency-Key"] = options.idempotencyKey;
  }
  if (options.extraHeaders) {
    for (const [key, value] of Object.entries(options.extraHeaders)) {
      headers[key] = value;
    }
  }
  const method = options.method ?? "GET";
  if (method !== "GET" && options.requireCsrf) {
    await withCsrfHeaders(headers);
  }
  return headers;
}

/**
 * Browser-safe client: calls the local BFF proxy, never the RemCard backend directly.
 * Cookies from the partner origin are forwarded server-side by the proxy route.
 */
export async function remcardFetchBlob(
  path: string,
  options: Omit<FetchOptions, "body"> & { body?: RemcardFetchBody } = {},
): Promise<{ blob: Blob; filename: string | null }> {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const method = options.method ?? "GET";
  const headers = await buildRemcardFetchHeaders({
    ...options,
    method: method === "GET" ? "GET" : method,
    requireCsrf: method !== "GET" ? true : options.requireCsrf,
  });
  const response = await fetch(`/api/remcard${normalizedPath}`, {
    method,
    credentials: "include",
    cache: "no-store",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (!response.ok) {
    let errorBody: ApiErrorBody | null = null;
    try {
      const text = await response.text();
      errorBody = text ? (JSON.parse(text) as ApiErrorBody) : null;
    } catch {
      // ignore parse errors for binary responses
    }
    throw new RemcardApiError(
      response.status,
      remcardApiErrorMessage(response.status, response.statusText, errorBody),
      errorBody,
    );
  }

  const disposition = response.headers.get("content-disposition");
  const blob = await response.blob();
  return { blob, filename: parseContentDispositionFilename(disposition) };
}

export async function remcardFetch<T>(
  path: string,
  options: FetchOptions = {},
): Promise<T> {
  const { payload } = await remcardFetchWithMeta<T>(path, options);
  return payload;
}

export async function remcardFetchWithMeta<T>(
  path: string,
  options: FetchOptions = {},
): Promise<{ payload: T; meta: RemcardFetchMeta }> {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const urlPath = pathWithSearch(normalizedPath, options.searchParams);

  let response: Response;
  try {
    response = await fetch(`/api/remcard${urlPath}`, {
      method: options.method ?? "GET",
      headers: await buildRemcardFetchHeaders(options),
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      credentials: "include",
      cache: "no-store",
      signal: options.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    throw new RemcardApiError(0, "Сетевая ошибка", null);
  }

  const text = await response.text();
  let payload: T | ApiErrorBody | null = null;
  if (text) {
    try {
      payload = JSON.parse(text) as T | ApiErrorBody;
    } catch {
      if (!response.ok) {
        throw new RemcardApiError(
          response.status,
          remcardApiErrorMessage(response.status, response.statusText, null),
          null,
        );
      }
      throw new RemcardApiError(response.status, "Некорректный ответ сервера", null);
    }
  }

  if (!response.ok) {
    const errorBody =
      payload && typeof payload === "object" ? (payload as ApiErrorBody) : null;
    throw new RemcardApiError(
      response.status,
      remcardApiErrorMessage(response.status, response.statusText, errorBody),
      errorBody,
    );
  }

  return {
    payload: payload as T,
    meta: {
      idempotentReplayed: response.headers.get("Idempotent-Replayed") === "true",
    },
  };
}

export async function getAuthMe() {
  return remcardFetch<AuthMeResponse>("/api/auth/me");
}

export const remcardApiPaths = {
  authMe: "/api/auth/me",
  authLogout: "/api/auth/logout",
  authVerifyCode: "/api/auth/verify-code",
  proProfile: "/api/pro/profile",
  partnershipList: "/api/partnership/list",
  storeBonusList: "/api/store/bonus-list",
  storeOrderPreview: "/api/store/order/preview",
  storeOrder: "/api/store/order",
  certificate: "/api/certificate",
  storeCertificate: "/api/store/certificate",
  storeCertificateAvailablePartners: "/api/store/certificate/available-partners",
  proOrders: "/api/pro/orders",
  proWalletBalance: "/api/pro/wallet/balance",
  proWalletTransactions: "/api/pro/wallet/transactions",
} as const;

/** POST /api/partnership/[id]/remind */
export function partnershipRemindPath(partnershipId: string): string {
  return `/api/partnership/${encodeURIComponent(partnershipId.trim())}/remind`;
}

export function getRemcardApiBaseUrl() {
  return appConfig.remcardApiBaseUrl ?? "(not configured)";
}
