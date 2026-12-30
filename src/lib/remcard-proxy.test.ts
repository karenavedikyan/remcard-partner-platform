import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";
import { NextRequest } from "next/server";
import { buildRemcardProxyRequestInput } from "./remcard-proxy-bff.ts";
import {
  buildProxyNextResponse,
  extraAllowedCookieNamesForProxyRequest,
  filterAllowedCookies,
  filterAllowedSetCookies,
  filterAllowedSetCookiesForProxyPath,
  isAllowedMutatingOrigin,
  isAllowedProxyRoute,
  MINI_APP_SESSION_COOKIE,
  MINI_APP_SESSION_TOKEN_HEADER,
  normalizeProxyPath,
  proxyRemcardRequest,
  responseMustNotIncludeBody,
  UPSTREAM_TIMEOUT_MS,
  REPAIR_PROJECT_IMPORT_UPSTREAM_TIMEOUT_MS,
  upstreamTimeoutMsForPath,
  validateProxyLocation,
} from "./remcard-proxy.ts";

type StubState = {
  lastCookie: string | null;
  lastAuthorization: string | null;
  lastIdempotencyKey: string | null;
  lastRewardBody: string | null;
  lastMiniPlatform: string | null;
  lastMiniCreate: string | null;
  lastXIdempotency: string | null;
  lastMiniSessionToken: string | null;
  hang: boolean;
};

const stubState: StubState = {
  lastCookie: null,
  lastAuthorization: null,
  lastIdempotencyKey: null,
  lastRewardBody: null,
  lastMiniPlatform: null,
  lastMiniCreate: null,
  lastXIdempotency: null,
  lastMiniSessionToken: null,
  hang: false,
};

let stubBaseUrl = "";

const stubServer = createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", stubBaseUrl);
  stubState.lastCookie = request.headers.cookie ?? null;
  stubState.lastAuthorization = request.headers.authorization ?? null;
  stubState.lastMiniPlatform = request.headers["x-remcard-mini-app-platform"] ?? null;
  stubState.lastMiniCreate = request.headers["x-remcard-mini-app-certificate-create"] ?? null;
  stubState.lastXIdempotency = request.headers["x-idempotency-key"] ?? null;
  stubState.lastMiniSessionToken = request.headers[MINI_APP_SESSION_TOKEN_HEADER] ?? null;

  if (stubState.hang) {
    return;
  }

  if (url.pathname === "/api/account/consent") {
    const chunks: Buffer[] = [];
    for await (const chunk of request) chunks.push(Buffer.from(chunk));
    const payload = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    response.writeHead(payload.legalDocumentId === "old-doc" ? 409 : 200, {
      "content-type": "application/json",
    });
    response.end(JSON.stringify(payload.legalDocumentId === "old-doc"
      ? { error: "DOCUMENT_VERSION_MISMATCH", activeLegalDocumentId: "new-doc", version: "2" }
      : { ok: true, consentId: "fixture", legalDocumentId: payload.legalDocumentId, version: "2" }));
    return;
  }

  if (url.pathname === "/api/certificate/demo/pdf") {
    response.writeHead(200, {
      "content-type": "application/pdf",
      "content-disposition": 'attachment; filename="cert.pdf"',
      "set-cookie": "remcard-token=abc; Path=/; HttpOnly",
    });
    response.end(Buffer.from("%PDF-1.4 stub"));
    return;
  }

  if (url.pathname === "/api/auth/verify-code" && request.method === "POST") {
    let payload: { code?: string } = {};
    const chunks: Buffer[] = [];
    for await (const chunk of request) {
      chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
    }
    try {
      payload = JSON.parse(Buffer.concat(chunks).toString("utf8")) as { code?: string };
    } catch {
      payload = {};
    }

    if (payload.code === "123456") {
      response.writeHead(200, {
        "content-type": "application/json",
        "set-cookie": "remcard-token=verified; Path=/; HttpOnly",
      });
      response.end(JSON.stringify({ user: { id: "user-1", displayName: "Test" } }));
      return;
    }

    response.writeHead(401, { "content-type": "application/json" });
    response.end(JSON.stringify({ error: "Неверный или просроченный код" }));
    return;
  }

  if (url.pathname === "/api/auth/logout" && request.method === "POST") {
    response.writeHead(200, {
      "content-type": "application/json",
      "set-cookie": [
        "remcard-token=; Path=/; Max-Age=0",
        "remcard-token=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT",
      ],
    });
    response.end(JSON.stringify({ ok: true }));
    return;
  }

  if (url.pathname === "/api/pro/mini-app/session" && request.method === "POST") {
    response.writeHead(200, {
      "content-type": "application/json",
      "set-cookie": [
        "remcard-token=prof-tok; Path=/; HttpOnly",
        `${MINI_APP_SESSION_COOKIE}=mini-pilot; Path=/; HttpOnly`,
        "unexpected_cookie=evil; Path=/",
      ],
    });
    response.end(
      JSON.stringify({
        status: "ok",
        platform: "telegram",
        sessionToken: "mini-header-tok",
        sessionTokenExpiresAt: "2099-01-01T00:00:00.000Z",
      }),
    );
    return;
  }

  if (url.pathname === "/api/pro/mini-app/bootstrap" && request.method === "GET") {
    const cookie = request.headers.cookie ?? "";
    const token = request.headers[MINI_APP_SESSION_TOKEN_HEADER];
    const ok =
      cookie.includes(`${MINI_APP_SESSION_COOKIE}=mini-pilot`) || token === "mini-header-tok";
    response.writeHead(ok ? 200 : 401, { "content-type": "application/json" });
    response.end(JSON.stringify({ role: ok ? "agent" : null }));
    return;
  }

  if (url.pathname === "/api/pro/mini-app/scan" && request.method === "GET") {
    const cookie = request.headers.cookie ?? "";
    const token = request.headers[MINI_APP_SESSION_TOKEN_HEADER];
    const ok =
      cookie.includes(`${MINI_APP_SESSION_COOKIE}=mini-pilot`) || token === "mini-header-tok";
    response.writeHead(ok ? 200 : 403, { "content-type": "application/json" });
    response.end(JSON.stringify({ state: ok ? "unknown" : "forbidden" }));
    return;
  }

  if (url.pathname === "/api/store/certificate" && request.method === "POST") {
    stubState.lastIdempotencyKey = request.headers["idempotency-key"] ?? null;
    if (stubState.lastMiniCreate !== "1") {
      response.writeHead(200, { "content-type": "application/json" });
      response.end(JSON.stringify({ id: "legacy-cert" }));
      return;
    }
    if (!stubState.lastMiniPlatform || !stubState.lastIdempotencyKey) {
      response.writeHead(400, { "content-type": "application/json" });
      response.end(
        JSON.stringify({
          error: "mini headers",
          platform: Boolean(stubState.lastMiniPlatform),
          idempotency: Boolean(stubState.lastIdempotencyKey),
        }),
      );
      return;
    }
    response.writeHead(201, { "content-type": "application/json" });
    response.end(JSON.stringify({ id: "store-mini-cert" }));
    return;
  }

  if (url.pathname === "/api/pro/mini-app/certificate" && request.method === "POST") {
    stubState.lastIdempotencyKey = request.headers["idempotency-key"] ?? null;
    if (!stubState.lastMiniPlatform) {
      response.writeHead(400, { "content-type": "application/json" });
      response.end(JSON.stringify({ error: "platform" }));
      return;
    }
    if (!stubState.lastIdempotencyKey) {
      response.writeHead(400, { "content-type": "application/json" });
      response.end(JSON.stringify({ error: "idempotency" }));
      return;
    }
    response.writeHead(201, { "content-type": "application/json" });
    response.end(JSON.stringify({ id: "cert-mini", promoCode: "RC-TEST" }));
    return;
  }

  if (url.pathname === "/api/pro/activity/session-visit" && request.method === "POST") {
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify({ ok: true, recorded: true }));
    return;
  }

  if (url.pathname === "/api/auth/me" && request.method === "HEAD") {
    response.writeHead(204);
    response.end();
    return;
  }

  if (/^\/api\/pro\/wallet\/order-rewards\/c[a-z0-9]{20,}$/i.test(url.pathname)) {
    stubState.lastIdempotencyKey = request.headers["idempotency-key"] ?? null;
    const chunks: Buffer[] = [];
    for await (const chunk of request) chunks.push(Buffer.from(chunk));
    stubState.lastRewardBody = Buffer.concat(chunks).toString("utf8");
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify({ reward: null, permissions: null }));
    return;
  }

  if (/^\/api\/bonus\/[^/]+\/pay$/i.test(url.pathname) && request.method === "POST") {
    stubState.lastIdempotencyKey = request.headers["idempotency-key"] ?? null;
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify({ bonus: { id: "bonus-stub", status: "PAID" } }));
    return;
  }

  if (/^\/api\/bonus\/[^/]+\/payout-actions$/i.test(url.pathname) && request.method === "GET") {
    stubState.lastIdempotencyKey = request.headers["idempotency-key"] ?? null;
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify({ canRecordCash: true, canRecordTransfer: false }));
    return;
  }

  if (
    (url.pathname === "/api/store/order" || url.pathname === "/api/pro/mini-app/store/order") &&
    request.method === "POST"
  ) {
    stubState.lastIdempotencyKey = request.headers["idempotency-key"] ?? null;
    response.writeHead(201, {
      "content-type": "application/json",
      ...(stubState.lastIdempotencyKey === "replay-key"
        ? { "Idempotent-Replayed": "true" }
        : {}),
    });
    response.end(
      JSON.stringify({
        order: { id: "ord-stub-1" },
        summary: {
          totalAmount: 1000,
          discountAmount: 100,
          isSelfScan: false,
          proBonusAmount: 100,
        },
      }),
    );
    return;
  }

  if (url.pathname === "/api/pro/mini-app/store/order/preview" && request.method === "POST") {
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify({ allowed: true, certificate: null, partner: null, availableCategories: [] }));
    return;
  }

  if (
    url.pathname === "/api/pro/repair-projects/reference/calculator" &&
    request.method === "GET"
  ) {
    response.writeHead(200, { "content-type": "application/json" });
    response.end(
      JSON.stringify({
        cities: [],
        objectTypes: [],
        objectStages: [],
        segments: [],
        styles: [],
        options: [],
        furnitureLevels: [],
        applianceLevels: [],
        rooms: [],
        kinds: {},
        limits: { areaMin: 10, areaMax: 500, roomsMin: 1, roomsMax: 20 },
        locality: { otherCityId: "other", nameMax: 100, regionMax: 100, pricingCity: "krasnodar", caveat: "" },
      }),
    );
    return;
  }

  if (
    url.pathname === "/api/pro/repair-projects/reference/navigator" &&
    request.method === "GET"
  ) {
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify({ objectType: "apartment-new", roomType: null, rtStages: [] }));
    return;
  }

  if (url.pathname === "/api/pro/repair-projects/estimate" && request.method === "POST") {
    response.writeHead(200, { "content-type": "application/json" });
    response.end(
      JSON.stringify({
        estimate: {
          total: 0,
          min: 0,
          max: 0,
          works: 0,
          materials: 0,
          options: 0,
          extra: 0,
          perM2: 0,
          furniture: 0,
          appliance: 0,
          turnkey: 0,
          reserve: 0,
          reservePercent: 10,
          factors: [],
          exclusions: [],
          comparison: [],
          dmin: 30,
          dmax: 60,
          breakdown: [],
          segment: "",
          input: {},
        },
        plan: { own: {}, items: {}, conds: {}, condsOwn: [], exclOff: [], exclOwn: [] },
        total: 0,
        totalLabel: "",
        planDelta: 0,
        stageDelta: 0,
        condSum: 0,
        planChanged: false,
        planTouched: false,
        planBars: [],
        condRows: [],
        exclRows: [],
        summary: { reserve: 0, perM2: 0, turnkey: 0, durationLabel: "30–60 дней" },
        defaultName: "Проект",
        objectSummary: "",
        placeLabel: "Краснодар",
        engineVersion: "1",
      }),
    );
    return;
  }

  if (url.pathname === "/api/pro/repair-projects" && request.method === "GET") {
    response.writeHead(200, { "content-type": "application/json" });
    response.end(
      JSON.stringify({
        projects: [],
        counts: { all: 0, action: 0, active: 0, done: 0 },
      }),
    );
    return;
  }

  const repairProjectExport = /^\/api\/pro\/repair-projects\/([^/]+)\/export$/.exec(url.pathname);
  if (repairProjectExport && request.method === "POST") {
    const chunks: Buffer[] = [];
    for await (const chunk of request) {
      chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
    }
    let version: string = "customer";
    let format: string = "pdf";
    try {
      const payload = JSON.parse(Buffer.concat(chunks).toString("utf8")) as {
        version?: string;
        format?: string;
      };
      version = payload.version ?? version;
      format = payload.format ?? format;
    } catch {
      // keep defaults
    }
    const label = version === "full" ? "полный отчёт" : "отчёт для заказчика";
    const ext = format === "zip" ? "zip" : "pdf";
    const filename = `Проект — ${label}.${ext}`;
    const evil = url.searchParams.get("disposition") === "evil";
    const disposition = evil
      ? 'inline; filename="evil.pdf"'
      : `attachment; filename="fallback.${ext}"; filename*=UTF-8''${encodeURIComponent(filename)}`;
    response.writeHead(200, {
      "content-type": format === "zip" ? "application/zip" : "application/pdf",
      "content-disposition": disposition,
    });
    response.end(Buffer.from("%PDF-stub"));
    return;
  }

  const repairProjectDetail = /^\/api\/pro\/repair-projects\/([^/]+)$/.exec(url.pathname);
  if (repairProjectDetail && request.method === "GET") {
    const id = repairProjectDetail[1]!;
    if (id === "reference" || id === "estimate") {
      response.writeHead(404, { "content-type": "application/json" });
      response.end(JSON.stringify({ error: "not found" }));
      return;
    }
    response.writeHead(200, { "content-type": "application/json" });
    response.end(
      JSON.stringify({
        r: { id, name: "Stub project", progress: 0, stages: [] },
        viewer: { userId: "u", memberId: "m", role: "lead", isLead: true },
      }),
    );
    return;
  }

  if (url.pathname === "/api/pro/repair-projects" && request.method === "POST") {
    response.writeHead(201, { "content-type": "application/json" });
    response.end(JSON.stringify({ r: { id: "pr-stub", name: "Тестовый проект" }, viewer: {} }));
    return;
  }

  if (url.pathname === "/api/auth/me") {
    const mode = url.searchParams.get("mode");
    if (mode === "redirect-relative") {
      response.writeHead(302, { location: "/api/auth/me" });
      response.end();
      return;
    }
    if (mode === "redirect-external") {
      response.writeHead(302, { location: "https://evil.example/oauth" });
      response.end();
      return;
    }
    if (mode === "no-content") {
      response.writeHead(204);
      response.end();
      return;
    }
    if (mode === "not-modified") {
      response.writeHead(304, { etag: '"v1"' });
      response.end();
      return;
    }
    if (mode === "mixed-cookies") {
      response.writeHead(200, {
        "content-type": "application/json",
        "set-cookie": [
          "remcard-token=session; Path=/; HttpOnly",
          "unexpected_cookie=evil; Path=/; HttpOnly",
        ],
      });
      response.end(JSON.stringify({ user: null }));
      return;
    }

    response.writeHead(200, {
      "content-type": "application/json",
      "set-cookie": "remcard-token=session; Path=/; HttpOnly",
    });
    response.end(JSON.stringify({ user: null, query: url.search }));
    return;
  }

  response.writeHead(404, { "content-type": "application/json" });
  response.end(JSON.stringify({ error: "not found" }));
});

