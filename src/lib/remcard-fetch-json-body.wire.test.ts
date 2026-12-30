/** @vitest-environment node */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/client-csrf", () => ({
  withCsrfHeaders: async (headers: Record<string, string>) => {
    headers["x-csrf-token"] = "wire-test";
  },
}));

import { postOrganizationDoorQuote, postOrganizationDoorQuoteStatus } from "@/lib/organization-door-quotes/api";
import { doorQuoteWirePersonFields } from "@/lib/organization-door-quotes/test-fixtures";
import { postOrganizationMaterialRequestReply } from "@/lib/organization-material-requests/api";
import {
  batchPartnerCatalogShowWithoutPhoto,
  patchPartnerCatalogShowWithoutPhoto,
} from "@/lib/partner-1c-catalog/show-without-photo";
import { savePartnerTrimKit } from "@/lib/partner-catalog-trim/api";
import { patchSiteClientLeadStatus, postSiteClientLeadReply } from "@/lib/site-client-leads/api";
import type { RemcardFetchBody } from "@/lib/api-client";
import { remcardFetch, remcardFetchBlob, remcardFetchWithMeta } from "@/lib/api-client";

function parseFetchBodyOnce(init?: RequestInit): unknown {
  expect(typeof init?.body).toBe("string");
  return JSON.parse(String(init?.body));
}

function okJson(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}

describe("remcardFetch JSON bodies (single stringify)", () => {
  beforeEach(() => {
    vi.stubGlobal("window", undefined);
    vi.stubEnv("NEXT_PUBLIC_PARTNER_TRIM_FIXTURE", "0");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("postOrganizationDoorQuote sends a JSON object once", async () => {
    const doorItem = {
      id: "q1",
      client: "Клиент",
      title: "Смета",
      meta: "",
      total: 1000,
      phone: "",
      noCalc: false,
      status: "quote" as const,
      orderNo: null,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
      ...doorQuoteWirePersonFields,
    };
    const fetchMock = vi.fn().mockResolvedValue(okJson({ item: doorItem, locked: false }));
    vi.stubGlobal("fetch", fetchMock);
    const payload = {
      client: "Клиент",
      title: "Смета",
      meta: "",
      total: 1000,
      phone: "",
      noCalc: false,
      sent: false,
      state: {},
    };
    await postOrganizationDoorQuote(payload);
    const parsed = parseFetchBodyOnce(fetchMock.mock.calls[0]?.[1] as RequestInit);
    expect(typeof parsed).toBe("object");
    expect(parsed).not.toBeNull();
    expect((parsed as { client: string }).client).toBe("Клиент");
  });

  it("postOrganizationDoorQuoteStatus sends a JSON object once", async () => {
    const doorItem = {
      id: "q1",
      client: "Клиент",
      title: "Смета",
      meta: "",
      total: 1000,
      phone: "",
      noCalc: false,
      status: "client" as const,
      orderNo: null,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
      ...doorQuoteWirePersonFields,
    };
    const fetchMock = vi.fn().mockResolvedValue(okJson({ item: doorItem }));
    vi.stubGlobal("fetch", fetchMock);
    await postOrganizationDoorQuoteStatus("q1", "order");
    const parsed = parseFetchBodyOnce(fetchMock.mock.calls[0]?.[1] as RequestInit);
    expect(parsed).toEqual({ action: "order" });
  });

  it("postOrganizationMaterialRequestReply sends a JSON object once", async () => {
    const fetchMock = vi.fn().mockResolvedValue(okJson({ reply: { id: "r1" } }));
    vi.stubGlobal("fetch", fetchMock);
    await postOrganizationMaterialRequestReply("mr1", {
      sellerName: "Поставщик",
      via: "remcard",
      decline: true,
      reason: "Нет в наличии",
    });
    const parsed = parseFetchBodyOnce(fetchMock.mock.calls[0]?.[1] as RequestInit);
    expect((parsed as { decline: boolean; reason: string }).decline).toBe(true);
    expect((parsed as { reason: string }).reason).toBe("Нет в наличии");
  });

  it("patchPartnerCatalogShowWithoutPhoto sends a JSON object once", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);
    await patchPartnerCatalogShowWithoutPhoto("model-1", true);
    const parsed = parseFetchBodyOnce(fetchMock.mock.calls[0]?.[1] as RequestInit);
    expect(parsed).toEqual({ showWithoutPhoto: true });
  });

  it("batchPartnerCatalogShowWithoutPhoto sends a JSON object once", async () => {
    const fetchMock = vi.fn().mockResolvedValue(okJson({ updated: 1, skipped: [] }));
    vi.stubGlobal("fetch", fetchMock);
    await batchPartnerCatalogShowWithoutPhoto(["m1", "m2"], false);
    const parsed = parseFetchBodyOnce(fetchMock.mock.calls[0]?.[1] as RequestInit);
    expect(parsed).toEqual({ modelIds: ["m1", "m2"], showWithoutPhoto: false });
  });

  it("savePartnerTrimKit sends a JSON object once", async () => {
    const fetchMock = vi.fn().mockResolvedValue(okJson({ ok: true }));
    vi.stubGlobal("fetch", fetchMock);
    await savePartnerTrimKit("t1", { doorKeys: ["door-a"] });
    const parsed = parseFetchBodyOnce(fetchMock.mock.calls[0]?.[1] as RequestInit);
    expect((parsed as { doorKeys: string[] }).doorKeys).toEqual(["door-a"]);
  });

  it("patchSiteClientLeadStatus sends a JSON object once", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);
    await patchSiteClientLeadStatus("lead-1", { status: "REFUSED", refuseReason: "Нет ресурса" });
    const parsed = parseFetchBodyOnce(fetchMock.mock.calls[0]?.[1] as RequestInit);
    expect(parsed).toEqual({ status: "REFUSED", refuseReason: "Нет ресурса" });
  });

  it("postSiteClientLeadReply sends a JSON object once", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);
    await postSiteClientLeadReply("lead-1", "Здравствуйте");
    const parsed = parseFetchBodyOnce(fetchMock.mock.calls[0]?.[1] as RequestInit);
    expect(parsed).toEqual({ text: "Здравствуйте" });
  });
});

describe("remcardFetch body type (compile-time)", () => {
  it("rejects string bodies at compile time", () => {
    const doubleStringified = JSON.stringify({ ok: true });
    type FetchOpts = NonNullable<Parameters<typeof remcardFetch>[1]>;
    type FetchMetaOpts = NonNullable<Parameters<typeof remcardFetchWithMeta>[1]>;
    type FetchBlobOpts = Parameters<typeof remcardFetchBlob>[1];
    // @ts-expect-error remcardFetch body must be object | null, not string
    const badFetch: FetchOpts = { method: "POST", body: doubleStringified };
    // @ts-expect-error remcardFetchWithMeta body must be object | null, not string
    const badMeta: FetchMetaOpts = { method: "POST", body: doubleStringified };
    // @ts-expect-error remcardFetchBlob body must be object | null, not string
    const badBlob: FetchBlobOpts = { method: "POST", body: doubleStringified };
    const allowed: RemcardFetchBody = { ok: true };
    expect(badFetch.body).toBe(doubleStringified);
    expect(badMeta.body).toBe(doubleStringified);
    expect(badBlob.body).toBe(doubleStringified);
    expect(allowed).toEqual({ ok: true });
  });
});