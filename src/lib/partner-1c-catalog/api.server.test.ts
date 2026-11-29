/** @vitest-environment node */
import http from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const sessionBacking = new Map<string, string>();
vi.stubGlobal("sessionStorage", {
  clear: () => sessionBacking.clear(),
  getItem: (key: string) => sessionBacking.get(key) ?? null,
  setItem: (key: string, value: string) => sessionBacking.set(key, value),
  removeItem: (key: string) => sessionBacking.delete(key),
  key: (index: number) => [...sessionBacking.keys()][index] ?? null,
  get length() {
    return sessionBacking.size;
  },
});
import { fixtureOptovikOwnerProContext } from "@/lib/employee-workspace-data/fixtures";
import { fetchPartnerCatalogSnapshotLive } from "./api";

function navigatorRow(id: string) {
  return {
    id,
    name: `Model ${id}`,
    chapter: "Межкомнатные двери",
    brand: "Тандор",
    unit: "шт",
    status: "live" as const,
    sitePrice: 1000,
    thumbUrl: null,
    stockLabel: "В наличии",
    stockSub: "",
    branchCount: 1,
    branchTotal: 1,
  };
}

function listJson(modelCount: number) {
  return JSON.stringify({
    models: Array.from({ length: modelCount }, (_, i) => navigatorRow(`m-${i + 1}`)),
    meta: {
      counts: { live: modelCount, hidden: 0, nophoto: 0, noprice: 0, placeholder: 0 },
      branches: [],
      isOwner: true,
      totalModels: 733,
      totalVariants: 4762,
      page: 1,
      pageSize: 40,
      hasMore: true,
    },
    settings: { sitePriceType: "РРЦ Тандор" },
  });
}

