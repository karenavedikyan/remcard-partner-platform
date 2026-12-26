import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";
import { NextRequest } from "next/server";
import { buildRemcardProxyRequestInput } from "./remcard-proxy-bff.ts";
import {
  PARTNER_CATALOG_UPLOAD_1C_UPSTREAM_TIMEOUT_MS,
  proxyRemcardRequest,
  upstreamTimeoutMsForPath,
} from "./remcard-proxy.ts";
import {
  UPLOAD_1C_ARCHIVE_MAX_BYTES,
  UPLOAD_1C_FILE_MAX_BYTES,
} from "./partner-catalog-upload/constants.ts";

const ARCHIVE_BYTES = UPLOAD_1C_ARCHIVE_MAX_BYTES;
const FILE_BYTES = UPLOAD_1C_FILE_MAX_BYTES;
const archivePayload = Buffer.alloc(ARCHIVE_BYTES, 0x1c);
const filePayload = Buffer.alloc(FILE_BYTES, 0xab);
const ARCHIVE_SHA256 = createHash("sha256").update(archivePayload).digest("hex");
const FILE_SHA256 = createHash("sha256").update(filePayload).digest("hex");

let captureSize = 0;
let captureSha: string | null = null;
let stubBaseUrl = "";

const uploadStub = createServer(async (request, response) => {
  if (request.url !== "/api/pro/organization/partner-products/upload-1c" || request.method !== "POST") {
    response.writeHead(404);
    response.end();
    return;
  }
  const chunks: Buffer[] = [];
  for await (const chunk of request) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks);
  const reparsed = new Request("http://stub/upload", {
    method: "POST",
    headers: { "content-type": request.headers["content-type"] ?? "" },
    body: raw,
  });
  const fd = await reparsed.formData();
  const uploaded = fd.get("file");
  if (uploaded instanceof File) {
    const fileBuf = Buffer.from(await uploaded.arrayBuffer());
    captureSize = fileBuf.length;
    captureSha = createHash("sha256").update(fileBuf).digest("hex");
  } else {
    captureSize = 0;
    captureSha = null;
  }
  response.writeHead(200, { "content-type": "application/json" });
  const mode =
    fd.get("mode") === "apply" ? "apply" : "check";
  response.end(
    JSON.stringify({
      ok: true,
      mode,
      report: {
        positions: 1,
        folders: 1,
        interiorDoors: 1,
        doorsWithKit: 1,
        namedDoors: 1,
        missingLinks: 0,
      },
    }),
  );
});

before(async () => {
  process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
  delete process.env.REMCARD_API_BASIC_USER;
  delete process.env.REMCARD_API_BASIC_PASSWORD;
  await new Promise<void>((resolve) => uploadStub.listen(0, "127.0.0.1", resolve));
  const address = uploadStub.address() as AddressInfo;
  stubBaseUrl = `http://127.0.0.1:${address.port}`;
  process.env.REMCARD_API_BASE_URL = stubBaseUrl;
});

after(async () => {
  await new Promise<void>((resolve, reject) => {
    uploadStub.close((error) => (error ? reject(error) : resolve()));
  });
});

describe("partner catalog upload-1c proxy", () => {
  it("uses extended upstream timeout for upload-1c", () => {
    assert.equal(
      upstreamTimeoutMsForPath(
        "POST",
        "/api/pro/organization/partner-products/upload-1c",
      ),
      PARTNER_CATALOG_UPLOAD_1C_UPSTREAM_TIMEOUT_MS,
    );
  });

  it("proxies 2 MiB archive multipart body", async () => {
    captureSize = 0;
    captureSha = null;
    const formData = new FormData();
    formData.append("file", new File([archivePayload], "catalog.zip", { type: "application/zip" }));
    formData.append("mode", "check");
    const nextReq = new NextRequest(
      "http://localhost:3000/api/remcard/api/pro/organization/partner-products/upload-1c",
      { method: "POST", body: formData },
    );
    const input = await buildRemcardProxyRequestInput(nextReq, [
      "api",
      "pro",
      "organization",
      "partner-products",
      "upload-1c",
    ]);
    assert.ok(input?.bodyBinary);
    const result = await proxyRemcardRequest({
      ...input,
      origin: "http://localhost:3000",
      cookieHeader: "remcard-token=synthetic",
    });
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.status, 200);
    assert.equal(captureSize, ARCHIVE_BYTES);
    assert.equal(captureSha, ARCHIVE_SHA256);
  });

  it("proxies 30 MiB single file multipart body", async () => {
    captureSize = 0;
    captureSha = null;
    const formData = new FormData();
    formData.append("file", new File([filePayload], "products.xml", { type: "application/xml" }));
    formData.append("mode", "apply");
    const nextReq = new NextRequest(
      "http://localhost:3000/api/remcard/api/pro/organization/partner-products/upload-1c",
      { method: "POST", body: formData },
    );
    const input = await buildRemcardProxyRequestInput(nextReq, [
      "api",
      "pro",
      "organization",
      "partner-products",
      "upload-1c",
    ]);
    assert.ok(input?.bodyBinary);
    const result = await proxyRemcardRequest({
      ...input,
      origin: "http://localhost:3000",
      cookieHeader: "remcard-token=synthetic",
    });
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(captureSize, FILE_BYTES);
    assert.equal(captureSha, FILE_SHA256);
  });
});