before(async () => {
  process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
  delete process.env.REMCARD_API_BASIC_USER;
  delete process.env.REMCARD_API_BASIC_PASSWORD;
  await new Promise<void>((resolve) => stubServer.listen(0, "127.0.0.1", resolve));
  const address = stubServer.address() as AddressInfo;
  stubBaseUrl = `http://127.0.0.1:${address.port}`;
  process.env.REMCARD_API_BASE_URL = stubBaseUrl;
});

after(async () => {
  await new Promise<void>((resolve, reject) => {
    stubServer.close((error) => (error ? reject(error) : resolve()));
  });
});

describe("remcard proxy transport checks", () => {
  it("requires a document ID for cabinet consents without weakening Origin", async () => {
    const input = {
      method: "POST", pathname: "/api/account/consent", search: "",
      contentType: "application/json", cookieHeader: "remcard-token=synthetic",
      origin: "http://localhost:3000",
    };
    for (const bodyText of ['{}', '{"kind":"TERMS"}', '{"legalDocumentId":null}',
      '{"legalDocumentId":""}', '{"legalDocumentId":123}', 'broken-json']) {
      const res = await proxyRemcardRequest({ ...input, bodyText });
      assert.equal(res.status, 400);
      assert.equal(res.ok, false);
    }
    const foreign = await proxyRemcardRequest({
      ...input, origin: "https://foreign.example",
      bodyText: JSON.stringify({ kind: "TERMS", legalDocumentId: "new-doc" }),
    });
    assert.equal(foreign.status, 403);
  });

  it("preserves document binding and forwards a version mismatch without retry", async () => {
    const input = {
      method: "POST", pathname: "/api/account/consent", search: "",
      contentType: "application/json", cookieHeader: "remcard-token=synthetic",
      origin: "http://localhost:3000",
    };
    for (const [legalDocumentId, expectedStatus] of [["new-doc", 200], ["old-doc", 409]] as const) {
      const res = await proxyRemcardRequest({
        ...input, bodyText: JSON.stringify({ kind: "TERMS", legalDocumentId }),
      });
      assert.equal(res.status, expectedStatus);
      const body = await buildProxyNextResponse(res).json();
      if (expectedStatus === 200) assert.equal(body.legalDocumentId, legalDocumentId);
      else assert.equal(body.error, "DOCUMENT_VERSION_MISMATCH");
    }
  });

  it("normalizes paths and rejects traversal", () => {
    assert.equal(normalizeProxyPath(["api", "auth", "me"]), "/api/auth/me");
    assert.equal(normalizeProxyPath(["api", "..", "auth", "me"]), null);
    assert.equal(normalizeProxyPath(["api", "auth", "me%2Fevil"]), null);
  });

  it("allows only verified route/method pairs", () => {
    assert.equal(isAllowedProxyRoute("GET", "/api/auth/me"), true);
    assert.equal(isAllowedProxyRoute("PATCH", "/api/auth/me"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/auth/verify-code"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/account/consent"), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/account/cabinet-readiness"), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/portfolio"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/pro/portfolio"), true);
    assert.equal(isAllowedProxyRoute("PATCH", "/api/pro/portfolio/item-1"), true);
    assert.equal(isAllowedProxyRoute("DELETE", "/api/pro/portfolio/item-1"), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/repair-projects"), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/repair-projects/staff"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/pro/repair-projects"), true);
    assert.equal(
      isAllowedProxyRoute("GET", "/api/pro/repair-projects/reference/calculator"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("GET", "/api/pro/repair-projects/reference/navigator"),
      true,
    );
    assert.equal(isAllowedProxyRoute("POST", "/api/pro/repair-projects/estimate"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/pro/repair-projects/wizard/offer"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/pro/repair-projects/wizard/worker-link"), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/repair-projects/drafts/dr-abc123"), true);
    assert.equal(isAllowedProxyRoute("PUT", "/api/pro/repair-projects/drafts/dr-abc123"), true);
    assert.equal(isAllowedProxyRoute("DELETE", "/api/pro/repair-projects/drafts/dr-abc123"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/pro/repair-projects/wizard/complete"), false);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/repair-projects/pr-abc123/wizard"), false);
    assert.equal(
      isAllowedProxyRoute("DELETE", "/api/pro/repair-projects/pr-abc123/wizard-draft"),
      false,
    );
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/repair-projects/pr-abc123"), true);
    assert.equal(isAllowedProxyRoute("PATCH", "/api/pro/repair-projects/pr-abc123"), true);
    assert.equal(isAllowedProxyRoute("DELETE", "/api/pro/repair-projects/pr-abc123"), false);
    const rpStage = "/api/pro/repair-projects/pr-abc123/stages/stg-1";
    assert.equal(isAllowedProxyRoute("PATCH", rpStage), true);
    assert.equal(isAllowedProxyRoute("POST", `${rpStage}/subs`), true);
    assert.equal(isAllowedProxyRoute("PATCH", `${rpStage}/subs/sub-1`), true);
    assert.equal(isAllowedProxyRoute("DELETE", `${rpStage}/subs/sub-1`), true);
    assert.equal(isAllowedProxyRoute("POST", `${rpStage}/photos`), true);
    assert.equal(isAllowedProxyRoute("PATCH", `${rpStage}/photos/ph-1`), true);
    assert.equal(isAllowedProxyRoute("DELETE", `${rpStage}/photos/ph-1`), true);
    assert.equal(isAllowedProxyRoute("POST", `${rpStage}/expenses`), true);
    assert.equal(isAllowedProxyRoute("PATCH", `${rpStage}/expenses/ex-1`), true);
    assert.equal(isAllowedProxyRoute("DELETE", `${rpStage}/expenses/ex-1`), true);
    assert.equal(isAllowedProxyRoute("POST", `${rpStage}/timers/tm-1/start`), true);
    assert.equal(isAllowedProxyRoute("POST", `${rpStage}/timers/tm-1/stop`), true);
    const rpTasks = "/api/pro/repair-projects/pr-abc123/tasks";
    assert.equal(isAllowedProxyRoute("POST", rpTasks), true);
    assert.equal(isAllowedProxyRoute("PATCH", `${rpTasks}/t-1`), true);
    assert.equal(isAllowedProxyRoute("DELETE", `${rpTasks}/t-1`), true);
    assert.equal(isAllowedProxyRoute("POST", `${rpTasks}/bulk`), true);
    const rpCalcs = "/api/pro/repair-projects/pr-abc123/calcs";
    assert.equal(isAllowedProxyRoute("GET", rpCalcs), true);
    assert.equal(isAllowedProxyRoute("POST", rpCalcs), true);
    assert.equal(isAllowedProxyRoute("GET", `${rpCalcs}/reference`), true);
    assert.equal(isAllowedProxyRoute("GET", `${rpCalcs}/calc-1`), true);
    assert.equal(isAllowedProxyRoute("PATCH", `${rpCalcs}/calc-1`), true);
    assert.equal(isAllowedProxyRoute("DELETE", `${rpCalcs}/calc-1`), true);
    assert.equal(isAllowedProxyRoute("POST", `${rpCalcs}/calc-1/versions`), true);
    assert.equal(isAllowedProxyRoute("POST", `${rpCalcs}/calc-1/send`), true);
    assert.equal(isAllowedProxyRoute("POST", `${rpCalcs}/calc-1/apply-rates`), true);
    const rpRates = "/api/pro/repair-projects/rates";
    assert.equal(isAllowedProxyRoute("GET", rpRates), true);
    assert.equal(isAllowedProxyRoute("POST", rpRates), true);
    assert.equal(isAllowedProxyRoute("PATCH", `${rpRates}/rate-1`), true);
    assert.equal(isAllowedProxyRoute("DELETE", `${rpRates}/rate-1`), true);
    assert.equal(isAllowedProxyRoute("POST", `${rpRates}/import`), true);
    assert.equal(isAllowedProxyRoute("GET", `${rpRates}/export`), true);
    assert.equal(isAllowedProxyRoute("GET", `${rpRates}/template`), true);
    assert.equal(isAllowedProxyRoute("POST", `${rpRates}/integration-request`), true);
    assert.equal(isAllowedProxyRoute("DELETE", `${rpRates}/integration-request`), true);
    assert.equal(
      isAllowedProxyRoute("POST", "/api/pro/repair-projects/pr-abc123/send-estimate"),
      true,
    );
    const rpOffer = "/api/pro/repair-projects/pr-abc123/offer";
    assert.equal(isAllowedProxyRoute("GET", rpOffer), true);
    assert.equal(isAllowedProxyRoute("PATCH", rpOffer), true);
    assert.equal(isAllowedProxyRoute("POST", `${rpOffer}/send`), true);
    assert.equal(isAllowedProxyRoute("POST", `${rpOffer}/revoke`), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/repair-projects/profile/offer"), true);
    assert.equal(isAllowedProxyRoute("PATCH", "/api/pro/repair-projects/profile/offer"), true);
    assert.equal(
      isAllowedProxyRoute("POST", "/api/pro/repair-projects/profile/offer/contacts"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("DELETE", "/api/pro/repair-projects/profile/offer/contacts"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("POST", "/api/pro/repair-projects/profile/offer/logo"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("DELETE", "/api/pro/repair-projects/profile/offer/logo"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("POST", "/api/pro/repair-projects/profile/offer/staff"),
      true,
    );
    const rpPurchases = "/api/pro/repair-projects/pr-abc123/stages/st-1/purchases";
    assert.equal(isAllowedProxyRoute("GET", rpPurchases), true);
    assert.equal(isAllowedProxyRoute("POST", rpPurchases), true);
    assert.equal(isAllowedProxyRoute("POST", `${rpPurchases}/bought`), true);
    assert.equal(isAllowedProxyRoute("PATCH", `${rpPurchases}/pur-1`), true);
    assert.equal(isAllowedProxyRoute("DELETE", `${rpPurchases}/pur-1`), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/repair-projects/purchases"), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/repair-projects/pr-abc123/purchases"), true);
    assert.equal(
      isAllowedProxyRoute("GET", "/api/pro/repair-projects/pr-abc123/material-request/sellers"),
      true,
    );
    const rpMr = "/api/pro/repair-projects/pr-abc123/stages/st-1/material-request";
    assert.equal(isAllowedProxyRoute("GET", rpMr), true);
    assert.equal(isAllowedProxyRoute("PATCH", rpMr), true);
    assert.equal(isAllowedProxyRoute("POST", `${rpMr}/send`), true);
    assert.equal(isAllowedProxyRoute("POST", `${rpMr}/revoke`), true);
    assert.equal(isAllowedProxyRoute("GET", `${rpMr}/pdf`), true);
    assert.equal(isAllowedProxyRoute("POST", `${rpMr}/choose`), true);
    assert.equal(isAllowedProxyRoute("POST", `${rpMr}/bought`), true);
    assert.equal(
      isAllowedProxyRoute("GET", "/api/public/repair-material-requests/tok-material-abc"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("POST", "/api/public/repair-material-requests/tok-material-abc/reply"),
      true,
    );
    assert.equal(isAllowedProxyRoute("GET", "/api/public/door-purchases/tok-door-abc"), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/public/door-offers/tok-offer-abc"), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/public/door-colleague/tok-colleague-abc"), true);
    assert.equal(
      isAllowedProxyRoute("POST", "/api/public/door-purchases/tok-door-abc/answer"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("POST", "/api/public/door-purchases/tok-door-abc/shipped"),
      true,
    );
    assert.equal(isAllowedProxyRoute("GET", "/api/public/calc-crew-tasks/tok-crew-abc"), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/repair-projects/tasks"), true);
    assert.equal(
      isAllowedProxyRoute("POST", "/api/pro/repair-projects/pr-abc123/assign"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("POST", "/api/pro/repair-projects/pr-abc123/members"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("POST", "/api/pro/repair-projects/pr-abc123/members/accept"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("PATCH", "/api/pro/repair-projects/pr-abc123/members/mem-1"),
      true,
    );
    assert.equal(isAllowedProxyRoute("POST", `${rpStage}/submit`), true);
    assert.equal(isAllowedProxyRoute("POST", `${rpStage}/recall`), true);
    assert.equal(isAllowedProxyRoute("POST", `${rpStage}/extras`), true);
    assert.equal(isAllowedProxyRoute("PATCH", `${rpStage}/extras/ex-1`), true);
    assert.equal(isAllowedProxyRoute("DELETE", `${rpStage}/extras/ex-1`), true);
    assert.equal(
      isAllowedProxyRoute("POST", "/api/pro/repair-projects/pr-abc123/progress-link/send"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("POST", "/api/pro/repair-projects/pr-abc123/progress-link/revoke"),
      true,
    );
    assert.equal(isAllowedProxyRoute("POST", "/api/pro/repair-projects/import"), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/repair-projects/import"), false);
    assert.equal(
      isAllowedProxyRoute("POST", "/api/pro/repair-projects/pr-abc123/copy"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("POST", "/api/pro/repair-projects/pr-abc123/transfer"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("DELETE", "/api/pro/repair-projects/pr-abc123/transfer"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("GET", "/api/pro/repair-projects/transfers/incoming"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("POST", "/api/pro/repair-projects/transfers/xfer-1/accept"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("POST", "/api/pro/repair-projects/transfers/xfer-1/decline"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("GET", "/api/pro/repair-projects/transfers/link/tok-abc"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("POST", "/api/pro/repair-projects/transfers/link/tok-abc/accept"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("POST", "/api/pro/repair-projects/transfers/link/tok-abc/decline"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("POST", "/api/pro/repair-projects/transfers/link/tok-abc/extra"),
      false,
    );
    assert.equal(isAllowedProxyRoute("POST", "/api/pro/repair-projects/import/copy"), false);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/repair-projects/transfers/incoming/x"), false);
    assert.equal(isAllowedProxyRoute("POST", "/api/pro/repair-projects/import/accept"), false);
    assert.equal(
      upstreamTimeoutMsForPath("POST", "/api/pro/repair-projects/import"),
      REPAIR_PROJECT_IMPORT_UPSTREAM_TIMEOUT_MS,
    );
    assert.equal(
      upstreamTimeoutMsForPath("GET", "/api/pro/repair-projects/transfers/incoming"),
      UPSTREAM_TIMEOUT_MS,
    );
    assert.equal(
      isAllowedProxyRoute("GET", "/api/files/repair-offer-logos/logo-uuid-1"),
      true,
    );
    assert.equal(isAllowedProxyRoute("GET", "/api/public/repair-offers/kp-tok-abc"), true);
    assert.equal(
      isAllowedProxyRoute("POST", "/api/public/repair-offers/kp-tok-abc/answer"),
      true,
    );
    assert.equal(isAllowedProxyRoute("GET", "/api/public/repair-projects/tok-abc"), true);
    assert.equal(
      isAllowedProxyRoute("POST", "/api/public/repair-projects/tok-abc/stages/st-1/accept"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("POST", "/api/public/repair-projects/tok-abc/stages/st-1/return"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("POST", "/api/public/repair-projects/tok-abc/extras/ex-1/answer"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("GET", "/api/public/repair-projects/worker/wk-tok"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("PATCH", "/api/public/repair-projects/worker/wk-tok/tasks/t-1"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("POST", "/api/public/repair-projects/worker/wk-tok/photos"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("POST", "/api/public/repair-projects/worker/wk-tok/comment"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("POST", "/api/public/repair-projects/worker/wk-tok/ready"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("POST", "/api/pro/repair-projects/worker-link/claim"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("POST", "/api/pro/repair-projects/pr-abc123/team/mem-1/worker-link"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute(
        "POST",
        "/api/pro/repair-projects/pr-abc123/team/mem-1/worker-link/revoke",
      ),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("POST", "/api/pro/repair-projects/pr-abc123/team/mem-1/remind"),
      true,
    );
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/repair-projects/pr-abc123/money"), true);
    assert.equal(
      isAllowedProxyRoute("POST", "/api/pro/repair-projects/pr-abc123/customer-payments"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("PATCH", "/api/pro/repair-projects/pr-abc123/customer-payments/pay-1"),
      true,
    );
    assert.equal(isAllowedProxyRoute("POST", "/api/pro/repair-projects/pr-abc123/fund"), true);
    assert.equal(
      isAllowedProxyRoute("PATCH", "/api/pro/repair-projects/pr-abc123/fund/f-1"),
      true,
    );
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/repair-projects/pr-abc123/files"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/pro/repair-projects/pr-abc123/files"), true);
    assert.equal(
      isAllowedProxyRoute("PATCH", "/api/pro/repair-projects/pr-abc123/files/doc-1"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("DELETE", "/api/pro/repair-projects/pr-abc123/files/doc-1"),
      true,
    );
    assert.equal(isAllowedProxyRoute("GET", rpTasks), false);
    assert.equal(isAllowedProxyRoute("POST", `${rpStage}/tasks`), false);
    assert.equal(isAllowedProxyRoute("PATCH", `${rpStage}/tasks/t-1`), false);
    assert.equal(isAllowedProxyRoute("DELETE", `${rpStage}/tasks/t-1`), false);
    assert.equal(isAllowedProxyRoute("POST", `${rpStage}/tasks/bulk`), false);
    assert.equal(isAllowedProxyRoute("PATCH", "/api/pro/repair-projects/pr-abc123/stages"), false);
    assert.equal(
      isAllowedProxyRoute("GET", "/api/pro/repair-projects/pr-abc123/stages"),
      false,
    );
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/repair-projects/reference"), false);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/repair-projects/estimate"), false);
    assert.equal(
      isAllowedProxyRoute("PATCH", "/api/pro/repair-projects/pr-abc123/estimate"),
      true,
    );
    assert.equal(isAllowedProxyRoute("DELETE", "/api/pro/repair-projects"), false);
    assert.equal(isAllowedProxyRoute("GET", "/api/leads"), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/leads/lead-abc123"), true);
    assert.equal(isAllowedProxyRoute("PATCH", "/api/leads/lead-abc123/status"), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/leads/lead-abc123/replies"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/leads/lead-abc123/replies"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/leads"), false);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/organization/material-requests"), true);
    assert.equal(
      isAllowedProxyRoute("GET", "/api/pro/organization/material-requests/new-count"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("GET", "/api/pro/organization/material-requests/mr-abc123"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute(
        "POST",
        "/api/pro/organization/material-requests/mr-abc123/reply",
      ),
      true,
    );
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/organization/door-calc/summary"), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/organization/door-quotes"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/pro/organization/door-quotes"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/pro/organization/door-quotes/bulk"), true);
    assert.equal(
      isAllowedProxyRoute("GET", "/api/pro/organization/door-quotes/responsible-options"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("POST", "/api/pro/organization/door-quotes/responsible"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("POST", "/api/pro/organization/door-quotes/orders"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("GET", "/api/pro/organization/door-quotes/dq-abc123"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("PATCH", "/api/pro/organization/door-quotes/dq-abc123"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("POST", "/api/pro/organization/door-quotes/dq-abc123/status"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("POST", "/api/pro/organization/door-quotes/dq-abc123/offer-link"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("POST", "/api/pro/organization/door-quotes/colleague-link"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("POST", "/api/pro/organization/door-quotes/colleague-accept"),
      true,
    );
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/organization/door-purchases"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/pro/organization/door-purchases"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/pro/organization/door-purchases/bulk"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/pro/organization/door-purchases/merge"), true);
    assert.equal(
      isAllowedProxyRoute("GET", "/api/pro/organization/door-purchases/responsible-options"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("POST", "/api/pro/organization/door-purchases/responsible"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("POST", "/api/pro/organization/door-purchases/dp-abc123/responsible"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("POST", "/api/pro/organization/door-purchases/dp-abc123/status"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("POST", "/api/pro/organization/door-purchases/from-quotes"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("POST", "/api/pro/organization/door-purchases/from-quotes/plan"),
      true,
    );
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/organization/calc-crew-tasks"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/pro/organization/calc-crew-tasks"), true);
    assert.equal(
      isAllowedProxyRoute("GET", "/api/pro/organization/calc-crew-tasks/responsible-options"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("POST", "/api/pro/organization/calc-crew-tasks/responsible"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("POST", "/api/pro/organization/calc-crew-tasks/ct-abc123/responsible"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("POST", "/api/pro/organization/calc-crew-tasks/ct-abc123/status"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("GET", "/api/pro/organization/partner-products/access"),
      true,
    );
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/organization/partner-products"), true);
    assert.equal(
      isAllowedProxyRoute("GET", "/api/pro/organization/partner-products/door-models"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("GET", "/api/pro/organization/partner-products/door-accessories"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("GET", "/api/pro/organization/partner-products/trim-kits"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute(
        "PUT",
        "/api/pro/organization/partner-products/trim-kits/kit-1",
      ),
      true,
    );
    assert.equal(
      isAllowedProxyRoute(
        "POST",
        "/api/pro/organization/partner-products/upload-1c",
      ),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("POST", "/api/pro/organization/partner-products/own-catalog"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute(
        "GET",
        "/api/pro/organization/partner-products/own-catalog/template",
      ),
      true,
    );
    assert.equal(
      isAllowedProxyRoute(
        "POST",
        "/api/pro/organization/partner-products/own-catalog/upload",
      ),
      true,
    );
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/organization/door-rates"), true);
    assert.equal(isAllowedProxyRoute("PUT", "/api/pro/organization/door-rates"), true);
    assert.equal(
      isAllowedProxyRoute(
        "GET",
        "/api/pro/organization/partner-products/models/p004",
      ),
      true,
    );
    assert.equal(
      isAllowedProxyRoute(
        "PATCH",
        "/api/pro/organization/partner-products/show-without-photo",
      ),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("GET", "/api/pro/organization/partner-products/suppliers"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute(
        "GET",
        "/api/pro/organization/partner-products/suppliers/tandoor/catalog",
      ),
      true,
    );
    assert.equal(
      isAllowedProxyRoute(
        "GET",
        "/api/pro/organization/partner-products/suppliers/tandoor/catalog/p010",
      ),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("POST", "/api/pro/organization/partner-products/supplier-listings"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute(
        "POST",
        "/api/pro/organization/partner-products/supplier-listings/batch",
      ),
      true,
    );
    assert.equal(
      isAllowedProxyRoute(
        "POST",
        "/api/pro/organization/partner-products/supplier-listings/by-category",
      ),
      true,
    );
    assert.equal(
      isAllowedProxyRoute(
        "DELETE",
        "/api/pro/organization/partner-products/supplier-listings/sl-1001",
      ),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("GET", "/api/pro/organization/partner-products/supplier/status"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("POST", "/api/pro/organization/partner-products/supplier/application"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("PATCH", "/api/pro/organization/partner-products/supplier/application"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("PATCH", "/api/pro/organization/partner-products/supplier/card"),
      true,
    );
    assert.equal(isAllowedProxyRoute("GET", "/api/admin/suppliers"), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/admin/suppliers/sup-app-1"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/admin/suppliers/sup-app-1/approve"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/admin/suppliers/sup-app-1/revise"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/admin/suppliers/sup-app-1/reject"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/admin/suppliers/sup-app-1/revoke"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/admin/suppliers/sup-app-1/restore"), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/admin/taxonomy-proposals"), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/admin/taxonomy-proposals/TX-001"), true);
    assert.equal(
      isAllowedProxyRoute("POST", "/api/pro/admin/taxonomy-proposals/TX-001/decision"),
      true,
    );
    assert.equal(isAllowedProxyRoute("POST", "/api/pro/admin/taxonomy-proposals/TX-001/extra"), false);
    assert.equal(isAllowedProxyRoute("GET", "/api/account/consent"), false);
    assert.equal(isAllowedProxyRoute("GET", "/api/auth/verify-code"), false);
    assert.equal(isAllowedProxyRoute("GET", "/api/auth/logout"), false);
    assert.equal(isAllowedProxyRoute("POST", "/api/auth/logout"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/auth/logout-all-sessions"), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/auth/logout-all-sessions"), false);
    assert.equal(isAllowedProxyRoute("GET", "/api/store/certificate/issue"), false);
    assert.equal(isAllowedProxyRoute("GET", "/api/store/certificate/available-partners"), true);
    assert.equal(
      isAllowedProxyRoute("GET", "/api/store/certificate/clxyz1234567890123456789"),
      true,
    );
    assert.equal(isAllowedProxyRoute("POST", "/api/store/certificate"), true);
    assert.equal(isAllowedProxyRoute("DELETE", "/api/auth/me"), false);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/admin/partners/partner-1/partnerships"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/pro/admin/partners/partner-1/partnerships"), false);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/admin/partners/partner-1/partnerships/extra"), false);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/admin/access/users"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/pro/admin/access/users"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/pro/admin/access/users/admin-2/revoke"), true);
    assert.equal(isAllowedProxyRoute("DELETE", "/api/pro/admin/access/users/admin-2/revoke"), false);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/admin/access/users/admin-2/revoke"), false);
    // A17a: exact GET /api/admin/team only — no wildcard, search, or writes.
    assert.equal(isAllowedProxyRoute("GET", "/api/admin/team"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/admin/team"), false);
    assert.equal(isAllowedProxyRoute("PATCH", "/api/admin/team"), false);
    assert.equal(isAllowedProxyRoute("DELETE", "/api/admin/team"), false);
    assert.equal(isAllowedProxyRoute("GET", "/api/admin/team/search"), false);
    assert.equal(isAllowedProxyRoute("POST", "/api/admin/team/search"), false);
    assert.equal(isAllowedProxyRoute("GET", "/api/admin/team/extra"), false);
    // A21a: exact GET /api/admin/users allowed; writes and /users/:id stay denied.
    assert.equal(isAllowedProxyRoute("GET", "/api/admin/users"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/admin/users"), false);
    assert.equal(isAllowedProxyRoute("PATCH", "/api/admin/users/u1"), false);
    assert.equal(isAllowedProxyRoute("GET", "/api/admin/users/u1"), false);
    assert.equal(isAllowedProxyRoute("GET", "/api/admin"), false);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/admin/access/audit"), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/admin/access/audit/extra"), false);
    assert.equal(isAllowedProxyRoute("POST", "/api/pro/admin/access/audit"), false);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/admin/notification-settings"), true);
    assert.equal(isAllowedProxyRoute("PATCH", "/api/pro/admin/notification-settings"), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/admin/notification-bind/status"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/pro/admin/notification-bind/start"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/pro/notification-bind/start"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/pro/admin/notification-bind/start/extra"), false);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/admin/notifications/unread-count"), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/admin/notifications"), true);
    assert.equal(isAllowedProxyRoute("PATCH", "/api/pro/admin/notifications/n1/read"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/pro/admin/notifications/mark-all-read"), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/admin/notifications/extra"), false);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/partner-taxonomy"), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/partner-orders"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/pro/partner-orders"), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/partner-orders/extra"), false);
    assert.equal(isAllowedProxyRoute("PATCH", "/api/pro/partner-orders/order-1"), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/partner-orders/order-1"), false);
    assert.equal(isAllowedProxyRoute("GET", "/api/public/partner-taxonomy"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/public/partner-taxonomy"), false);
    assert.equal(isAllowedProxyRoute("GET", "/api/public/partner-taxonomy/extra"), false);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/partner-type/switch"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/pro/partner-type/switch"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/pro/geocode/resolve"), false);
    assert.equal(
      isAllowedProxyRoute("GET", "/api/partnership/search/partner-abc/profile"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("GET", "/api/partnership/search/partner-abc/profile/extra"),
      false,
    );
    assert.equal(isAllowedProxyRoute("GET", "/api/partnership/incoming-count"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/partnership/remind"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/partnership/part-123/remind"), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/partnership/part-123/remind"), false);
    assert.equal(isAllowedProxyRoute("PATCH", "/api/partnership/part-123"), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/limits/org"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/pro/limits/org"), true);
    assert.equal(isAllowedProxyRoute("DELETE", "/api/pro/limits/org"), true);
    assert.equal(
      isAllowedProxyRoute("GET", "/api/partner/user-abc/certificate-program-summary"),
      true,
    );
    assert.equal(isAllowedProxyRoute("GET", "/api/partnerships/part-123/term-change"), true);
    assert.equal(
      isAllowedProxyRoute("POST", "/api/partnerships/part-123/term-change/req-1/respond"),
      true,
    );
    assert.equal(isAllowedProxyRoute("PATCH", "/api/partnerships/part-123"), false);
    assert.equal(isAllowedProxyRoute("POST", "/api/pro/mini-app/session"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/pro/mini-app/auth/send-code"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/pro/mini-app/auth/verify-code"), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/mini-app/bootstrap"), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/mini-app/wallet/settlements"), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/mini-app/scan"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/pro/mini-app/certificate"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/pro/mini-app/store/order/preview"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/pro/mini-app/store/order"), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/mini-app/partnership/invite-context"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/pro/mini-app/partnership/link-invite"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/pro/mini-app/partnership/discussion-invite"), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/mini-app/store/order/preview"), false);
    assert.equal(isAllowedProxyRoute("POST", "/api/pro/mini-app/store/order/extra"), false);
    assert.equal(isAllowedProxyRoute("GET", "/api/store/scan"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/store/order/preview"), true);
    assert.equal(isAllowedProxyRoute("POST", "/api/store/order"), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/store/order"), false);
    assert.equal(isAllowedProxyRoute("GET", "/api/store/bonus-list"), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/store/orders"), true);
    assert.equal(
      isAllowedProxyRoute("GET", "/api/store/orders/cabcdefghijklmnopqrst"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute(
        "PATCH",
        "/api/store/orders/cabcdefghijklmnopqrst/receiving-client",
      ),
      true,
    );
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/orders"), true);
    assert.equal(
      isAllowedProxyRoute("GET", "/api/pro/orders/cabcdefghijklmnopqrst"),
      true,
    );
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/wallet/balance"), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/wallet/transactions"), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/wallet/settlements"), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/wallet/settlements/period"), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/wallet/settlements/act"), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/wallet/settlements/act/export"), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/r05/status"), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/wallet/agent-receivables/overview"), true);
    assert.equal(
      isAllowedProxyRoute("GET", "/api/pro/wallet/agent-receivables/partners"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("GET", "/api/pro/wallet/agent-receivables/orders/cabcdefghijklmnopqrst"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("POST", "/api/pro/wallet/agent-receivables/export"),
      true,
    );
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/cabinet-ui-preferences"), true);
    assert.equal(isAllowedProxyRoute("PATCH", "/api/pro/cabinet-ui-preferences"), true);
    assert.equal(
      isAllowedProxyRoute("GET", "/api/pro/organization/permission-templates"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("POST", "/api/pro/organization/permission-templates"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("POST", "/api/bonus/clxyz123456789012345678/pay"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("GET", "/api/bonus/clxyz123456789012345678/payout-actions"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("PATCH", "/api/pro/organization/branches/br_krd_partizan"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("GET", "/api/pro/organization/branches/cabcdefghijklmnopqrst"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("POST", "/api/pro/organization/branches/br_krd/submit-for-moderation"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("GET", "/api/pro/employees"),
      isAllowedProxyRoute("PATCH", "/api/pro/organization/branches/br_krd/employees/emp_1"),
      true,
    );
    assert.equal(isAllowedProxyRoute("GET", "/api/pro/organization/branches/../auth/me"), false);
    assert.equal(isAllowedProxyRoute("POST", "/api/partnership/discussion-invite"), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/partnership/discussion-invite"), true);
    assert.equal(
      isAllowedProxyRoute("GET", "/api/partnership/discussion-invite/disc-invite-1"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("DELETE", "/api/partnership/discussion-invite/disc-invite-1"),
      true,
    );
    assert.equal(
      isAllowedProxyRoute("GET", "/api/partnership/discussion-invite/public/tok-abc"),
      true,
    );
    assert.equal(isAllowedProxyRoute("POST", "/api/partnership/discussion-invite/join"), true);
    assert.equal(isAllowedProxyRoute("GET", "/api/partnership/discussion-invite/join"), false);
    assert.equal(normalizeProxyPath(["api", "pro", "organization", "branches", "..", "auth"]), null);
  });

  it("allows mini-app wallet settlements on session cookie path", () => {
    const allow = extraAllowedCookieNamesForProxyRequest("/api/pro/mini-app/wallet/settlements");
    assert.ok(allow?.has("remcard-mini-app-session"));
  });

  it("scopes mini-app session cookie to mini upstream routes only", () => {
    const allow = extraAllowedCookieNamesForProxyRequest("/api/pro/mini-app/bootstrap");
    assert.ok(allow?.has(MINI_APP_SESSION_COOKIE));
    assert.equal(
      filterAllowedCookies(
        `remcard-token=t; ${MINI_APP_SESSION_COOKIE}=x; evil=1`,
        extraAllowedCookieNamesForProxyRequest("/api/pro/mini-app/bootstrap"),
      ),
      `remcard-token=t; ${MINI_APP_SESSION_COOKIE}=x`,
    );
    assert.equal(
      filterAllowedCookies(`${MINI_APP_SESSION_COOKIE}=x`, extraAllowedCookieNamesForProxyRequest("/api/auth/me")),
      null,
    );
    const kept = filterAllowedSetCookiesForProxyPath("/api/pro/mini-app/session", [
      `${MINI_APP_SESSION_COOKIE}=v; Path=/; HttpOnly`,
      "unexpected_cookie=evil; Path=/",
    ]);
    assert.equal(kept.length, 1);
    assert.ok(kept[0]?.startsWith(`${MINI_APP_SESSION_COOKIE}=v`));
  });

  it("link-invite BFF uses prof session cookie only (no mini cookie upstream)", async () => {
    assert.equal(extraAllowedCookieNamesForProxyRequest("/api/partnership/link-invite"), undefined);
    const clientJar = `remcard-token=prof-from-mini-exchange; ${MINI_APP_SESSION_COOKIE}=mini-pilot`;
    const invite = await proxyRemcardRequest({
      method: "GET",
      pathname: "/api/partnership/link-invite",
      search: "?listVersion=2",
      contentType: null,
      cookieHeader: clientJar,
      origin: null,
    });
    assert.equal(invite.ok, true);
    assert.match(stubState.lastCookie ?? "", /remcard-token=prof-from-mini-exchange/);
    assert.doesNotMatch(stubState.lastCookie ?? "", new RegExp(`${MINI_APP_SESSION_COOKIE}=`));
  });

  it("mini-app BFF session cookie round-trip via proxy path", async () => {
    const session = await proxyRemcardRequest({
      method: "POST",
      pathname: "/api/pro/mini-app/session",
      search: "",
      contentType: "application/json",
      cookieHeader: null,
      origin: "http://localhost:3000",
      bodyText: JSON.stringify({ platform: "telegram", initData: "stub" }),
    });
    assert.equal(session.ok, true);
    if (!session.ok) return;

    const sessionResponse = buildProxyNextResponse(session, "/api/pro/mini-app/session");
    const clientCookies =
      typeof sessionResponse.headers.getSetCookie === "function"
        ? sessionResponse.headers.getSetCookie()
        : [];
    assert.ok(clientCookies.some((c) => c.startsWith(`${MINI_APP_SESSION_COOKIE}=mini-pilot`)));
    assert.ok(!clientCookies.some((c) => c.startsWith("unexpected_cookie=")));

    const clientJar = "remcard-token=prof-tok; remcard-mini-app-session=mini-pilot";
    const bootstrap = await proxyRemcardRequest({
      method: "GET",
      pathname: "/api/pro/mini-app/bootstrap",
      search: "?host=telegram",
      contentType: null,
      cookieHeader: clientJar,
      origin: null,
      miniAppPlatformHeader: "telegram",
    });
    assert.equal(bootstrap.ok, true);
    assert.match(stubState.lastCookie ?? "", /remcard-mini-app-session=mini-pilot/);
    assert.match(stubState.lastCookie ?? "", /remcard-token=prof-tok/);

    const scan = await proxyRemcardRequest({
      method: "GET",
      pathname: "/api/pro/mini-app/scan",
      search: "?code=x&host=telegram",
      contentType: null,
      cookieHeader: clientJar,
      origin: null,
      miniAppPlatformHeader: "telegram",
    });
    assert.equal(scan.ok, true);

    const blocked = await proxyRemcardRequest({
      method: "GET",
      pathname: "/api/pro/mini-app/bootstrap",
      search: "?host=telegram",
      contentType: null,
      cookieHeader: "remcard-token=prof-tok",
      origin: null,
      miniAppPlatformHeader: "telegram",
    });
    assert.equal(blocked.ok, true);
    if (blocked.ok) {
      assert.equal(blocked.status, 401);
    }
  });

  it("mini-app bootstrap without cookie succeeds via x-remcard-mini-app-token", async () => {
    const bootstrap = await proxyRemcardRequest({
      method: "GET",
      pathname: "/api/pro/mini-app/bootstrap",
      search: "?host=max",
      contentType: null,
      cookieHeader: null,
      origin: null,
      miniAppPlatformHeader: "max",
      miniAppSessionTokenHeader: "mini-header-tok",
    });
    assert.equal(bootstrap.ok, true);
    if (bootstrap.ok) {
      assert.equal(bootstrap.status, 200);
    }
    assert.equal(stubState.lastMiniSessionToken, "mini-header-tok");
    assert.equal(stubState.lastCookie, null);

    const rejected = await proxyRemcardRequest({
      method: "GET",
      pathname: "/api/pro/mini-app/bootstrap",
      search: "?host=max",
      contentType: null,
      cookieHeader: null,
      origin: null,
      miniAppPlatformHeader: "max",
      miniAppSessionTokenHeader: "forged-or-expired",
    });
    assert.equal(rejected.ok, true);
    if (rejected.ok) {
      assert.equal(rejected.status, 401);
    }
    assert.equal(stubState.lastMiniSessionToken, "forged-or-expired");
  });

  it("HTTP BFF forwards x-remcard-mini-app-token from client request", async () => {
    const segments = ["api", "pro", "mini-app", "bootstrap"];
    const request = new NextRequest(
      `http://localhost:3000/api/remcard/${segments.join("/")}?host=max`,
      {
        method: "GET",
        headers: {
          "x-remcard-mini-app-platform": "max",
          [MINI_APP_SESSION_TOKEN_HEADER]: "mini-header-tok",
        },
      },
    );
    const input = await buildRemcardProxyRequestInput(request, segments);
    assert.ok(input);
    assert.equal(input.miniAppSessionTokenHeader, "mini-header-tok");
    const result = await proxyRemcardRequest(input);
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.status, 200);
    }
    assert.equal(stubState.lastMiniSessionToken, "mini-header-tok");
  });

  it("HTTP /api/remcard/* mini-app session cookie and store/certificate headers end-to-end", async () => {
    const sessionSegments = ["api", "pro", "mini-app", "session"];
    const sessionRequest = new NextRequest(
      `http://localhost:3000/api/remcard/${sessionSegments.join("/")}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost:3000",
        },
        body: JSON.stringify({ platform: "telegram", initData: "fixture" }),
      },
    );
    const sessionInput = await buildRemcardProxyRequestInput(sessionRequest, sessionSegments);
    assert.ok(sessionInput);
    assert.equal(sessionInput.pathname, "/api/pro/mini-app/session");
    const sessionResult = await proxyRemcardRequest(sessionInput);
    assert.equal(sessionResult.ok, true);
    if (!sessionResult.ok) return;

    const sessionHttp = buildProxyNextResponse(sessionResult, sessionInput.pathname);
    assert.equal(sessionHttp.status, 200);
    const setCookies =
      typeof sessionHttp.headers.getSetCookie === "function"
        ? sessionHttp.headers.getSetCookie()
        : [];
    assert.ok(
      setCookies.some((c) => c.startsWith(`${MINI_APP_SESSION_COOKIE}=mini-pilot`)),
      "client must receive mini session Set-Cookie",
    );

    const clientJar = `remcard-token=prof-tok; ${MINI_APP_SESSION_COOKIE}=mini-pilot`;
    const bootstrapSegments = ["api", "pro", "mini-app", "bootstrap"];
    const bootstrapRequest = new NextRequest(
      `http://localhost:3000/api/remcard/${bootstrapSegments.join("/")}?host=telegram`,
      {
        method: "GET",
        headers: {
          Cookie: clientJar,
          "x-remcard-mini-app-platform": "telegram",
        },
      },
    );
    const bootstrapInput = await buildRemcardProxyRequestInput(bootstrapRequest, bootstrapSegments);
    assert.ok(bootstrapInput);
    const bootstrapResult = await proxyRemcardRequest(bootstrapInput);
    assert.equal(bootstrapResult.ok, true);
    assert.match(
      stubState.lastCookie ?? "",
      new RegExp(`${MINI_APP_SESSION_COOKIE}=mini-pilot`),
      "bootstrap must forward mini cookie upstream",
    );
    assert.equal(stubState.lastMiniPlatform, "telegram");

    const certSegments = ["api", "store", "certificate"];
    const certRequest = new NextRequest(
      `http://localhost:3000/api/remcard/${certSegments.join("/")}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost:3000",
          Cookie: clientJar,
          "x-remcard-mini-app-platform": "max",
          "x-remcard-mini-app-certificate-create": "1",
          "x-idempotency-key": "bff-mini-001",
        },
        body: JSON.stringify({ partners: [] }),
      },
    );
    const certInput = await buildRemcardProxyRequestInput(certRequest, certSegments);
    assert.ok(certInput);
    assert.equal(certInput.miniAppPlatformHeader, "max");
    assert.equal(certInput.miniAppCertificateCreateHeader, "1");
    assert.equal(certInput.idempotencyKeyHeader, "bff-mini-001");
    const certResult = await proxyRemcardRequest(certInput);
    assert.equal(certResult.ok, true);
    assert.equal(stubState.lastMiniPlatform, "max");
    assert.equal(stubState.lastMiniCreate, "1");
    assert.equal(stubState.lastIdempotencyKey, "bff-mini-001");
    assert.equal(stubState.lastXIdempotency, "bff-mini-001");
  });

  it("forwards mini certificate idempotency and platform through BFF", async () => {
    const missing = await proxyRemcardRequest({
      method: "POST",
      pathname: "/api/pro/mini-app/certificate",
      search: "",
      contentType: "application/json",
      cookieHeader: `remcard-token=t; ${MINI_APP_SESSION_COOKIE}=mini-pilot`,
      origin: "http://localhost:3000",
      bodyText: "{}",
      miniAppPlatformHeader: "max",
      idempotencyKeyHeader: null,
    });
    assert.equal(missing.ok, false);

    const create = await proxyRemcardRequest({
      method: "POST",
      pathname: "/api/pro/mini-app/certificate",
      search: "",
      contentType: "application/json",
      cookieHeader: `remcard-token=t; ${MINI_APP_SESSION_COOKIE}=mini-pilot`,
      origin: "http://localhost:3000",
      bodyText: JSON.stringify({ partners: [] }),
      miniAppPlatformHeader: "max",
      idempotencyKeyHeader: "mini-key-001",
    });
    assert.equal(create.ok, true);
    assert.equal(stubState.lastIdempotencyKey, "mini-key-001");
    assert.equal(stubState.lastMiniPlatform, "max");
    assert.equal(stubState.lastXIdempotency, "mini-key-001");
  });

  it("forwards only allowlisted cookies", () => {
    assert.equal(
      filterAllowedCookies("remcard-token=abc; other=secret; remcard-token=def"),
      "remcard-token=abc; remcard-token=def",
    );
    assert.equal(filterAllowedCookies("other=secret"), null);
    assert.equal(filterAllowedCookies("oauth_vk_state=abc; remcard-token=abc"), "remcard-token=abc");
    assert.equal(
      filterAllowedCookies("remcard-token=abc; remcard-pro-branch=br_1; evil=1"),
      "remcard-token=abc; remcard-pro-branch=br_1",
    );
    const consent = encodeURIComponent(JSON.stringify({ analytics: true }));
    assert.equal(
      filterAllowedCookies(
        `remcard-token=abc; cookie-consent=${consent}; unrelated-private-cookie=must-not-leak`,
        new Set(["cookie-consent"]),
      ),
      `remcard-token=abc; cookie-consent=${consent}`,
    );
  });

  it("rejects missing or foreign origins for mutating requests", () => {
    const prev = process.env.REMCARD_PROXY_TRUST_LOOPBACK_ORIGIN;
    delete process.env.REMCARD_PROXY_TRUST_LOOPBACK_ORIGIN;
    assert.equal(isAllowedMutatingOrigin(null), false);
    assert.equal(isAllowedMutatingOrigin("http://evil.example"), false);
    assert.equal(isAllowedMutatingOrigin("http://localhost:3000"), true);
    assert.equal(isAllowedMutatingOrigin("http://127.0.0.1:3048"), false);
    process.env.REMCARD_PROXY_TRUST_LOOPBACK_ORIGIN = "1";
    assert.equal(isAllowedMutatingOrigin("http://127.0.0.1:3048"), false);
    if (prev === undefined) delete process.env.REMCARD_PROXY_TRUST_LOOPBACK_ORIGIN;
    else process.env.REMCARD_PROXY_TRUST_LOOPBACK_ORIGIN = prev;
  });

  it("detects statuses that must not include a body", () => {
    assert.equal(responseMustNotIncludeBody(204, "GET"), true);
    assert.equal(responseMustNotIncludeBody(205, "GET"), true);
    assert.equal(responseMustNotIncludeBody(304, "GET"), true);
    assert.equal(responseMustNotIncludeBody(200, "HEAD"), true);
    assert.equal(responseMustNotIncludeBody(200, "GET"), false);
  });

  it("allows only trusted redirect locations", () => {
    assert.equal(validateProxyLocation("/api/auth/me", stubBaseUrl), "/api/auth/me");
    assert.equal(
      validateProxyLocation("/api/auth/me?next=1#frag", stubBaseUrl),
      "/api/auth/me?next=1#frag",
    );
    assert.equal(
      validateProxyLocation(`${stubBaseUrl}/?auth=ok`, stubBaseUrl),
      `${stubBaseUrl}/?auth=ok`,
    );
    assert.equal(
      validateProxyLocation("https://evil.example/oauth", stubBaseUrl),
      null,
    );
  });

  it("rejects Location bypasses via backslash, protocol-relative, control chars, and userinfo", () => {
    const backslashBypass = `/\\evil.example/path`;
    assert.equal(validateProxyLocation(backslashBypass, stubBaseUrl), null);
    assert.notEqual(
      new URL(backslashBypass, "https://cabinet.example").href,
      "https://cabinet.example/api/auth/me",
    );

    assert.equal(validateProxyLocation("//evil.example/path", stubBaseUrl), null);
    assert.equal(validateProxyLocation("/api/auth/me%0d%0aInjected: x", stubBaseUrl), null);
    assert.equal(
      validateProxyLocation("https://user:pass@127.0.0.1:1/secret", stubBaseUrl),
      null,
    );
    assert.equal(validateProxyLocation("javascript:alert(1)", stubBaseUrl), null);
  });

  it("rejects dot-segment Location normalization to protocol-relative paths", () => {
    const backend = "https://backend.example";
    const cabinetOrigin = "https://cabinet.example";
    const previousAppUrl = process.env.NEXT_PUBLIC_APP_URL;
    process.env.NEXT_PUBLIC_APP_URL = cabinetOrigin;

    try {
      for (const input of ["/a/..//evil.example/path", "/%2e//evil.example/path"]) {
        const result = validateProxyLocation(input, backend);
        assert.equal(result, null, `expected null for ${input}`);
        assert.equal(new URL(input, backend).pathname, "//evil.example/path");
      }

      assert.equal(
        validateProxyLocation("/api/partners/../auth/me", backend),
        "/api/auth/me",
      );
      assert.equal(
        new URL("/api/partners/../auth/me", cabinetOrigin).href,
        "https://cabinet.example/api/auth/me",
      );

      const trustedRelative = validateProxyLocation("/dashboard?tab=1", backend);
      assert.equal(trustedRelative, "/dashboard?tab=1");
      assert.equal(
        new URL(trustedRelative!, cabinetOrigin).origin,
        cabinetOrigin,
      );
    } finally {
      process.env.NEXT_PUBLIC_APP_URL = previousAppUrl;
    }
  });

  it("filters upstream Set-Cookie names on responses", () => {
    const filtered = filterAllowedSetCookies([
      "remcard-token=abc; Path=/; HttpOnly",
      "remcard-pro-branch=br_a; Path=/; HttpOnly",
      "unexpected_cookie=evil; Path=/; HttpOnly",
      "remcard-token=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT",
    ]);
    assert.equal(filtered.length, 3);
    assert.ok(filtered.some((c) => c.startsWith("remcard-token=abc")));
    assert.ok(filtered.some((c) => c.startsWith("remcard-pro-branch=br_a")));
    assert.ok(filtered.some((c) => /Expires=Thu, 01 Jan 1970/.test(c)));
  });

  it("buildProxyNextResponse never forwards disallowed Set-Cookie headers", () => {
    const response = buildProxyNextResponse({
      ok: true,
      status: 200,
      body: new TextEncoder().encode("{}").buffer,
      contentType: "application/json",
      setCookies: ["unexpected_cookie=value; Path=/; HttpOnly"],
      location: null,
      idempotentReplayed: null,
      contentDisposition: null,
    });

    assert.equal(response.headers.get("set-cookie"), null);
  });

  it("proxies GET repair-project detail by id", async () => {
    const result = await proxyRemcardRequest({
      method: "GET",
      pathname: "/api/pro/repair-projects/cm-stub-id",
      search: "",
      contentType: null,
      cookieHeader: "remcard-token=abc",
      origin: null,
    });
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.status, 200);
      const payload = JSON.parse(new TextDecoder().decode(result.body)) as { r: { id: string } };
      assert.equal(payload.r.id, "cm-stub-id");
    }
  });

  it("proxies GET repair-projects list", async () => {
    const result = await proxyRemcardRequest({
      method: "GET",
      pathname: "/api/pro/repair-projects",
      search: "",
      contentType: null,
      cookieHeader: "remcard-token=abc",
      origin: null,
    });
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.status, 200);
      const payload = JSON.parse(new TextDecoder().decode(result.body));
      assert.ok(Array.isArray(payload.projects));
    }
  });

  it("forwards Content-Disposition for repair project export", async () => {
    const result = await proxyRemcardRequest({
      method: "POST",
      pathname: "/api/pro/repair-projects/pr-export/export",
      search: "",
      contentType: "application/json",
      cookieHeader: "remcard-token=abc",
      origin: "http://localhost:3000",
      bodyText: JSON.stringify({ version: "customer", format: "pdf" }),
    });
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.ok(result.contentDisposition);
    assert.match(result.contentDisposition ?? "", /filename\*=UTF-8''/);
    const response = buildProxyNextResponse(result);
    assert.equal(response.headers.get("content-disposition"), result.contentDisposition);
  });

  it("drops malicious Content-Disposition on repair project export", async () => {
    const result = await proxyRemcardRequest({
      method: "POST",
      pathname: "/api/pro/repair-projects/pr-export/export",
      search: "?disposition=evil",
      contentType: "application/json",
      cookieHeader: "remcard-token=abc",
      origin: "http://localhost:3000",
      bodyText: JSON.stringify({ version: "full", format: "pdf" }),
    });
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.contentDisposition, null);
    const response = buildProxyNextResponse(result);
    assert.equal(response.headers.get("content-disposition"), null);
  });

  it("proxies PDF bytes without text corruption", async () => {
    const result = await proxyRemcardRequest({
      method: "GET",
      pathname: "/api/certificate/demo/pdf",
      search: "",
      contentType: null,
      cookieHeader: "remcard-token=abc; evil=1",
      origin: null,
    });

    assert.equal(result.ok, true);
    if (!result.ok) {
      return;
    }

    assert.equal(result.contentType, "application/pdf");
    assert.equal(result.contentDisposition, null);
    assert.equal(Buffer.from(result.body!).toString("utf8"), "%PDF-1.4 stub");
    assert.equal(stubState.lastCookie, "remcard-token=abc");
    const response = buildProxyNextResponse(result);
    assert.equal(response.headers.get("content-disposition"), null);
  });

  it("forwards analytics consent cookie only for session-visit upstream", async () => {
    const consent = encodeURIComponent(JSON.stringify({ analytics: true }));
    const result = await proxyRemcardRequest({
      method: "POST",
      pathname: "/api/pro/activity/session-visit",
      search: "",
      contentType: "application/json",
      cookieHeader: `remcard-token=abc; cookie-consent=${consent}; unrelated-private-cookie=must-not-leak`,
      bodyText: "{}",
      origin: "http://localhost:3000",
    });
    assert.equal(result.ok, true);
    assert.match(stubState.lastCookie ?? "", /cookie-consent=/);
    assert.doesNotMatch(stubState.lastCookie ?? "", /unrelated-private-cookie/);
  });

  it("preserves query strings on upstream requests", async () => {
    const result = await proxyRemcardRequest({
      method: "GET",
      pathname: "/api/auth/me",
      search: "?source=bff",
      contentType: null,
      cookieHeader: null,
      origin: null,
    });

    assert.equal(result.ok, true);
    if (!result.ok) {
      return;
    }

    const payload = JSON.parse(Buffer.from(result.body!).toString("utf8")) as {
      query: string;
    };
    assert.equal(payload.query, "?source=bff");
  });

  it("forwards trusted redirect Location headers", async () => {
    const result = await proxyRemcardRequest({
      method: "GET",
      pathname: "/api/auth/me",
      search: "?mode=redirect-relative",
      contentType: null,
      cookieHeader: null,
      origin: null,
    });

    assert.equal(result.ok, true);
    if (!result.ok) {
      return;
    }

    assert.equal(result.status, 302);
    assert.equal(result.location, "/api/auth/me");
  });

  it("drops external redirect Location headers", async () => {
    const result = await proxyRemcardRequest({
      method: "GET",
      pathname: "/api/auth/me",
      search: "?mode=redirect-external",
      contentType: null,
      cookieHeader: null,
      origin: null,
    });

    assert.equal(result.ok, true);
    if (!result.ok) {
      return;
    }

    assert.equal(result.status, 302);
    assert.equal(result.location, null);
    const response = buildProxyNextResponse(result);
    assert.equal(response.headers.get("location"), null);
  });

  it("builds no-body responses for 204 and 304", async () => {
    for (const [mode, status] of [
      ["no-content", 204],
      ["not-modified", 304],
    ] as const) {
      const result = await proxyRemcardRequest({
        method: "GET",
        pathname: "/api/auth/me",
        search: `?mode=${mode}`,
        contentType: null,
        cookieHeader: null,
        origin: null,
      });

      assert.equal(result.ok, true);
      if (!result.ok) {
        return;
      }

      assert.equal(result.body, null);
      const response = buildProxyNextResponse(result);
      assert.equal(response.status, status);
      assert.equal(response.headers.get("content-length"), null);
    }
  });

  it("forwards only allowlisted Set-Cookie headers from upstream", async () => {
    const result = await proxyRemcardRequest({
      method: "GET",
      pathname: "/api/auth/me",
      search: "?mode=mixed-cookies",
      contentType: null,
      cookieHeader: null,
      origin: null,
    });

    assert.equal(result.ok, true);
    if (!result.ok) {
      return;
    }

    assert.equal(result.setCookies.length, 1);
    assert.match(result.setCookies[0] ?? "", /^remcard-token=session/);

    const response = buildProxyNextResponse(result);
    const cookies = response.headers.getSetCookie?.() ?? [];
    assert.equal(cookies.length, 1);
    assert.match(cookies[0] ?? "", /^remcard-token=session/);
  });

  it("forwards multiple Set-Cookie headers on logout", async () => {
    const result = await proxyRemcardRequest({
      method: "POST",
      pathname: "/api/auth/logout",
      search: "",
      contentType: "application/json",
      cookieHeader: "remcard-token=abc",
      origin: "http://localhost:3000",
      bodyText: "{}",
    });

    assert.equal(result.ok, true);
    if (!result.ok) {
      return;
    }

    assert.equal(result.setCookies.length, 2);
    const response = buildProxyNextResponse(result);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.match(response.headers.get("set-cookie") ?? "", /Max-Age=0/);
  });

  it("blocks disallowed paths and foreign origins", async () => {
    const blockedPath = await proxyRemcardRequest({
      method: "GET",
      pathname: "/api/admin/secret",
      search: "",
      contentType: null,
      cookieHeader: null,
      origin: null,
    });
    assert.equal(blockedPath.ok, false);
    if (blockedPath.ok) {
      return;
    }
    assert.equal(blockedPath.status, 403);

    const blockedOrigin = await proxyRemcardRequest({
      method: "POST",
      pathname: "/api/auth/logout",
      search: "",
      contentType: "application/json",
      cookieHeader: null,
      origin: "http://evil.example",
      bodyText: "{}",
    });
    assert.equal(blockedOrigin.ok, false);
    if (blockedOrigin.ok) {
      return;
    }
    assert.equal(blockedOrigin.status, 403);

    const missingOrigin = await proxyRemcardRequest({
      method: "POST",
      pathname: "/api/auth/logout",
      search: "",
      contentType: "application/json",
      cookieHeader: null,
      origin: null,
      bodyText: "{}",
    });
    assert.equal(missingOrigin.ok, false);
    if (missingOrigin.ok) {
      return;
    }
    assert.equal(missingOrigin.status, 403);
  });

  it("rejects backend URLs with embedded credentials", async () => {
    process.env.REMCARD_API_BASE_URL = "http://user:pass@127.0.0.1:9/api";
    const result = await proxyRemcardRequest({
      method: "GET",
      pathname: "/api/auth/me",
      search: "",
      contentType: null,
      cookieHeader: null,
      origin: null,
    });
    process.env.REMCARD_API_BASE_URL = stubBaseUrl;

    assert.equal(result.ok, false);
    if (result.ok) {
      return;
    }
    assert.equal(result.status, 503);
    assert.match(result.body, /must not include credentials/);
  });

  it("requires both upstream Basic Auth env vars when one is set", async () => {
    process.env.REMCARD_API_BASIC_USER = "test-user";
    const result = await proxyRemcardRequest({
      method: "GET",
      pathname: "/api/auth/me",
      search: "",
      contentType: null,
      cookieHeader: null,
      origin: null,
    });
    delete process.env.REMCARD_API_BASIC_USER;

    assert.equal(result.ok, false);
    if (result.ok) {
      return;
    }
    assert.equal(result.status, 503);
    assert.match(result.body, /must both be set/);
  });

  it("sends upstream Basic Auth only from server env", async () => {
    process.env.REMCARD_API_BASIC_USER = "bff-user";
    process.env.REMCARD_API_BASIC_PASSWORD = "bff-pass";
    stubState.lastAuthorization = null;

    const result = await proxyRemcardRequest({
      method: "GET",
      pathname: "/api/auth/me",
      search: "",
      contentType: null,
      cookieHeader: null,
      origin: null,
    });

    delete process.env.REMCARD_API_BASIC_USER;
    delete process.env.REMCARD_API_BASIC_PASSWORD;

    assert.equal(result.ok, true);
    assert.match(stubState.lastAuthorization ?? "", /^Basic /);
  });

  it("proxies verify-code login with origin check and session cookie", async () => {
    const success = await proxyRemcardRequest({
      method: "POST",
      pathname: "/api/auth/verify-code",
      search: "",
      contentType: "application/json",
      cookieHeader: "oauth_vk_state=temp; remcard-token=old",
      origin: "http://localhost:3000",
      bodyText: JSON.stringify({ code: "123456" }),
    });

    assert.equal(success.ok, true);
    if (!success.ok) {
      return;
    }

    assert.equal(success.status, 200);
    assert.equal(success.setCookies.length, 1);
    assert.match(success.setCookies[0] ?? "", /^remcard-token=verified/);
    assert.equal(stubState.lastCookie, "remcard-token=old");

    const blocked = await proxyRemcardRequest({
      method: "POST",
      pathname: "/api/auth/verify-code",
      search: "",
      contentType: "application/json",
      cookieHeader: null,
      origin: "http://evil.example",
      bodyText: JSON.stringify({ code: "123456" }),
    });

    assert.equal(blocked.ok, false);
    if (blocked.ok) {
      return;
    }
    assert.equal(blocked.status, 403);

    const failure = await proxyRemcardRequest({
      method: "POST",
      pathname: "/api/auth/verify-code",
      search: "",
      contentType: "application/json",
      cookieHeader: null,
      origin: "http://localhost:3000",
      bodyText: JSON.stringify({ code: "000000" }),
    });

    assert.equal(failure.ok, true);
    if (!failure.ok) {
      return;
    }
    assert.equal(failure.status, 401);
    assert.equal(failure.setCookies.length, 0);
  });

  it("passes every reward action and exact retry through the real BFF request builder", async () => {
    const segments = ["api", "pro", "wallet", "order-rewards", "caaaaaaaaaaaaaaaaaaaaaaaa"];
    const actions = [
      { type: "fulfill", lineId: "doors", fulfilledAt: "2026-11-02T12:00:00.000Z" },
      { type: "return", lineId: "doors", grossKopecks: 10000 },
      { type: "suspend", lineId: "doors", kopecks: 1000 },
      { type: "resume", lineId: "doors" },
      { type: "propose_payment", method: "TRANSFER", kopecks: 1000 },
      { type: "confirm_payment", paymentId: "owned-payment" },
      { type: "reject_payment", paymentId: "owned-payment" },
    ];
    for (const action of actions) {
      const key = `reward-boundary-${action.type}`;
      const body = JSON.stringify(action);
      for (let attempt = 0; attempt < 2; attempt++) {
        const request = new NextRequest(`http://localhost:3000/api/remcard/${segments.join("/")}`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Origin: "http://localhost:3000",
            Cookie: "remcard-token=abc; remcard-csrf=qa-csrf",
            "X-CSRF-Token": "qa-csrf",
            "Idempotency-Key": key,
          },
          body,
        });
        const input = await buildRemcardProxyRequestInput(request, segments);
        assert.ok(input);
        assert.equal(input.idempotencyKeyHeader, key, `${action.type}: builder preserves key`);
        const result = await proxyRemcardRequest(input);
        assert.equal(result.ok, true);
        assert.equal(result.status, 200);
        assert.equal(stubState.lastIdempotencyKey, key);
        assert.equal(stubState.lastRewardBody, body);
      }
    }
  });

  it("does not manufacture or leak reward idempotency keys to unrelated BFF requests", async () => {
    const paths = [
      { method: "GET", segments: ["api", "pro", "wallet", "order-rewards", "caaaaaaaaaaaaaaaaaaaaaaaa"] },
      { method: "POST", segments: ["api", "account", "consent"] },
      { method: "POST", segments: ["api", "pro", "wallet", "order-rewards", "invalid-id"] },
    ];
    for (const { method, segments } of paths) {
      const request = new NextRequest(`http://localhost:3000/api/remcard/${segments.join("/")}`, {
        method, headers: { "Idempotency-Key": "must-not-leak" },
      });
      const input = await buildRemcardProxyRequestInput(request, segments);
      assert.ok(input);
      assert.equal(input.idempotencyKeyHeader, null);
    }
    const missing = await buildRemcardProxyRequestInput(new NextRequest("http://localhost:3000/api/remcard/api/pro/wallet/order-rewards/caaaaaaaaaaaaaaaaaaaaaaaa", { method: "POST" }),
      ["api", "pro", "wallet", "order-rewards", "caaaaaaaaaaaaaaaaaaaaaaaa"]);
    assert.ok(missing);
    assert.equal(missing.idempotencyKeyHeader, null);
  });

  it("allows only scoped reward GET/POST and forwards the exact financial idempotency key", async () => {
    const pathname = "/api/pro/wallet/order-rewards/caaaaaaaaaaaaaaaaaaaaaaaa";
    for (const method of ["GET", "POST"]) {
      const result = await proxyRemcardRequest({ method, pathname, search: "",
        contentType: "application/json", cookieHeader: "remcard-token=abc",
        origin: "http://localhost:3000", bodyText: method === "POST" ? '{"type":"fulfill"}' : null,
        csrfHeader: "qa-csrf", idempotencyKeyHeader: method === "POST" ? "reward-exact-key" : null });
      assert.equal(result.ok, true);
      if (method === "POST") assert.equal(stubState.lastIdempotencyKey, "reward-exact-key");
    }
    const denied = await proxyRemcardRequest({ method: "DELETE", pathname, search: "",
      contentType: "application/json", cookieHeader: "remcard-token=abc",
      origin: "http://localhost:3000", bodyText: null, csrfHeader: null });
    assert.equal(denied.ok, false);
  });

  it("requires Idempotency-Key for POST /api/store/order and forwards valid keys", async () => {
    const missing = await proxyRemcardRequest({
      method: "POST",
      pathname: "/api/store/order",
      search: "",
      contentType: "application/json",
      cookieHeader: "remcard-token=abc",
      origin: "http://localhost:3000",
      bodyText: JSON.stringify({ certificateCode: "RC-X", items: [] }),
      idempotencyKeyHeader: null,
    });

    assert.equal(missing.ok, false);
    if (missing.ok) return;
    assert.equal(missing.status, 400);

    const invalid = await proxyRemcardRequest({
      method: "POST",
      pathname: "/api/store/order",
      search: "",
      contentType: "application/json",
      cookieHeader: "remcard-token=abc",
      origin: "http://localhost:3000",
      bodyText: JSON.stringify({ certificateCode: "RC-X", items: [] }),
      idempotencyKeyHeader: "bad key!",
    });

    assert.equal(invalid.ok, false);
    if (invalid.ok) return;
    assert.equal(invalid.status, 400);

    const ok = await proxyRemcardRequest({
      method: "POST",
      pathname: "/api/store/order",
      search: "",
      contentType: "application/json",
      cookieHeader: "remcard-token=abc",
      origin: "http://localhost:3000",
      bodyText: JSON.stringify({ certificateCode: "RC-X", items: [] }),
      idempotencyKeyHeader: "550e8400-e29b-41d4-a716-446655440000",
    });

    assert.equal(ok.ok, true);
    if (!ok.ok) return;
    assert.equal(stubState.lastIdempotencyKey, "550e8400-e29b-41d4-a716-446655440000");

    const replay = await proxyRemcardRequest({
      method: "POST",
      pathname: "/api/store/order",
      search: "",
      contentType: "application/json",
      cookieHeader: "remcard-token=abc",
      origin: "http://localhost:3000",
      bodyText: JSON.stringify({ certificateCode: "RC-X", items: [] }),
      idempotencyKeyHeader: "replay-key",
    });

    assert.equal(replay.ok, true);
    if (!replay.ok) return;
    assert.equal(replay.idempotentReplayed, "true");

    const clientResponse = buildProxyNextResponse(replay);
    assert.equal(clientResponse.headers.get("Idempotent-Replayed"), "true");

    const miniAlias = await proxyRemcardRequest({
      method: "POST",
      pathname: "/api/pro/mini-app/store/order",
      search: "",
      contentType: "application/json",
      cookieHeader: `remcard-token=abc; ${MINI_APP_SESSION_COOKIE}=mini-pilot`,
      origin: "http://localhost:3000",
      bodyText: JSON.stringify({ certificateCode: "RC-X", items: [] }),
      idempotencyKeyHeader: "550e8400-e29b-41d4-a716-446655440000",
      miniAppPlatformHeader: "max",
    });
    assert.equal(miniAlias.ok, true);
    if (!miniAlias.ok) return;
    assert.equal(stubState.lastIdempotencyKey, "550e8400-e29b-41d4-a716-446655440000");
  });

  it("forwards Idempotency-Key only for scoped POST /api/bonus/:id/pay via BFF builder and proxy", async () => {
    const bonusId = "clxyz123456789012345678";
    const payPath = `/api/bonus/${bonusId}/pay`;
    const clientKey = `prof-i-d.${bonusId}.550e8400-e29b-41d4-a716-446655440000`;
    const paySegments = ["api", "bonus", bonusId, "pay"];

    stubState.lastIdempotencyKey = "stale";
    const payRequest = new NextRequest(`http://localhost:3000/api/remcard/${paySegments.join("/")}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "http://localhost:3000",
        Cookie: "remcard-token=abc; remcard-csrf=qa-csrf",
        "X-CSRF-Token": "qa-csrf",
        "Idempotency-Key": clientKey,
      },
      body: JSON.stringify({ method: "CASH" }),
    });
    const payInput = await buildRemcardProxyRequestInput(payRequest, paySegments);
    assert.ok(payInput);
    assert.equal(payInput.idempotencyKeyHeader, clientKey);
    const payResult = await proxyRemcardRequest(payInput);
    assert.equal(payResult.ok, true);
    assert.equal(stubState.lastIdempotencyKey, clientKey);

    stubState.lastIdempotencyKey = "stale";
    const invalid = await proxyRemcardRequest({
      method: "POST",
      pathname: payPath,
      search: "",
      contentType: "application/json",
      cookieHeader: "remcard-token=abc",
      origin: "http://localhost:3000",
      bodyText: JSON.stringify({ method: "CASH" }),
      idempotencyKeyHeader: "bad key!",
    });
    assert.equal(invalid.ok, false);
    if (invalid.ok) return;
    assert.equal(invalid.status, 400);
    assert.equal(stubState.lastIdempotencyKey, "stale");

    stubState.lastIdempotencyKey = "stale";
    const missingKeyInput = await buildRemcardProxyRequestInput(
      new NextRequest(`http://localhost:3000/api/remcard/${paySegments.join("/")}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost:3000",
        },
        body: JSON.stringify({ method: "CASH" }),
      }),
      paySegments,
    );
    assert.ok(missingKeyInput);
    assert.equal(missingKeyInput.idempotencyKeyHeader, null);
    const missingKeyResult = await proxyRemcardRequest(missingKeyInput);
    assert.equal(missingKeyResult.ok, true);
    assert.equal(stubState.lastIdempotencyKey, null);

    const actionsSegments = ["api", "bonus", bonusId, "payout-actions"];
    stubState.lastIdempotencyKey = "stale";
    const actionsInput = await buildRemcardProxyRequestInput(
      new NextRequest(`http://localhost:3000/api/remcard/${actionsSegments.join("/")}`, {
        method: "GET",
        headers: { "Idempotency-Key": "must-not-leak" },
      }),
      actionsSegments,
    );
    assert.ok(actionsInput);
    assert.equal(actionsInput.idempotencyKeyHeader, null);
    await proxyRemcardRequest(actionsInput);
    assert.equal(stubState.lastIdempotencyKey, null);

    const consentInput = await buildRemcardProxyRequestInput(
      new NextRequest("http://localhost:3000/api/remcard/api/account/consent", {
        method: "POST",
        headers: { "Idempotency-Key": "must-not-leak" },
        body: JSON.stringify({ legalDocumentId: "doc-1" }),
      }),
      ["api", "account", "consent"],
    );
    assert.ok(consentInput);
    assert.equal(consentInput.idempotencyKeyHeader, null);

    const storeKey = "550e8400-e29b-41d4-a716-446655440000";
    stubState.lastIdempotencyKey = null;
    const storeResult = await proxyRemcardRequest({
      method: "POST",
      pathname: "/api/store/order",
      search: "",
      contentType: "application/json",
      cookieHeader: "remcard-token=abc",
      origin: "http://localhost:3000",
      bodyText: JSON.stringify({ certificateCode: "RC-X", items: [] }),
      idempotencyKeyHeader: storeKey,
    });
    assert.equal(storeResult.ok, true);
    assert.equal(stubState.lastIdempotencyKey, storeKey);

    stubState.lastIdempotencyKey = null;
    const rewardResult = await proxyRemcardRequest({
      method: "POST",
      pathname: "/api/pro/wallet/order-rewards/caaaaaaaaaaaaaaaaaaaaaaaa",
      search: "",
      contentType: "application/json",
      cookieHeader: "remcard-token=abc",
      origin: "http://localhost:3000",
      bodyText: JSON.stringify({ type: "fulfill", lineId: "doors" }),
      csrfHeader: "qa-csrf",
      idempotencyKeyHeader: "reward-exact-key",
    });
    assert.equal(rewardResult.ok, true);
    assert.equal(stubState.lastIdempotencyKey, "reward-exact-key");
  });

  it("times out hung upstream requests", async () => {
    stubState.hang = true;
    const started = Date.now();
    const result = await proxyRemcardRequest({
      method: "GET",
      pathname: "/api/auth/me",
      search: "",
      contentType: null,
      cookieHeader: null,
      origin: null,
    });
    stubState.hang = false;

    assert.equal(result.ok, false);
    if (result.ok) {
      return;
    }
    assert.equal(result.status, 504);
    assert.ok(Date.now() - started >= UPSTREAM_TIMEOUT_MS - 250);
  });
});
