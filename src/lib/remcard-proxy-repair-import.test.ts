import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";
import { NextRequest } from "next/server";
import { buildRemcardProxyRequestInput } from "./remcard-proxy-bff.ts";
import { proxyRemcardRequest, readProxyRequestBody, upstreamTimeoutMsForPath } from "./remcard-proxy.ts";

const IMPORT_BYTES = 50 * 1024 * 1024;
const zipPayload = Buffer.alloc(IMPORT_BYTES, 0x5a);
const ZIP_SHA256 = createHash("sha256").update(zipPayload).digest("hex");

let captureFileSize = 0;
let captureSha: string | null = null;
let stubBaseUrl = "";

const importStub = createServer(async (request, response) => {
  if (request.url !== "/api/pro/repair-projects/import" || request.method !== "POST") {
    response.writeHead(404);
    response.end();
    return;
  }
  const chunks: Buffer[] = [];
  for await (const chunk of request) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks);
  const contentType = request.headers["content-type"] ?? "";
  const reparsed = new Request("http://stub/import", {
    method: "POST",
    headers: { "content-type": contentType },
    body: raw,
  });
  const uploaded = (await reparsed.formData()).get("file");
  if (uploaded instanceof File) {
    const fileBuf = Buffer.from(await uploaded.arrayBuffer());
    captureFileSize = fileBuf.length;
    captureSha = createHash("sha256").update(fileBuf).digest("hex");
  } else {
    captureFileSize = 0;
    captureSha = null;
  }
  response.writeHead(201, { "content-type": "application/json" });
  response.end(JSON.stringify({ id: "pr-imported" }));
});

before(async () => {
  process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
  delete process.env.REMCARD_API_BASIC_USER;
  delete process.env.REMCARD_API_BASIC_PASSWORD;
  await new Promise<void>((resolve) => importStub.listen(0, "127.0.0.1", resolve));
  const address = importStub.address() as AddressInfo;
  stubBaseUrl = `http://127.0.0.1:${address.port}`;
  process.env.REMCARD_API_BASE_URL = stubBaseUrl;
});

after(async () => {
  await new Promise<void>((resolve, reject) => {
    importStub.close((error) => (error ? reject(error) : resolve()));
  });
});

describe("repair project import proxy", () => {
  it("uses extended upstream timeout for import path", () => {
    assert.ok(
      upstreamTimeoutMsForPath("POST", "/api/pro/repair-projects/import") >
        upstreamTimeoutMsForPath("POST", "/api/pro/repair-projects/pr-1/copy"),
    );
  });

  it("proxies 50 MiB multipart body without corruption", async () => {
    captureFileSize = 0;
    captureSha = null;
    const formData = new FormData();
    const file = new File([zipPayload], "project-full.zip", { type: "application/zip" });
    formData.append("file", file);
    const source = new Request("http://localhost:3000/api/remcard/api/pro/repair-projects/import", {
      method: "POST",
      body: formData,
    });
    const binary = await readProxyRequestBody(
      source.method,
      source.headers.get("content-type"),
      source.clone(),
    );
    assert.ok(binary.bodyBinary);
    const reparsed = new Request("http://local/import", {
      method: "POST",
      headers: { "content-type": source.headers.get("content-type") ?? "" },
      body: binary.bodyBinary,
    });
    const roundFile = (await reparsed.formData()).get("file");
    assert.ok(roundFile instanceof File);
    const roundSha = createHash("sha256")
      .update(Buffer.from(await roundFile.arrayBuffer()))
      .digest("hex");
    assert.equal(roundSha, ZIP_SHA256);

    const proxyForm = new FormData();
    proxyForm.append(
      "file",
      new File([zipPayload], "project-full.zip", { type: "application/zip" }),
    );
    const nextReq = new NextRequest(source.url, { method: "POST", body: proxyForm });
    const input = await buildRemcardProxyRequestInput(nextReq, [
      "api",
      "pro",
      "repair-projects",
      "import",
    ]);
    assert.ok(input?.bodyBinary);
    const result = await proxyRemcardRequest({
      ...input,
      origin: "http://localhost:3000",
      cookieHeader: "remcard-token=synthetic",
    });
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.status, 201);
    assert.equal(captureFileSize, IMPORT_BYTES);
    assert.equal(captureSha, ZIP_SHA256);
  });
});