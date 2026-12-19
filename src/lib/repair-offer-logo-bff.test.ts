import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { repairOfferLogoStorageHostname } from "@/lib/repair-offer-logo-storage";
import { proxyRemcardRequest, buildProxyNextResponse } from "@/lib/remcard-proxy";

const PNG_BYTES = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQw0AEYBxVSF+FAP5eD/lWf8NYAAAAAElFTkSuQmCC",
  "base64",
);

let backendServer: Server;
let storageServer: Server;
let backendBase = "";
let storageBase = "";
const originalFetch = globalThis.fetch;

before(async () => {
  process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
  process.env.REMCARD_REPAIR_OFFER_LOGO_STORAGE_HOST = "127.0.0.1";

  storageServer = createServer((req, res) => {
    if (req.url === "/remcard-assets/ok.png") {
      res.writeHead(200, { "content-type": "image/png" });
      res.end(PNG_BYTES);
      return;
    }
    if (req.url === "/remcard-assets/huge.png") {
      res.writeHead(200, { "content-type": "image/png" });
      res.end(Buffer.alloc(5 * 1024 * 1024 + 1));
      return;
    }
    if (req.url === "/remcard-assets/text.bin") {
      res.writeHead(200, { "content-type": "text/plain" });
      res.end("not-image");
      return;
    }
    res.writeHead(404);
    res.end();
  });
  await new Promise<void>((resolve) => storageServer.listen(0, "127.0.0.1", resolve));
  const storagePort = (storageServer.address() as AddressInfo).port;
  storageBase = `https://127.0.0.1:${storagePort}`;

  backendServer = createServer((req, res) => {
    const path = req.url?.split("?")[0] ?? "";
    const storageHost = repairOfferLogoStorageHostname();
    const makeLoc = (file: string) => `https://${storageHost}:${storagePort}/remcard-assets/${file}`;

    if (path === "/api/files/repair-offer-logos/ok.png") {
      res.writeHead(307, { Location: makeLoc("ok.png") });
      res.end();
      return;
    }
    if (path === "/api/files/repair-offer-logos/evil.png") {
      res.writeHead(307, { Location: "https://evil.example/steal.png" });
      res.end();
      return;
    }
    if (path === "/api/files/repair-offer-logos/huge.png") {
      res.writeHead(307, { Location: makeLoc("huge.png") });
      res.end();
      return;
    }
    if (path === "/api/files/repair-offer-logos/text.bin") {
      res.writeHead(307, { Location: makeLoc("text.bin") });
      res.end();
      return;
    }
    res.writeHead(404);
    res.end();
  });
  await new Promise<void>((resolve) => backendServer.listen(0, "127.0.0.1", resolve));
  backendBase = `http://127.0.0.1:${(backendServer.address() as AddressInfo).port}`;
  process.env.REMCARD_API_BASE_URL = backendBase;

  globalThis.fetch = async (input, init) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (url.startsWith("https://127.0.0.1:")) {
      const httpUrl = url.replace("https://", "http://");
      return originalFetch(httpUrl, init);
    }
    return originalFetch(input, init);
  };
});

after(async () => {
  globalThis.fetch = originalFetch;
  delete process.env.REMCARD_REPAIR_OFFER_LOGO_STORAGE_HOST;
  await new Promise<void>((resolve) => storageServer.close(() => resolve()));
  await new Promise<void>((resolve) => backendServer.close(() => resolve()));
});

describe("repair offer logo BFF", () => {
  it("follows backend 307 to storage and returns image bytes", async () => {
    const result = await proxyRemcardRequest({
      method: "GET",
      pathname: "/api/files/repair-offer-logos/ok.png",
      search: "",
      contentType: null,
      cookieHeader: "remcard-token=qa",
      origin: null,
    });
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.status, 200);
    assert.ok(result.body);
    assert.ok(result.contentType?.startsWith("image/"));
    assert.deepEqual(Buffer.from(result.body!), PNG_BYTES);
    const response = buildProxyNextResponse(result);
    assert.equal(response.status, 200);
  });

  it("returns 502 for foreign redirect host", async () => {
    const result = await proxyRemcardRequest({
      method: "GET",
      pathname: "/api/files/repair-offer-logos/evil.png",
      search: "",
      contentType: null,
      cookieHeader: null,
      origin: null,
    });
    assert.equal(result.ok, false);
    if (result.ok) return;
    assert.equal(result.status, 502);
  });

  it("works without session cookie (public guest)", async () => {
    const result = await proxyRemcardRequest({
      method: "GET",
      pathname: "/api/files/repair-offer-logos/ok.png",
      search: "",
      contentType: null,
      cookieHeader: null,
      origin: null,
    });
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.status, 200);
  });

  it("returns 502 for non-image and oversized bodies", async () => {
    for (const file of ["text.bin", "huge.png"] as const) {
      const result = await proxyRemcardRequest({
        method: "GET",
        pathname: `/api/files/repair-offer-logos/${file}`,
        search: "",
        contentType: null,
        cookieHeader: null,
        origin: null,
      });
      assert.equal(result.ok, false);
      if (result.ok) return;
      assert.equal(result.status, 502);
    }
  });
});