describe("fetchPartnerCatalogSnapshotLive server upstream", () => {
  const prevFlag = process.env.PARTNER_1C_CATALOG_ENABLED;
  const prevBase = process.env.REMCARD_API_BASE_URL;
  let server: http.Server | null = null;
  let baseUrl = "";
  const seen: { urls: string[]; cookies: string[] } = { urls: [], cookies: [] };

  async function listen(
    handler: (req: http.IncomingMessage, res: http.ServerResponse) => void,
  ) {
    server = http.createServer((req, res) => {
      const host = baseUrl || `http://127.0.0.1`;
      const url = new URL(req.url ?? "/", host);
      seen.urls.push(`${host}${url.pathname}${url.search}`);
      seen.cookies.push(req.headers.cookie ?? "");
      handler(req, res);
    });
    await new Promise<void>((resolve) => server!.listen(0, "127.0.0.1", () => resolve()));
    const port = (server!.address() as AddressInfo).port;
    baseUrl = `http://127.0.0.1:${port}`;
    process.env.REMCARD_API_BASE_URL = baseUrl;
  }

  beforeEach(() => {
    seen.urls.length = 0;
    seen.cookies.length = 0;
    process.env.PARTNER_1C_CATALOG_ENABLED = "1";
  });

  afterEach(async () => {
    if (prevFlag === undefined) delete process.env.PARTNER_1C_CATALOG_ENABLED;
    else process.env.PARTNER_1C_CATALOG_ENABLED = prevFlag;
    if (prevBase === undefined) delete process.env.REMCARD_API_BASE_URL;
    else process.env.REMCARD_API_BASE_URL = prevBase;
    if (server) {
      await new Promise<void>((resolve, reject) =>
        server!.close((err) => (err ? reject(err) : resolve())),
      );
      server = null;
    }
  });

  it("returns demo when feature flag is off without calling upstream", async () => {
    delete process.env.PARTNER_1C_CATALOG_ENABLED;
    const snap = await fetchPartnerCatalogSnapshotLive(fixtureOptovikOwnerProContext(), "sid=1");
    expect(snap.source).toBe("fixture");
    expect(seen.urls).toHaveLength(0);
  });

  it("calls absolute REMCARD_API_BASE_URL with cookie and returns real models", async () => {
    await listen((req, res) => {
      const path = req.url?.split("?")[0];
      if (path === "/api/pro/organization/partner-products/access") {
        res.writeHead(200, { "content-type": "application/json" });
        res.end(
          JSON.stringify({
            enabled: true,
            canAccess: true,
            isOwner: true,
            organizationId: "org-optovik-fixture",
          }),
        );
        return;
      }
      if (path === "/api/pro/organization/partner-products") {
        res.writeHead(200, { "content-type": "application/json" });
        res.end(listJson(40));
        return;
      }
      res.writeHead(404);
      res.end();
    });

    const snap = await fetchPartnerCatalogSnapshotLive(
      fixtureOptovikOwnerProContext(),
      "sid=secret; HttpOnly",
    );
    expect(snap.source).toBe("real");
    expect(snap.models).toHaveLength(40);
    expect(snap.listMeta?.totalModels).toBe(733);
    expect(seen.urls[0]).toBe(`${baseUrl}/api/pro/organization/partner-products/access`);
    expect(seen.urls[1]).toMatch(
      new RegExp(
        `^${baseUrl.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}/api/pro/organization/partner-products\\?page=1&pageSize=40`,
      ),
    );
    expect(seen.urls.every((u) => !u.includes("/api/remcard"))).toBe(true);
    expect(seen.cookies[0]).toContain("sid=secret");
  });

  it("maps HTTP 403 on access to no-access notice, not HTTP 0", async () => {
    await listen((_req, res) => {
      res.writeHead(403, { "content-type": "application/json" });
      res.end(JSON.stringify({ enabled: true, canAccess: false, organizationId: "org-denied", code: "FORBIDDEN" }));
    });

    const snap = await fetchPartnerCatalogSnapshotLive(fixtureOptovikOwnerProContext(), "sid=1");
    expect(snap.notice?.kind).toBe("fixture");
    expect(snap.notice?.detail).toContain("Нет доступа");
    expect(snap.notice?.organizationId).toBe("org-denied");
    expect(snap.notice?.detail).not.toContain("HTTP 0");
  });

  it("maps upstream HTTP errors to readable messages", async () => {
    await listen((req, res) => {
      const path = req.url?.split("?")[0];
      if (path === "/api/pro/organization/partner-products/access") {
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify({ enabled: true, canAccess: true, organizationId: "org-1" }));
        return;
      }
      res.writeHead(502);
      res.end("bad gateway");
    });

    const snap = await fetchPartnerCatalogSnapshotLive(fixtureOptovikOwnerProContext(), "sid=1");
    expect(snap.notice?.kind).toBe("error");
    expect(snap.notice?.detail).toContain("502");
    expect(snap.notice?.detail).not.toContain("HTTP 0");
  });

  it("reports unconfigured backend without relative /api/remcard fetch", async () => {
    delete process.env.REMCARD_API_BASE_URL;
    const snap = await fetchPartnerCatalogSnapshotLive(fixtureOptovikOwnerProContext(), "sid=1");
    expect(snap.notice?.kind).toBe("error");
    expect(snap.notice?.detail).toContain("не настроен");
    expect(seen.urls).toHaveLength(0);
  });

  it("returns empty catalog when list has no models", async () => {
    await listen((req, res) => {
      const path = req.url?.split("?")[0];
      if (path === "/api/pro/organization/partner-products/access") {
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify({ enabled: true, canAccess: true, organizationId: "org-empty" }));
        return;
      }
      res.writeHead(200, { "content-type": "application/json" });
      res.end(
        JSON.stringify({
          models: [],
          meta: {
            counts: { live: 0, hidden: 0, nophoto: 0, noprice: 0, placeholder: 0 },
            branches: [],
            isOwner: true,
            totalModels: 0,
          },
        }),
      );
    });

    const snap = await fetchPartnerCatalogSnapshotLive(fixtureOptovikOwnerProContext(), "sid=1");
    expect(snap.notice?.kind).toBe("empty");
    expect(snap.models).toHaveLength(0);
  });

  it("reports backend unavailable when connection fails", async () => {
    process.env.REMCARD_API_BASE_URL = "http://127.0.0.1:1";
    const snap = await fetchPartnerCatalogSnapshotLive(fixtureOptovikOwnerProContext(), "sid=1");
    expect(snap.notice?.kind).toBe("error");
    expect(snap.notice?.detail).toContain("недоступен");
    expect(snap.notice?.detail).not.toContain("HTTP 0");
  });
});