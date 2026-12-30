import { appConfig, isBackendConfigured, requireBackendBaseUrl } from "./config";
import {
  applyUpstreamAuthHeaders,
  assertBackendUrlWithoutCredentials,
} from "./remcard-upstream-auth";
import { parseStoreOrderIdempotencyKey } from "./store-order-idempotency-key";
import {
  branchByIdPath,
  branchEmployeeByIdPath,
  branchEmployeeTransferPath,
  branchSubPath,
  inviteByIdPath,
  proEmployeeByIdPath,
} from "./remcard-proxy-ids";
import { isRepairOfferLogoProxyPath } from "@/lib/repair-offer-logo-storage";
import { CSRF_COOKIE, CSRF_HEADER } from "@/lib/csrf-constants";
import {
  proxyPathForwardsContentDisposition,
  validateProxyContentDisposition,
} from "@/lib/proxy-content-disposition";

export const UPSTREAM_TIMEOUT_MS = 15_000;
/** ZIP-импорт проекта до 50 МБ может дольше идти на upstream. */
export const REPAIR_PROJECT_IMPORT_UPSTREAM_TIMEOUT_MS = 120_000;
/** Выгрузка каталога 1С: архив до 2 МБ, отдельные файлы до 30 МБ. */
export const PARTNER_CATALOG_UPLOAD_1C_UPSTREAM_TIMEOUT_MS = 120_000;

export function upstreamTimeoutMsForPath(method: string, pathname: string): number {
  if (method.toUpperCase() === "POST" && pathname === "/api/pro/repair-projects/import") {
    return REPAIR_PROJECT_IMPORT_UPSTREAM_TIMEOUT_MS;
  }
  if (
    method.toUpperCase() === "POST" &&
    (pathname === "/api/pro/organization/partner-products/upload-1c" ||
      pathname === "/api/pro/organization/partner-products/own-catalog/upload")
  ) {
    return PARTNER_CATALOG_UPLOAD_1C_UPSTREAM_TIMEOUT_MS;
  }
  return UPSTREAM_TIMEOUT_MS;
}

const SESSION_COOKIE = "remcard-token";
const PRO_BRANCH_CONTEXT_COOKIE = "remcard-pro-branch";
const ADMIN_RETURN_COOKIE = "remcard-admin-return";
const ANALYTICS_CONSENT_COOKIE = "cookie-consent";
/** HttpOnly pilot cookie from POST /api/pro/mini-app/session — scoped, not a global allowlist member. */
export const MINI_APP_SESSION_COOKIE = "remcard-mini-app-session";
/** Partitioned cookies for cross-site MAX iframe (SameSite=None); regular PROF cookie unchanged. */
export const MINI_APP_EMBEDDED_TOKEN_COOKIE = "remcard-mini-app-embedded-token";
export const MINI_APP_EMBEDDED_BIND_COOKIE = "remcard-mini-app-embedded-bind";
export const MINI_APP_LAUNCH_HEADER = "x-remcard-mini-app-launch";
export const MINI_APP_EMBEDDED_HEADER = "x-remcard-mini-app-embedded";
/** Cookie-independent signed session token (fallback when third-party cookies are blocked). */
export const MINI_APP_SESSION_TOKEN_HEADER = "x-remcard-mini-app-token";

const ALLOWED_COOKIE_NAMES = new Set([
  SESSION_COOKIE,
  PRO_BRANCH_CONTEXT_COOKIE,
  ADMIN_RETURN_COOKIE,
  CSRF_COOKIE,
]);

const MINI_APP_SESSION_COOKIE_UPSTREAM_PATHS = new Set([
  "/api/pro/mini-app/bootstrap",
  "/api/pro/mini-app/wallet/settlements",
  "/api/pro/mini-app/scan",
  "/api/pro/mini-app/certificate",
  "/api/pro/mini-app/certificate/options",
  "/api/pro/mini-app/store/order",
  "/api/pro/mini-app/store/order/preview",
  "/api/pro/mini-app/partnership/invite-context",
  "/api/pro/mini-app/partnership/link-invite",
  "/api/pro/mini-app/partnership/discussion-invite",
  "/api/pro/mini-app/auth/send-code",
  "/api/pro/mini-app/auth/verify-code",
]);

export function extraAllowedCookieNamesForProxyRequest(
  pathname: string,
): ReadonlySet<string> | undefined {
  if (MINI_APP_SESSION_COOKIE_UPSTREAM_PATHS.has(pathname)) {
    return new Set<string>([
      MINI_APP_SESSION_COOKIE,
      MINI_APP_EMBEDDED_TOKEN_COOKIE,
      MINI_APP_EMBEDDED_BIND_COOKIE,
    ]);
  }
  return undefined;
}

export function filterAllowedSetCookiesForProxyPath(
  pathname: string,
  setCookies: readonly string[],
): string[] {
  const allowed = new Set(ALLOWED_COOKIE_NAMES);
  if (pathname === "/api/pro/mini-app/session" || pathname.startsWith("/api/pro/mini-app/auth/")) {
    allowed.add(MINI_APP_SESSION_COOKIE);
    allowed.add(MINI_APP_EMBEDDED_TOKEN_COOKIE);
    allowed.add(MINI_APP_EMBEDDED_BIND_COOKIE);
  }
  return setCookies.filter((cookie) => {
    const firstSegment = cookie.split(";")[0] ?? "";
    const name = getCookieHeaderName(firstSegment);
    return Boolean(name && allowed.has(name));
  });
}
const UNSAFE_LOCATION_CHARS = /[\u0000-\u001F\u007F\\]/;
const ENCODED_CONTROL_CHARS = /%(?:0[0-9a-fA-F]|1[0-9a-fA-F]|7[Ff])/;

