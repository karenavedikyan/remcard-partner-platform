import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RemcardApiError } from "@/lib/api-client";
import { fixtureOptovikOwnerProContext } from "@/lib/employee-workspace-data/fixtures";

const remcardFetch = vi.fn();

vi.mock("@/lib/api-client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api-client")>();
  return {
    ...actual,
    remcardFetch: (...args: unknown[]) => remcardFetch(...args),
  };
});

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

function listResponse(modelCount: number, page = 1, pageSize = 40) {
  const models = Array.from({ length: modelCount }, (_, i) => navigatorRow(`m-${i + 1}`));
  return {
    models,
    meta: {
      counts: { live: modelCount, hidden: 0, nophoto: 0, noprice: 0 },
      branches: [],
      isOwner: true,
      totalModels: 733,
      totalVariants: 4762,
      page,
      pageSize,
      hasMore: page * pageSize < 733,
    },
    settings: { sitePriceType: "РРЦ Тандор" },
  };
}

describe("fetchPartnerCatalogSnapshotLive", () => {
  const prev = process.env.PARTNER_1C_CATALOG_ENABLED;

  beforeEach(() => {
    remcardFetch.mockReset();
    process.env.PARTNER_1C_CATALOG_ENABLED = "1";
  });

  afterEach(() => {
    if (prev === undefined) delete process.env.PARTNER_1C_CATALOG_ENABLED;
    else process.env.PARTNER_1C_CATALOG_ENABLED = prev;
  });

  it("returns demo fixture only when feature flag is off", async () => {
    delete process.env.PARTNER_1C_CATALOG_ENABLED;
    const snap = await fetchPartnerCatalogSnapshotLive(fixtureOptovikOwnerProContext(), "");
    expect(snap.source).toBe("fixture");
    expect(snap.notice?.kind).toBe("demo");
    expect(remcardFetch).not.toHaveBeenCalled();
  });

  it("returns real source with meta totals from API", async () => {
    remcardFetch
      .mockResolvedValueOnce({
        enabled: true,
        canAccess: true,
        isOwner: true,
        organizationId: "org-optovik-fixture",
      })
      .mockResolvedValueOnce(listResponse(40));
    const snap = await fetchPartnerCatalogSnapshotLive(fixtureOptovikOwnerProContext(), "sid=1");
    expect(snap.source).toBe("real");
    expect(snap.notice).toBeNull();
    expect(snap.listMeta?.totalModels).toBe(733);
    expect(snap.models).toHaveLength(40);
    expect(snap.organizationId).toBe("org-optovik-fixture");
  });

  it("returns fixture notice for denied access without demo models", async () => {
    remcardFetch.mockResolvedValueOnce({
      enabled: true,
      canAccess: false,
      code: "FORBIDDEN",
      organizationId: "org-denied",
      error: "Нет права catalog",
    });
    const snap = await fetchPartnerCatalogSnapshotLive(fixtureOptovikOwnerProContext(), "");
    expect(snap.source).toBe("real");
    expect(snap.models).toHaveLength(0);
    expect(snap.notice?.kind).toBe("fixture");
    expect(snap.notice?.title).toBe("Демо-данные");
    expect(snap.notice?.organizationId).toBe("org-denied");
  });

  it("returns API error state instead of silent demo when flag on", async () => {
    remcardFetch.mockResolvedValueOnce({
      enabled: true,
      canAccess: true,
      organizationId: "org-1",
    });
    remcardFetch.mockRejectedValueOnce(new RemcardApiError(502, "Bad Gateway"));
    const snap = await fetchPartnerCatalogSnapshotLive(fixtureOptovikOwnerProContext(), "");
    expect(snap.notice?.kind).toBe("error");
    expect(snap.models).toHaveLength(0);
    expect(snap.notice?.httpStatus).toBe(502);
  });

  it("returns empty catalog message when list has no models", async () => {
    remcardFetch
      .mockResolvedValueOnce({
        enabled: true,
        canAccess: true,
        organizationId: "org-empty",
      })
      .mockResolvedValueOnce({
        models: [],
        meta: {
          counts: { live: 0, hidden: 0, nophoto: 0, noprice: 0 },
          branches: [],
          isOwner: true,
          totalModels: 0,
        },
      });
    const snap = await fetchPartnerCatalogSnapshotLive(fixtureOptovikOwnerProContext(), "");
    expect(snap.notice?.kind).toBe("empty");
    expect(snap.models).toHaveLength(0);
  });
});