const ALLOWED_ROUTES: ReadonlyArray<{ methods: ReadonlySet<string>; pattern: RegExp }> =
  [
    { methods: new Set(["GET", "PATCH"]), pattern: /^\/api\/auth\/me$/ },
    { methods: new Set(["GET"]), pattern: /^\/api\/pro\/admin\/auth\/capabilities$/ },
    { methods: new Set(["POST"]), pattern: /^\/api\/pro\/admin\/auth\/password-login$/ },
    { methods: new Set(["POST"]), pattern: /^\/api\/pro\/admin\/auth\/change-password$/ },
    { methods: new Set(["GET", "POST"]), pattern: /^\/api\/pro\/admin\/access\/users$/ },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/admin\/access\/users\/[\w-]+\/revoke$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/admin\/access\/users\/[\w-]+\/reset-password$/,
    },
    { methods: new Set(["GET"]), pattern: /^\/api\/pro\/admin\/access\/audit$/ },
    /* A17a: exact readonly list for R1 «Команда». No /api/admin/* wildcard; no write/search. */
    { methods: new Set(["GET"]), pattern: /^\/api\/admin\/team$/ },
    /* A21a: exact readonly GET for R1 «Клиенты» (role=CLIENT via query). No wildcard, no write, no /users/:id. */
    { methods: new Set(["GET"]), pattern: /^\/api\/admin\/users$/ },
    { methods: new Set(["GET", "POST"]), pattern: /^\/api\/pro\/admin\/test-users$/ },
    { methods: new Set(["POST"]), pattern: /^\/api\/pro\/admin\/test-users\/return$/ },
    {
      methods: new Set(["POST", "PATCH"]),
      pattern: /^\/api\/pro\/admin\/test-users\/[\w-]+$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/admin\/test-users\/[\w-]+\/enter$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/admin\/test-users\/[\w-]+\/reset$/,
    },
    { methods: new Set(["GET"]), pattern: /^\/api\/pro\/admin\/partners\/registry$/ },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/pro\/admin\/partners\/[\w-]+\/partnerships$/,
    },
    { methods: new Set(["GET"]), pattern: /^\/api\/pro\/admin\/management\/overview$/ },
    { methods: new Set(["GET"]), pattern: /^\/api\/admin\/analytics$/ },
    { methods: new Set(["GET", "PATCH"]), pattern: /^\/api\/pro\/admin\/notification-settings$/ },
    { methods: new Set(["GET"]), pattern: /^\/api\/pro\/admin\/notification-bind\/status$/ },
    { methods: new Set(["POST"]), pattern: /^\/api\/pro\/admin\/notification-bind\/start$/ },
    { methods: new Set(["GET"]), pattern: /^\/api\/pro\/admin\/notifications\/unread-count$/ },
    { methods: new Set(["POST"]), pattern: /^\/api\/pro\/admin\/notifications\/mark-all-read$/ },
    { methods: new Set(["GET"]), pattern: /^\/api\/pro\/admin\/notifications$/ },
    {
      methods: new Set(["PATCH"]),
      pattern: /^\/api\/pro\/admin\/notifications\/[\w-]+\/read$/,
    },
    { methods: new Set(["POST"]), pattern: /^\/api\/pro\/activity\/session-visit$/ },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/pro\/admin\/partners\/[\w-]+\/lifecycle\/preview$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/admin\/partners\/[\w-]+\/lifecycle$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/pro\/admin\/partners\/[\w-]+\/demo-supersession\/preview$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/admin\/partners\/[\w-]+\/demo-supersession$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/admin\/partners\/[\w-]+\/account-delete\/preview$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/admin\/partners\/[\w-]+\/account-delete$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/admin\/partners\/[\w-]+\/wallet-operations$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/admin\/partners\/[\w-]+\/wallet-operations\/hide$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/admin\/partners\/[\w-]+\/wallet-operations\/restore$/,
    },
    { methods: new Set(["GET"]), pattern: /^\/api\/pro\/admin\/moderation$/ },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/pro\/admin\/moderation\/partners\/[\w-]+$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/pro\/admin\/moderation\/partners\/[\w-]+\/public-preview$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/admin\/moderation\/partners\/[\w-]+\/(approve|reject|revise)$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/pro\/admin\/moderation\/organizations\/[\w-]+$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/pro\/admin\/moderation\/organizations\/[\w-]+\/public-preview$/,
    },
    {
      methods: new Set(["POST"]),
      pattern:
        /^\/api\/pro\/admin\/moderation\/organizations\/[\w-]+\/(approve|approve-all|reject|revise)$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/pro\/admin\/moderation\/branches\/[\w-]+$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/admin\/moderation\/branches\/[\w-]+\/(approve|reject|revise)$/,
    },
    { methods: new Set(["POST"]), pattern: /^\/api\/upload$/ },
    { methods: new Set(["POST"]), pattern: /^\/api\/auth\/logout$/ },
    { methods: new Set(["POST"]), pattern: /^\/api\/auth\/logout-all-sessions$/ },
    { methods: new Set(["POST"]), pattern: /^\/api\/auth\/verify-code$/ },
    { methods: new Set(["POST"]), pattern: /^\/api\/account\/consent$/ },
    { methods: new Set(["GET"]), pattern: /^\/api\/account\/cabinet-readiness$/ },
    { methods: new Set(["GET", "PATCH"]), pattern: /^\/api\/pro\/profile$/ },
    { methods: new Set(["GET", "POST"]), pattern: /^\/api\/pro\/portfolio$/ },
    {
      methods: new Set(["PATCH", "DELETE"]),
      pattern: /^\/api\/pro\/portfolio\/[\w-]+$/,
    },
    { methods: new Set(["GET", "POST"]), pattern: /^\/api\/pro\/repair-projects$/ },
    { methods: new Set(["GET"]), pattern: /^\/api\/pro\/repair-projects\/staff$/ },
    { methods: new Set(["POST"]), pattern: /^\/api\/pro\/repair-projects\/bulk$/ },
    { methods: new Set(["POST"]), pattern: /^\/api\/pro\/repair-projects\/import$/ },
    { methods: new Set(["GET"]), pattern: /^\/api\/pro\/repair-projects\/transfers\/incoming$/ },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/repair-projects\/transfers\/[^/]+\/accept$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/repair-projects\/transfers\/[^/]+\/decline$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/pro\/repair-projects\/transfers\/link\/[^/]+$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/repair-projects\/transfers\/link\/[^/]+\/accept$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/repair-projects\/transfers\/link\/[^/]+\/decline$/,
    },
    {
      methods: new Set(["POST"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference(?:\/|$)|estimate(?:\/|$)|bulk(?:\/|$)|rates(?:\/|$)|tasks(?:\/|$)|purchases(?:\/|$)|import(?:\/|$)|transfers(?:\/|$))[^/]+\/copy$/,
    },
    {
      methods: new Set(["POST", "DELETE"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference(?:\/|$)|estimate(?:\/|$)|bulk(?:\/|$)|rates(?:\/|$)|tasks(?:\/|$)|purchases(?:\/|$)|import(?:\/|$)|transfers(?:\/|$))[^/]+\/transfer$/,
    },
    {
      methods: new Set(["POST"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$|bulk$|rates$|tasks$|purchases$)[^/]+\/archive$/,
    },
    {
      methods: new Set(["POST"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$|bulk$|rates$|tasks$|purchases$)[^/]+\/unarchive$/,
    },
    {
      methods: new Set(["POST"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$|bulk$|rates$|tasks$|purchases$)[^/]+\/trash$/,
    },
    {
      methods: new Set(["POST"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$|bulk$|rates$|tasks$|purchases$)[^/]+\/restore$/,
    },
    {
      methods: new Set(["DELETE"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$|bulk$|rates$|tasks$|purchases$)[^/]+\/purge$/,
    },
    {
      methods: new Set(["PATCH"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$|bulk$|rates$|tasks$|purchases$)[^/]+\/rights$/,
    },
    {
      methods: new Set(["GET"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$|bulk$|rates$|tasks$|purchases$)[^/]+\/events$/,
    },
    {
      methods: new Set(["POST"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$|bulk$|rates$|tasks$|purchases$)[^/]+\/export$/,
    },
    {
      methods: new Set(["GET", "POST"]),
      pattern: /^\/api\/pro\/repair-projects\/rates$/,
    },
    {
      methods: new Set(["PATCH", "DELETE"]),
      pattern: /^\/api\/pro\/repair-projects\/rates\/[^/]+$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/repair-projects\/rates\/import$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/pro\/repair-projects\/rates\/export$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/pro\/repair-projects\/rates\/template$/,
    },
    {
      methods: new Set(["POST", "DELETE"]),
      pattern: /^\/api\/pro\/repair-projects\/rates\/integration-request$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/pro\/repair-projects\/reference\/calculator$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/pro\/repair-projects\/reference\/navigator$/,
    },
    { methods: new Set(["POST"]), pattern: /^\/api\/pro\/repair-projects\/estimate$/ },
    { methods: new Set(["POST"]), pattern: /^\/api\/pro\/repair-projects\/wizard\/offer$/ },
    { methods: new Set(["POST"]), pattern: /^\/api\/pro\/repair-projects\/wizard\/worker-link$/ },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/repair-projects\/worker-link\/claim$/,
    },
    {
      methods: new Set(["GET", "PUT", "DELETE"]),
      pattern: /^\/api\/pro\/repair-projects\/drafts\/[^/]+$/,
    },
    {
      methods: new Set(["PATCH"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/stages\/[^/]+$/,
    },
    {
      methods: new Set(["POST"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/stages\/[^/]+\/photos$/,
    },
    {
      methods: new Set(["PATCH", "DELETE"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/stages\/[^/]+\/photos\/[^/]+$/,
    },
    {
      methods: new Set(["POST"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/stages\/[^/]+\/expenses$/,
    },
    {
      methods: new Set(["PATCH", "DELETE"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/stages\/[^/]+\/expenses\/[^/]+$/,
    },
    {
      methods: new Set(["POST"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/stages\/[^/]+\/timers\/[^/]+\/start$/,
    },
    {
      methods: new Set(["POST"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/stages\/[^/]+\/timers\/[^/]+\/stop$/,
    },
    {
      methods: new Set(["POST"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/stages\/[^/]+\/subs$/,
    },
    {
      methods: new Set(["PATCH", "DELETE"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/stages\/[^/]+\/subs\/[^/]+$/,
    },
    {
      methods: new Set(["POST"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/tasks\/bulk$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/tasks$/,
    },
    {
      methods: new Set(["PATCH", "DELETE"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/tasks\/[^/]+$/,
    },
    {
      methods: new Set(["GET"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/calcs\/reference$/,
    },
    {
      methods: new Set(["GET", "POST"]),
      pattern: /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/calcs$/,
    },
    {
      methods: new Set(["POST"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/calcs\/[^/]+\/versions$/,
    },
    {
      methods: new Set(["POST"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/calcs\/[^/]+\/send$/,
    },
    {
      methods: new Set(["POST"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/calcs\/[^/]+\/apply-rates$/,
    },
    {
      methods: new Set(["GET", "PATCH", "DELETE"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/calcs\/[^/]+$/,
    },
    {
      methods: new Set(["POST"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/send-estimate$/,
    },
    {
      methods: new Set(["PATCH"]),
      pattern: /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/estimate$/,
    },
    {
      methods: new Set(["GET", "PATCH"]),
      pattern: /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/offer$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/offer\/send$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/offer\/revoke$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/pro\/repair-projects\/purchases$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/pro\/repair-projects\/(?!reference$|estimate$|purchases$)[^/]+\/purchases$/,
    },
    {
      methods: new Set(["GET", "POST"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/stages\/[^/]+\/purchases$/,
    },
    {
      methods: new Set(["POST"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/stages\/[^/]+\/purchases\/bought$/,
    },
    {
      methods: new Set(["PATCH", "DELETE"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/stages\/[^/]+\/purchases\/[^/]+$/,
    },
    {
      methods: new Set(["GET"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/material-request\/sellers$/,
    },
    {
      methods: new Set(["GET", "PATCH"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/stages\/[^/]+\/material-request$/,
    },
    {
      methods: new Set(["POST"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/stages\/[^/]+\/material-request\/send$/,
    },
    {
      methods: new Set(["POST"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/stages\/[^/]+\/material-request\/revoke$/,
    },
    {
      methods: new Set(["GET"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/stages\/[^/]+\/material-request\/pdf$/,
    },
    {
      methods: new Set(["POST"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/stages\/[^/]+\/material-request\/choose$/,
    },
    {
      methods: new Set(["POST"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/stages\/[^/]+\/material-request\/bought$/,
    },
    {
      methods: new Set(["GET", "PATCH"]),
      pattern: /^\/api\/pro\/repair-projects\/profile\/offer$/,
    },
    {
      methods: new Set(["POST", "DELETE"]),
      pattern: /^\/api\/pro\/repair-projects\/profile\/offer\/contacts$/,
    },
    {
      methods: new Set(["POST", "DELETE"]),
      pattern: /^\/api\/pro\/repair-projects\/profile\/offer\/logo$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/repair-projects\/profile\/offer\/staff$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/pro\/repair-projects\/tasks$/,
    },
    {
      methods: new Set(["POST"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$|tasks$)[^/]+\/members$/,
    },
    {
      methods: new Set(["PATCH"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/members\/[^/]+$/,
    },
    {
      methods: new Set(["POST"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/members\/accept$/,
    },
    {
      methods: new Set(["POST"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/assign$/,
    },
    {
      methods: new Set(["POST"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/stages\/[^/]+\/submit$/,
    },
    {
      methods: new Set(["POST"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/stages\/[^/]+\/recall$/,
    },
    {
      methods: new Set(["POST"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/stages\/[^/]+\/extras$/,
    },
    {
      methods: new Set(["PATCH", "DELETE"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/stages\/[^/]+\/extras\/[^/]+$/,
    },
    {
      methods: new Set(["POST"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/progress-link\/send$/,
    },
    {
      methods: new Set(["POST"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/progress-link\/revoke$/,
    },
    {
      methods: new Set(["POST"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/team\/[^/]+\/worker-link$/,
    },
    {
      methods: new Set(["POST"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/team\/[^/]+\/worker-link\/revoke$/,
    },
    {
      methods: new Set(["POST"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/team\/[^/]+\/remind$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/money$/,
    },
    {
      methods: new Set(["POST"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/customer-payments$/,
    },
    {
      methods: new Set(["PATCH", "DELETE"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/customer-payments\/[^/]+$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/fund$/,
    },
    {
      methods: new Set(["PATCH"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/fund\/[^/]+$/,
    },
    {
      methods: new Set(["GET", "POST"]),
      pattern: /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/files$/,
    },
    {
      methods: new Set(["PATCH", "DELETE"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference$|estimate$)[^/]+\/files\/[^/]+$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/files\/repair-offer-logos\/[^/]+$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/public\/repair-offers\/[^/]+$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/public\/repair-offers\/[^/]+\/answer$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/public\/repair-projects\/worker\/[^/]+$/,
    },
    {
      methods: new Set(["PATCH"]),
      pattern: /^\/api\/public\/repair-projects\/worker\/[^/]+\/tasks\/[^/]+$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/public\/repair-projects\/worker\/[^/]+\/photos$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/public\/repair-projects\/worker\/[^/]+\/comment$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/public\/repair-projects\/worker\/[^/]+\/ready$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/public\/repair-material-requests\/[^/]+$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/public\/repair-material-requests\/[^/]+\/reply$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/public\/door-purchases\/[^/]+$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/public\/door-offers\/[^/]+$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/public\/door-colleague\/[^/]+$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/public\/calc-crew-tasks\/[^/]+$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/public\/door-purchases\/[^/]+\/answer$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/public\/door-purchases\/[^/]+\/shipped$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/public\/repair-projects\/[^/]+$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/public\/repair-projects\/[^/]+\/stages\/[^/]+\/accept$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/public\/repair-projects\/[^/]+\/stages\/[^/]+\/return$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/public\/repair-projects\/[^/]+\/extras\/[^/]+\/answer$/,
    },
    {
      methods: new Set(["GET", "PATCH"]),
      pattern:
        /^\/api\/pro\/repair-projects\/(?!reference(?:\/|$)|estimate(?:\/|$)|bulk(?:\/|$)|rates(?:\/|$)|tasks(?:\/|$)|purchases(?:\/|$)|import(?:\/|$)|transfers(?:\/|$))[^/]+$/,
    },
    { methods: new Set(["GET", "POST"]), pattern: /^\/api\/pro\/partner-type\/switch$/ },
    { methods: new Set(["GET"]), pattern: /^\/api\/pro\/partner-taxonomy$/ },
    { methods: new Set(["GET", "POST"]), pattern: /^\/api\/pro\/partner-orders$/ },
    { methods: new Set(["PATCH"]), pattern: /^\/api\/pro\/partner-orders\/[^/]+$/ },
    { methods: new Set(["GET"]), pattern: /^\/api\/public\/partner-taxonomy$/ },
    { methods: new Set(["GET", "POST", "PATCH"]), pattern: /^\/api\/pro\/organization$/ },
    { methods: new Set(["GET"]), pattern: /^\/api\/pro\/moderation-notes$/ },
    { methods: new Set(["GET", "PATCH"]), pattern: /^\/api\/pro\/notifications$/ },
    { methods: new Set(["GET"]), pattern: /^\/api\/pro\/notifications\/unread-count$/ },
    { methods: new Set(["GET", "PATCH"]), pattern: /^\/api\/pro\/notifications\/[\w-]+$/ },
    {
      methods: new Set(["GET", "PATCH"]),
      pattern: /^\/api\/pro\/notification-settings$/,
    },
    {
      methods: new Set(["GET", "PATCH"]),
      pattern: /^\/api\/pro\/cabinet-ui-preferences$/,
    },
    { methods: new Set(["GET"]), pattern: /^\/api\/pro\/r03\/status$/ },
    { methods: new Set(["GET"]), pattern: /^\/api\/pro\/employee-issuer\/status$/ },
    { methods: new Set(["GET"]), pattern: /^\/api\/pro\/r04\/status$/ },
    { methods: new Set(["GET"]), pattern: /^\/api\/pro\/r05\/status$/ },
    { methods: new Set(["GET"]), pattern: /^\/api\/pro\/r06\/status$/ },
    {
      methods: new Set(["GET", "PATCH", "DELETE"]),
      pattern: /^\/api\/pro\/specialist-profile\/draft$/,
    },
    { methods: new Set(["POST"]), pattern: /^\/api\/pro\/specialist-profile\/finish$/ },
    { methods: new Set(["GET", "POST"]), pattern: /^\/api\/pro\/taxonomy-proposals$/ },
    {
      methods: new Set(["GET", "PATCH"]),
      pattern: /^\/api\/pro\/partnership-list-preferences\/[\w-]+$/,
    },
    { methods: new Set(["GET", "POST"]), pattern: /^\/api\/pro\/agent-clients$/ },
    { methods: new Set(["POST"]), pattern: /^\/api\/pro\/agent-clients\/batch$/ },
    {
      methods: new Set(["GET", "PATCH", "DELETE"]),
      pattern: /^\/api\/pro\/agent-clients\/[\w-]+$/,
    },
    /* Clients appeals — navigator source exports (K1/K2/K5); strict segments, no /api/pro/* wildcard. */
    { methods: new Set(["GET", "POST"]), pattern: /^\/api\/pro\/client-appeals$/ },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/client-appeals\/batch$/,
    },
    {
      methods: new Set(["GET", "POST", "PATCH", "DELETE"]),
      pattern: /^\/api\/pro\/client-appeals\/working-stages$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/client-appeals\/certificate-entry$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/pro\/client-appeals\/funnel$/,
    },
    {
      methods: new Set(["GET", "PATCH"]),
      pattern:
        /^\/api\/pro\/client-appeals\/(?!batch$|working-stages$|certificate-entry$|funnel$)[\w-]+$/,
    },
    {
      methods: new Set(["PATCH"]),
      pattern:
        /^\/api\/pro\/client-appeals\/(?!batch$|working-stages$|certificate-entry$|funnel$)[\w-]+\/stage$/,
    },
    {
      methods: new Set(["POST"]),
      pattern:
        /^\/api\/pro\/client-appeals\/(?!batch(?:\/|$)|working-stages(?:\/|$)|certificate-entry(?:\/|$)|funnel(?:\/|$))[\w-]+\/order-link$/,
    },
    {
      methods: new Set(["POST"]),
      pattern:
        /^\/api\/pro\/client-appeals\/(?!batch(?:\/|$)|working-stages(?:\/|$)|certificate-entry(?:\/|$)|funnel(?:\/|$))[\w-]+\/question-reply$/,
    },
    { methods: new Set(["GET"]), pattern: /^\/api\/pro\/referred-appeals$/ },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/pro\/referred-appeals\/by-partner\/[\w-]+$/,
    },
    { methods: new Set(["POST"]), pattern: /^\/api\/pro\/referred-appeals\/personal-batch$/ },
    {
      methods: new Set(["GET"]),
      pattern:
        /^\/api\/pro\/referred-appeals\/(?!personal-batch$|by-partner$)[\w-]+$/,
    },
    {
      methods: new Set(["PATCH"]),
      pattern: /^\/api\/pro\/referred-appeals\/[\w-]+\/personal-meta$/,
    },
    { methods: new Set(["GET", "POST"]), pattern: /^\/api\/pro\/agent-certificates$/ },
    { methods: new Set(["POST"]), pattern: /^\/api\/pro\/agent-certificates\/batch$/ },
    {
      methods: new Set(["GET", "PATCH", "DELETE"]),
      pattern: /^\/api\/pro\/agent-certificates\/[\w-]+$/,
    },
    { methods: new Set(["GET", "POST"]), pattern: /^\/api\/pro\/specialist-issuer-certificates$/ },
    { methods: new Set(["POST"]), pattern: /^\/api\/pro\/specialist-issuer-certificates\/batch$/ },
    {
      methods: new Set(["GET", "PATCH", "DELETE"]),
      pattern: /^\/api\/pro\/specialist-issuer-certificates\/[\w-]+$/,
    },
    { methods: new Set(["GET", "POST"]), pattern: /^\/api\/pro\/business-owner-certificates$/ },
    { methods: new Set(["POST"]), pattern: /^\/api\/pro\/business-owner-certificates\/batch$/ },
    {
      methods: new Set(["GET", "PATCH", "DELETE"]),
      pattern: /^\/api\/pro\/business-owner-certificates\/[\w-]+$/,
    },
    {
      methods: new Set(["PATCH"]),
      pattern: /^\/api\/certificate\/[\w-]+\/alias$/,
    },
    { methods: new Set(["GET"]), pattern: /^\/api\/pro\/registration\/capabilities$/ },
    { methods: new Set(["POST"]), pattern: /^\/api\/pro\/registration\/agent\/finish$/ },
    { methods: new Set(["POST"]), pattern: /^\/api\/pro\/registration\/join\/finish$/ },
    { methods: new Set(["POST"]), pattern: /^\/api\/pro\/registration\/live\/acknowledge$/ },
    { methods: new Set(["GET"]), pattern: /^\/api\/pro\/agent-profile\/status$/ },
    { methods: new Set(["POST"]), pattern: /^\/api\/pro\/agent-profile\/enable-activity$/ },
    { methods: new Set(["GET", "PATCH", "DELETE"]), pattern: /^\/api\/pro\/agent-profile\/draft$/ },
    { methods: new Set(["POST"]), pattern: /^\/api\/pro\/agent-profile\/finish$/ },
    { methods: new Set(["POST"]), pattern: /^\/api\/pro\/agent-activate$/ },
    { methods: new Set(["GET", "POST"]), pattern: /^\/api\/pro\/agent-payout-requisites$/ },
    {
      methods: new Set(["GET", "PATCH"]),
      pattern: /^\/api\/pro\/agent-payout-requisites\/[\w-]+$/,
    },
    { methods: new Set(["POST"]), pattern: /^\/api\/pro\/notification-settings\/test$/ },
    { methods: new Set(["POST"]), pattern: /^\/api\/pro\/notification-bind\/start$/ },
    { methods: new Set(["GET"]), pattern: /^\/api\/pro\/notification-bind\/status$/ },
    { methods: new Set(["GET", "POST", "PATCH"]), pattern: /^\/api\/pro\/organization\/branches$/ },
    { methods: new Set(["GET"]), pattern: /^\/api\/pro\/organization\/partner-products\/access$/ },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/pro\/organization\/partner-products\/door-models$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/pro\/organization\/partner-products\/door-accessories$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/pro\/organization\/partner-products\/trim-kits$/,
    },
    {
      methods: new Set(["PUT"]),
      pattern: /^\/api\/pro\/organization\/partner-products\/trim-kits\/[\w-]+$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/organization\/partner-products\/upload-1c$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/organization\/partner-products\/own-catalog$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/pro\/organization\/partner-products\/own-catalog\/template$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/organization\/partner-products\/own-catalog\/upload$/,
    },
  {
      methods: new Set(["GET", "PUT"]),
      pattern: /^\/api\/pro\/organization\/door-rates$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/pro\/organization\/door-calc\/summary$/,
    },
    {
      methods: new Set(["GET", "POST"]),
      pattern: /^\/api\/pro\/organization\/door-quotes$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/organization\/door-quotes\/bulk$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/pro\/organization\/door-quotes\/responsible-options$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/organization\/door-quotes\/responsible$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/organization\/door-quotes\/orders$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/organization\/door-quotes\/[\w-]+\/offer-link$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/organization\/door-quotes\/colleague-link$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/organization\/door-quotes\/colleague-accept$/,
    },
    {
      methods: new Set(["GET", "PATCH"]),
      pattern: /^\/api\/pro\/organization\/door-quotes\/[\w-]+$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/organization\/door-quotes\/[\w-]+\/status$/,
    },
    {
      methods: new Set(["GET", "POST"]),
      pattern: /^\/api\/pro\/organization\/door-purchases$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/organization\/door-purchases\/bulk$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/pro\/organization\/door-purchases\/responsible-options$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/organization\/door-purchases\/responsible$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/organization\/door-purchases\/[\w-]+\/responsible$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/organization\/door-purchases\/merge$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/organization\/door-purchases\/[\w-]+\/status$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/organization\/door-purchases\/from-quotes$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/organization\/door-purchases\/from-quotes\/plan$/,
    },
    {
      methods: new Set(["GET", "POST"]),
      pattern: /^\/api\/pro\/organization\/calc-crew-tasks$/,
    },
    {
      methods: new Set(["GET", "PATCH"]),
      pattern: /^\/api\/pro\/organization\/calc-crew-tasks\/[\w-]+$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/organization\/calc-crew-tasks\/[\w-]+\/status$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/organization\/calc-crew-tasks\/bulk$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/pro\/organization\/calc-crew-tasks\/responsible-options$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/organization\/calc-crew-tasks\/responsible$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/organization\/calc-crew-tasks\/[\w-]+\/responsible$/,
    },
    {
      methods: new Set(["GET", "PATCH"]),
      pattern: /^\/api\/pro\/organization\/partner-products$/,
    },
    {
      methods: new Set(["GET", "PATCH"]),
      pattern: /^\/api\/pro\/organization\/partner-products\/models\/[\w.-]+$/,
    },
    {
      methods: new Set(["PATCH"]),
      pattern: /^\/api\/pro\/organization\/partner-products\/show-without-photo$/,
    },
    {
      methods: new Set(["GET", "PATCH"]),
      pattern: /^\/api\/pro\/organization\/partner-products\/branch-rules$/,
    },
    {
      methods: new Set(["GET", "PATCH"]),
      pattern: /^\/api\/pro\/organization\/partner-products\/branch-prices$/,
    },
    {
      methods: new Set(["PATCH", "POST"]),
      pattern: /^\/api\/pro\/organization\/partner-products\/publication$/,
    },
    { methods: new Set(["GET"]), pattern: /^\/api\/pro\/organization\/partner-products\/preview$/ },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/pro\/organization\/partner-products\/suppliers$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/pro\/organization\/partner-products\/suppliers\/[\w-]+\/catalog$/,
    },
    {
      methods: new Set(["GET"]),
      pattern:
        /^\/api\/pro\/organization\/partner-products\/suppliers\/[\w-]+\/catalog\/[\w.-]+$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/pro\/organization\/partner-products\/supplier\/status$/,
    },
    {
      methods: new Set(["POST", "PATCH"]),
      pattern: /^\/api\/pro\/organization\/partner-products\/supplier\/application$/,
    },
    {
      methods: new Set(["PATCH"]),
      pattern: /^\/api\/pro\/organization\/partner-products\/supplier\/card$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/organization\/partner-products\/supplier-listings$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/organization\/partner-products\/supplier-listings\/batch$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/organization\/partner-products\/supplier-listings\/by-category$/,
    },
    {
      methods: new Set(["DELETE"]),
      pattern: /^\/api\/pro\/organization\/partner-products\/supplier-listings\/[\w-]+$/,
    },
    { methods: new Set(["GET"]), pattern: /^\/api\/admin\/suppliers$/ },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/admin\/suppliers\/[\w-]+$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/admin\/suppliers\/[\w-]+\/(approve|revise|reject|revoke|restore)$/,
    },
    { methods: new Set(["GET"]), pattern: /^\/api\/pro\/admin\/taxonomy-proposals$/ },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/pro\/admin\/taxonomy-proposals\/[\w-]+$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/admin\/taxonomy-proposals\/[\w-]+\/decision$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/catalog\/org\/[\w-]+\/partner-products$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/catalog\/org\/[\w-]+\/partner-products\/[\w.-]+$/,
    },
    { methods: new Set(["GET", "PATCH"]), pattern: branchByIdPath() },
    { methods: new Set(["GET"]), pattern: /^\/api\/leads$/ },
    { methods: new Set(["GET"]), pattern: /^\/api\/leads\/[\w-]+$/ },
    { methods: new Set(["PATCH"]), pattern: /^\/api\/leads\/[\w-]+\/status$/ },
    { methods: new Set(["GET", "POST"]), pattern: /^\/api\/leads\/[\w-]+\/replies$/ },
    { methods: new Set(["GET"]), pattern: /^\/api\/pro\/organization\/material-requests$/ },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/pro\/organization\/material-requests\/new-count$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/pro\/organization\/material-requests\/[\w-]+$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/organization\/material-requests\/[\w-]+\/reply$/,
    },
    { methods: new Set(["GET"]), pattern: /^\/api\/pro\/organization\/employees-overview$/ },
    { methods: new Set(["GET"]), pattern: /^\/api\/pro\/business-home\/metrics$/ },
    { methods: new Set(["POST"]), pattern: /^\/api\/pro\/mini-app\/session$/ },
    { methods: new Set(["POST"]), pattern: /^\/api\/pro\/mini-app\/auth\/send-code$/ },
    { methods: new Set(["POST"]), pattern: /^\/api\/pro\/mini-app\/auth\/verify-code$/ },
    { methods: new Set(["GET"]), pattern: /^\/api\/pro\/mini-app\/bootstrap$/ },
    { methods: new Set(["GET"]), pattern: /^\/api\/pro\/mini-app\/wallet\/settlements$/ },
    { methods: new Set(["GET"]), pattern: /^\/api\/pro\/mini-app\/scan$/ },
    { methods: new Set(["POST"]), pattern: /^\/api\/pro\/mini-app\/certificate$/ },
    { methods: new Set(["GET"]), pattern: /^\/api\/pro\/mini-app\/certificate\/options$/ },
    { methods: new Set(["POST"]), pattern: /^\/api\/pro\/mini-app\/store\/order\/preview$/ },
    { methods: new Set(["POST"]), pattern: /^\/api\/pro\/mini-app\/store\/order$/ },
    { methods: new Set(["GET"]), pattern: /^\/api\/pro\/mini-app\/partnership\/invite-context$/ },
    { methods: new Set(["POST"]), pattern: /^\/api\/pro\/mini-app\/partnership\/link-invite$/ },
    { methods: new Set(["POST"]), pattern: /^\/api\/pro\/mini-app\/partnership\/discussion-invite$/ },
    { methods: new Set(["GET"]), pattern: /^\/api\/store\/scan$/ },
    {
      methods: new Set(["GET", "POST"]),
      pattern: /^\/api\/pro\/organization\/permission-templates$/,
    },
    {
      methods: new Set(["GET", "POST"]),
      pattern: /^\/api\/pro\/organization\/permission-templates$/,
    },
    {
      methods: new Set(["PATCH", "DELETE"]),
      pattern: /^\/api\/pro\/organization\/team-members\/[a-zA-Z0-9_-]{1,128}$/,
    },
    { methods: new Set(["GET", "PATCH"]), pattern: /^\/api\/pro\/context$/ },
    {
      methods: new Set(["GET", "POST", "DELETE"]),
      pattern: /^\/api\/pro\/limits\/org$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/partner\/[\w-]+\/certificate-program-summary$/,
    },
    { methods: new Set(["GET", "PATCH"]), pattern: /^\/api\/pro\/certificate-policy$/ },
    { methods: new Set(["POST"]), pattern: /^\/api\/pro\/organization\/submit-for-moderation$/ },
    { methods: new Set(["POST"]), pattern: branchSubPath("/submit-for-moderation") },
    { methods: new Set(["GET", "PATCH"]), pattern: branchSubPath("/public-contacts") },
    { methods: new Set(["GET", "POST"]), pattern: branchSubPath("/employees") },
    { methods: new Set(["PATCH", "DELETE"]), pattern: branchEmployeeByIdPath() },
    { methods: new Set(["POST"]), pattern: branchEmployeeTransferPath() },
    { methods: new Set(["GET", "POST"]), pattern: /^\/api\/pro\/invites$/ },
    { methods: new Set(["DELETE", "PATCH"]), pattern: inviteByIdPath() },
    { methods: new Set(["GET"]), pattern: /^\/api\/pro\/employees$/ },
    { methods: new Set(["PATCH", "DELETE"]), pattern: proEmployeeByIdPath() },
    { methods: new Set(["GET"]), pattern: /^\/api\/invite\/[\w-]+$/ },
    { methods: new Set(["POST"]), pattern: /^\/api\/invite\/accept$/ },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/partnership\/(list|search|incoming-count)$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/partnership\/search\/[\w-]+\/profile$/,
    },
    { methods: new Set(["POST"]), pattern: /^\/api\/partnership\/(invite|remind)$/ },
    { methods: new Set(["POST"]), pattern: /^\/api\/partnership\/[\w-]+\/remind$/ },
    { methods: new Set(["GET", "POST"]), pattern: /^\/api\/partnership\/link-invite$/ },
    { methods: new Set(["DELETE", "PATCH"]), pattern: /^\/api\/partnership\/link-invite\/[\w-]+$/ },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/partnership\/link-invite\/[\w-]+\/reissue$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/partnership\/link-invite\/public\/[\w-]+$/,
    },
    { methods: new Set(["POST"]), pattern: /^\/api\/partnership\/link-invite\/accept$/ },
    { methods: new Set(["GET", "POST"]), pattern: /^\/api\/partnership\/discussion-invite$/ },
    {
      methods: new Set(["GET", "DELETE"]),
      pattern: /^\/api\/partnership\/discussion-invite\/(?!join$)[\w-]+$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/partnership\/discussion-invite\/public\/[\w-]+$/,
    },
    { methods: new Set(["POST"]), pattern: /^\/api\/partnership\/discussion-invite\/join$/ },
    { methods: new Set(["PATCH"]), pattern: /^\/api\/partnership\/[\w-]+$/ },
    {
      methods: new Set(["GET", "POST"]),
      pattern: /^\/api\/partnerships\/[\w-]+\/term-change$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/partnerships\/[\w-]+\/term-change\/[\w-]+\/respond$/,
    },
    {
      methods: new Set(["GET", "POST"]),
      pattern: /^\/api\/store\/certificate$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/store\/certificate\/available-partners$/,
    },
    {
      methods: new Set(["GET"]),
      // Certificate id (cuid); reserved subpaths like /issue are not allowlisted.
      pattern: /^\/api\/store\/certificate\/c[a-z0-9]{20,}$/i,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/certificate\/[\w-]+\/pdf$/,
    },
    { methods: new Set(["GET"]), pattern: /^\/api\/certificate\/[\w-]+$/ },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/store\/order(?:\/preview)?$/,
    },
    { methods: new Set(["GET"]), pattern: /^\/api\/store\/bonus-list$/ },
    { methods: new Set(["GET"]), pattern: /^\/api\/store\/orders$/ },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/store\/orders\/c[a-z0-9]{20,}$/i,
    },
    {
      methods: new Set(["PATCH"]),
      pattern: /^\/api\/store\/orders\/c[a-z0-9]{20,}\/receiving-client$/i,
    },
    { methods: new Set(["GET"]), pattern: /^\/api\/pro\/orders$/ },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/pro\/orders\/c[a-z0-9]{20,}$/i,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/pro\/wallet\/(balance|transactions|settlements)$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/pro\/wallet\/settlements\/period$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/pro\/wallet\/settlements\/act$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/pro\/wallet\/settlements\/act\/export$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/pro\/wallet\/payout-register$/,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/wallet\/payout-register\/(request-code|approve|reject|reveal-code|writeoff)$/,
    },
    {
      methods: new Set(["GET", "POST"]),
      pattern: /^\/api\/pro\/wallet\/order-rewards\/c[a-z0-9]{20,}$/i,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/wallet\/settlements\/export$/,
    },
    { methods: new Set(["GET"]), pattern: /^\/api\/pro\/r05\/status$/ },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/pro\/wallet\/agent-receivables\/(overview|partners|orders)$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/pro\/wallet\/agent-receivables\/orders\/c[a-z0-9]{20,}$/i,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/pro\/wallet\/agent-receivables\/export$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/bonus\/(balance|history)$/,
    },
    {
      methods: new Set(["GET"]),
      pattern: /^\/api\/bonus\/c[a-z0-9]{20,}\/payout-actions$/i,
    },
    {
      methods: new Set(["POST"]),
      pattern: /^\/api\/bonus\/c[a-z0-9]{20,}\/pay$/i,
    },
  ];

export function isMultipartFormDataContentType(contentType: string | null): boolean {
  if (!contentType) {
    return false;
  }
  const base = contentType.split(";", 1)[0]?.trim().toLowerCase();
  return base === "multipart/form-data";
}

/** Read mutating request body without corrupting multipart binary payloads. */
export async function readProxyRequestBody(
  method: string,
  contentType: string | null,
  source: { text(): Promise<string>; arrayBuffer(): Promise<ArrayBuffer> },
): Promise<Pick<ProxyRequestInput, "bodyText" | "bodyBinary">> {
  if (method === "GET" || method === "HEAD") {
    return {};
  }
  if (isMultipartFormDataContentType(contentType)) {
    return { bodyBinary: await source.arrayBuffer() };
  }
  return { bodyText: await source.text() };
}

function proxyRequestJsonBody(input: ProxyRequestInput): string {
  if (input.bodyText !== undefined) {
    return input.bodyText;
  }
  if (input.bodyBinary !== undefined) {
    return new TextDecoder("utf-8", { fatal: false }).decode(input.bodyBinary);
  }
  return "";
}

export type ProxyRequestInput = {
  method: string;
  pathname: string;
  search: string;
  contentType: string | null;
  cookieHeader: string | null;
  origin: string | null;
  csrfHeader: string | null;
  bodyText?: string;
  bodyBinary?: ArrayBuffer;
  /** Raw client key, validated and forwarded only for the scoped idempotent POST routes. */
  idempotencyKeyHeader?: string | null;
  miniAppPlatformHeader?: string | null;
  miniAppCertificateCreateHeader?: string | null;
  miniAppLaunchHeader?: string | null;
  miniAppEmbeddedHeader?: string | null;
  miniAppSessionTokenHeader?: string | null;
};

export type ProxyResponseResult =
  | {
      ok: true;
      status: number;
      body: ArrayBuffer | null;
      contentType: string | null;
      setCookies: string[];
      location: string | null;
      idempotentReplayed: string | null;
      contentDisposition: string | null;
    }
  | { ok: false; status: number; body: string };

const STORE_ORDER_PATH = "/api/store/order";
const BONUS_PAY_PATH = /^\/api\/bonus\/[^/]+\/pay$/;

function parseOptionalIdempotencyKey(
  raw: string | null | undefined,
): { ok: true; key: string | null } | { ok: false; error: string } {
  if (raw == null || raw === "") {
    return { ok: true, key: null };
  }
  const parsed = parseStoreOrderIdempotencyKey(raw);
  if (!parsed.ok) {
    return { ok: false, error: parsed.error };
  }
  return { ok: true, key: parsed.key };
}

const MINI_APP_CERTIFICATE_PATH = "/api/pro/mini-app/certificate";

function isMiniAppCertificateProxyPath(method: string, pathname: string): boolean {
  return method.toUpperCase() === "POST" && pathname === MINI_APP_CERTIFICATE_PATH;
}

function isMiniAppStoreCertificateCreate(
  method: string,
  pathname: string,
  miniCreateHeader: string | null | undefined,
): boolean {
  return (
    method.toUpperCase() === "POST" &&
    pathname === "/api/store/certificate" &&
    miniCreateHeader === "1"
  );
}

export function resolveStoreOrderIdempotencyKey(
  method: string,
  pathname: string,
  rawHeader: string | null | undefined,
  miniCreateHeader?: string | null,
): { ok: true; key: string | null } | { ok: false; status: number; body: string } {
  const upper = method.toUpperCase();

  if (isMiniAppCertificateProxyPath(upper, pathname)) {
    const parsed = parseStoreOrderIdempotencyKey(rawHeader);
    if (!parsed.ok) {
      return { ok: false, status: 400, body: JSON.stringify({ error: parsed.error }) };
    }
    return { ok: true, key: parsed.key };
  }

  if (isMiniAppStoreCertificateCreate(upper, pathname, miniCreateHeader)) {
    const parsed = parseStoreOrderIdempotencyKey(rawHeader);
    if (!parsed.ok) {
      return { ok: false, status: 400, body: JSON.stringify({ error: parsed.error }) };
    }
    return { ok: true, key: parsed.key };
  }

  if (
    upper === "POST" &&
    (BONUS_PAY_PATH.test(pathname) || pathname === "/api/pro/agent-certificates" ||
      /^\/api\/pro\/wallet\/order-rewards\/[^/]+$/.test(pathname))
  ) {
    const parsed = parseOptionalIdempotencyKey(rawHeader);
    if (!parsed.ok) {
      return {
        ok: false,
        status: 400,
        body: JSON.stringify({ error: parsed.error }),
      };
    }
    return { ok: true, key: parsed.key };
  }

  const MINI_APP_STORE_ORDER_PATH = "/api/pro/mini-app/store/order";
  if (
    upper !== "POST" ||
    (pathname !== STORE_ORDER_PATH && pathname !== MINI_APP_STORE_ORDER_PATH)
  ) {
    return { ok: true, key: null };
  }

  const parsed = parseStoreOrderIdempotencyKey(rawHeader);
  if (!parsed.ok) {
    return {
      ok: false,
      status: 400,
      body: JSON.stringify({ error: parsed.error }),
    };
  }

  return { ok: true, key: parsed.key };
}

export function normalizeProxyPath(pathSegments: string[]): string | null {
  try {
    const decoded = pathSegments.map((segment) => decodeURIComponent(segment));
    if (
      decoded.some(
        (segment) =>
          segment === ".." ||
          segment === "." ||
          segment.includes("\\") ||
          segment.includes("/"),
      )
    ) {
      return null;
    }
    return `/${decoded.join("/")}`;
  } catch {
    return null;
  }
}

export function isAllowedProxyRoute(method: string, pathname: string): boolean {
  const upperMethod = method.toUpperCase();
  return ALLOWED_ROUTES.some(
    (route) => route.methods.has(upperMethod) && route.pattern.test(pathname),
  );
}

export function getCookieHeaderName(cookiePart: string): string | null {
  const trimmed = cookiePart.trim();
  if (!trimmed) {
    return null;
  }

  const separator = trimmed.indexOf("=");
  const rawName = separator === -1 ? trimmed : trimmed.slice(0, separator);
  const name = rawName.trim();
  return name || null;
}

export function filterAllowedCookies(
  cookieHeader: string | null,
  extraAllowedNames?: ReadonlySet<string>,
): string | null {
  if (!cookieHeader) {
    return null;
  }

  const allowed = extraAllowedNames
    ? new Set<string>([...ALLOWED_COOKIE_NAMES, ...extraAllowedNames])
    : ALLOWED_COOKIE_NAMES;

  const filtered = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .filter((part) => {
      const name = getCookieHeaderName(part);
      return Boolean(name && allowed.has(name));
    });

  return filtered.length > 0 ? filtered.join("; ") : null;
}

export function filterAllowedSetCookies(setCookies: readonly string[]): string[] {
  return setCookies.filter((cookie) => {
    const firstSegment = cookie.split(";")[0] ?? "";
    const name = getCookieHeaderName(firstSegment);
    return Boolean(name && ALLOWED_COOKIE_NAMES.has(name));
  });
}

const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost", "::1"]);

/** Mutating BFF requests must match configured app origin (production-safe). */
export function isAllowedMutatingOrigin(origin: string | null): boolean {
  if (!origin) {
    return false;
  }
  if (origin === appConfig.appUrl) {
    return true;
  }
  if (process.env.REMCARD_PROXY_TRUST_LOOPBACK_ORIGIN !== "1") {
    return false;
  }
  try {
    const parsed = new URL(origin);
    const app = new URL(appConfig.appUrl);
    if (!LOOPBACK_HOSTS.has(parsed.hostname) || !LOOPBACK_HOSTS.has(app.hostname)) {
      return false;
    }
    if (parsed.protocol !== app.protocol) {
      return false;
    }
    return parsed.host === app.host;
  } catch {
    return false;
  }
}

export function responseMustNotIncludeBody(status: number, method: string): boolean {
  const upperMethod = method.toUpperCase();
  return (
    upperMethod === "HEAD" || status === 204 || status === 205 || status === 304
  );
}

function containsUnsafeLocationContent(value: string): boolean {
  if (UNSAFE_LOCATION_CHARS.test(value) || ENCODED_CONTROL_CHARS.test(value)) {
    return true;
  }

  try {
    const decoded = decodeURIComponent(value);
    if (decoded !== value && UNSAFE_LOCATION_CHARS.test(decoded)) {
      return true;
    }
  } catch {
    return true;
  }

  return false;
}

function getTrustedProxyOrigins(backendBaseUrl: string): Set<string> {
  const origins = new Set<string>();

  try {
    origins.add(new URL(assertBackendUrlWithoutCredentials(backendBaseUrl)).origin);
  } catch {
    return origins;
  }

  try {
    origins.add(new URL(appConfig.appUrl).origin);
  } catch {
    // Ignore invalid app URL; backend origin remains enforced.
  }

  return origins;
}

export function validateProxyLocation(
  location: string | null,
  backendBaseUrl: string,
): string | null {
  if (!location) {
    return null;
  }

  const trimmed = location.trim();
  if (!trimmed) {
    return null;
  }

  if (containsUnsafeLocationContent(trimmed)) {
    return null;
  }

  if (trimmed.startsWith("//")) {
    return null;
  }

  const trustedOrigins = getTrustedProxyOrigins(backendBaseUrl);
  if (trustedOrigins.size === 0) {
    return null;
  }

  let parsed: URL;
  try {
    parsed = trimmed.startsWith("/")
      ? new URL(trimmed, assertBackendUrlWithoutCredentials(backendBaseUrl))
      : new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.username || parsed.password) {
    return null;
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return null;
  }

  if (!trustedOrigins.has(parsed.origin)) {
    return null;
  }

  const normalizedTarget = `${parsed.pathname}${parsed.search}${parsed.hash}`;
  if (containsUnsafeLocationContent(normalizedTarget)) {
    return null;
  }

  if (!parsed.pathname.startsWith("/") || parsed.pathname.startsWith("//")) {
    return null;
  }

  const serialized = trimmed.startsWith("/")
    ? normalizedTarget
    : `${parsed.origin}${normalizedTarget}`;

  if (serialized.startsWith("//")) {
    return null;
  }

  for (const trustedOrigin of Array.from(trustedOrigins)) {
    try {
      const resolved = serialized.startsWith("/")
        ? new URL(serialized, trustedOrigin)
        : new URL(serialized);

      if (!trustedOrigins.has(resolved.origin)) {
        return null;
      }
    } catch {
      return null;
    }
  }

  return serialized;
}

export async function proxyRemcardRequest(
  input: ProxyRequestInput,
): Promise<ProxyResponseResult> {
  const pathname = input.pathname;

  if (!isBackendConfigured()) {
    return {
      ok: false,
      status: 503,
      body: JSON.stringify({ error: "Test backend is not configured" }),
    };
  }

  if (!isAllowedProxyRoute(input.method, pathname)) {
    return { ok: false, status: 403, body: JSON.stringify({ error: "Path not allowed" }) };
  }

  const idempotency = resolveStoreOrderIdempotencyKey(
    input.method,
    pathname,
    input.idempotencyKeyHeader,
    input.miniAppCertificateCreateHeader,
  );
  if (!idempotency.ok) {
    return idempotency;
  }

  const upperMethod = input.method.toUpperCase();
  if (
    upperMethod !== "GET" &&
    upperMethod !== "HEAD" &&
    !isAllowedMutatingOrigin(input.origin)
  ) {
    return { ok: false, status: 403, body: JSON.stringify({ error: "Origin not allowed" }) };
  }

  // This cabinet has a version-aware UI. Never silently fall back to the
  // backend's optional-document legacy path used by the existing main site.
  if (upperMethod === "POST" && pathname === "/api/account/consent") {
    let payload: unknown;
    try {
      payload = JSON.parse(proxyRequestJsonBody(input));
    } catch {
      return { ok: false, status: 400, body: JSON.stringify({ error: "INVALID_CONSENT_BODY" }) };
    }
    const documentId = payload && typeof payload === "object"
      ? (payload as { legalDocumentId?: unknown }).legalDocumentId : undefined;
    if (typeof documentId !== "string" || !documentId.trim()) {
      return { ok: false, status: 400, body: JSON.stringify({ error: "LEGAL_DOCUMENT_ID_REQUIRED" }) };
    }
  }

  let backendBaseUrl: string;
  try {
    backendBaseUrl = assertBackendUrlWithoutCredentials(requireBackendBaseUrl());
  } catch (error) {
    return {
      ok: false,
      status: 503,
      body: JSON.stringify({
        error: error instanceof Error ? error.message : "Invalid backend URL",
      }),
    };
  }

  if (isRepairOfferLogoProxyPath(upperMethod, pathname)) {
    const { fetchRepairOfferLogoThroughBff } = await import("@/lib/repair-offer-logo-bff");
    return fetchRepairOfferLogoThroughBff({
      backendBaseUrl,
      pathname,
      search: input.search,
      cookieHeader: input.cookieHeader,
    });
  }

  const targetUrl = new URL(pathname, backendBaseUrl);
  targetUrl.search = input.search;

  const headers = new Headers();
  if (input.contentType) {
    headers.set("content-type", input.contentType);
  }

  const extraCookies =
    extraAllowedCookieNamesForProxyRequest(pathname) ??
    (pathname === "/api/pro/activity/session-visit"
      ? new Set<string>([ANALYTICS_CONSENT_COOKIE])
      : undefined);
  const cookie = filterAllowedCookies(input.cookieHeader, extraCookies);
  if (cookie) {
    headers.set("cookie", cookie);
  }

  const auth = applyUpstreamAuthHeaders(headers);
  if (!auth.ok) {
    return { ok: false, status: 503, body: JSON.stringify({ error: auth.message }) };
  }

  if (idempotency.key) {
    headers.set("Idempotency-Key", idempotency.key);
    if (
      isMiniAppCertificateProxyPath(upperMethod, pathname) ||
      isMiniAppStoreCertificateCreate(upperMethod, pathname, input.miniAppCertificateCreateHeader)
    ) {
      headers.set("x-idempotency-key", idempotency.key);
    }
  }
  const miniPlatform = input.miniAppPlatformHeader?.trim();
  if (
    miniPlatform &&
    (pathname.startsWith("/api/pro/mini-app/") ||
      isMiniAppStoreCertificateCreate(upperMethod, pathname, input.miniAppCertificateCreateHeader))
  ) {
    headers.set("x-remcard-mini-app-platform", miniPlatform);
  }
  if (
    input.miniAppCertificateCreateHeader === "1" &&
    (pathname === MINI_APP_CERTIFICATE_PATH || pathname === "/api/store/certificate")
  ) {
    headers.set("x-remcard-mini-app-certificate-create", "1");
  }
  if (input.miniAppLaunchHeader?.trim() && pathname.startsWith("/api/pro/mini-app/")) {
    headers.set(MINI_APP_LAUNCH_HEADER, input.miniAppLaunchHeader.trim());
  }
  if (input.miniAppEmbeddedHeader === "1" && pathname.startsWith("/api/pro/mini-app/")) {
    headers.set(MINI_APP_EMBEDDED_HEADER, "1");
  }
  if (input.miniAppSessionTokenHeader?.trim() && pathname.startsWith("/api/pro/mini-app/")) {
    headers.set(MINI_APP_SESSION_TOKEN_HEADER, input.miniAppSessionTokenHeader.trim());
  }
  if (input.csrfHeader) {
    headers.set(CSRF_HEADER, input.csrfHeader);
  }

  const init: RequestInit = {
    method: upperMethod,
    headers,
    cache: "no-store",
    redirect: "manual",
    signal: AbortSignal.timeout(upstreamTimeoutMsForPath(upperMethod, pathname)),
  };

  if (upperMethod !== "GET" && upperMethod !== "HEAD") {
    if (input.bodyBinary !== undefined) {
      init.body = new Uint8Array(input.bodyBinary);
    } else if (input.bodyText !== undefined) {
      init.body = input.bodyText;
    }
  }

  let upstream: Response;
  try {
    upstream = await fetch(targetUrl, init);
  } catch (error) {
    const message =
      error instanceof Error && error.name === "TimeoutError"
        ? "Upstream timeout"
        : "Upstream request failed";
    return { ok: false, status: 504, body: JSON.stringify({ error: message }) };
  }

  const body = responseMustNotIncludeBody(upstream.status, upperMethod)
    ? null
    : await upstream.arrayBuffer();

  const rawSetCookies =
    typeof upstream.headers.getSetCookie === "function"
      ? upstream.headers.getSetCookie()
      : upstream.headers.get("set-cookie")
        ? [upstream.headers.get("set-cookie")!]
        : [];

  const location = validateProxyLocation(upstream.headers.get("location"), backendBaseUrl);

  const rawDisposition = upstream.headers.get("content-disposition");
  const contentDisposition =
    proxyPathForwardsContentDisposition(pathname, upperMethod) &&
    body !== null
      ? validateProxyContentDisposition(rawDisposition)
      : null;

  return {
    ok: true,
    status: upstream.status,
    body,
    contentType: upstream.headers.get("content-type"),
    setCookies: filterAllowedSetCookiesForProxyPath(pathname, rawSetCookies),
    location,
    idempotentReplayed: upstream.headers.get("Idempotent-Replayed"),
    contentDisposition,
  };
}

export function buildProxyNextResponse(
  result: ProxyResponseResult,
  proxyPathname?: string,
): Response {
  if (!result.ok) {
    return new Response(result.body, {
      status: result.status,
      headers: {
        "content-type": "application/json",
        "cache-control": "no-store",
      },
    });
  }

  const headers = new Headers();
  if (result.contentType) {
    headers.set("content-type", result.contentType);
  }
  headers.set("cache-control", "no-store");

  if (result.location) {
    headers.set("location", result.location);
  }

  if (result.idempotentReplayed) {
    headers.set("Idempotent-Replayed", result.idempotentReplayed);
  }

  if (result.contentDisposition) {
    headers.set("content-disposition", result.contentDisposition);
  }

  const setCookies = proxyPathname
    ? filterAllowedSetCookiesForProxyPath(proxyPathname, result.setCookies)
    : filterAllowedSetCookies(result.setCookies);
  for (const cookie of setCookies) {
    headers.append("set-cookie", cookie);
  }

  return new Response(result.body, {
    status: result.status,
    headers,
  });
}
