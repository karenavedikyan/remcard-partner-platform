import { describe, expect, it, vi, afterEach } from "vitest";
import {
  SHOW_WITHOUT_PHOTO_BATCH_LIMIT,
  applyLocalShowWithoutPhoto,
  batchPartnerCatalogShowWithoutPhoto,
  formatBulkShowWithoutPhotoNotice,
  parseShowWithoutPhotoError,
  showWithoutPhotoSkipReasonLabel,
} from "./show-without-photo";
import {
  buildPartnerModels,
  defaultPublicationState,
  modelIssuesForDisplay,
  modelStatus,
} from "./models";
import { RemcardApiError } from "@/lib/api-client";
import type { CatalogProductRaw } from "./types";

vi.mock("@/lib/api-client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api-client")>();
  return {
    ...actual,
    remcardFetch: vi.fn(),
  };
});

import { remcardFetch } from "@/lib/api-client";

function nophotoProduct(id: string): CatalogProductRaw {
  return {
    id,
    cat: "doors",
    name: `Model ${id}`,
    price: 5000,
    unit: "шт",
    imgs: [],
    seller: "optovik",
    avail: "in",
  };
}

describe("show-without-photo", () => {
  afterEach(() => {
    vi.mocked(remcardFetch).mockReset();
  });

  it("placeholder status label in MODEL_STATUS map via modelStatus", () => {
    const [m] = buildPartnerModels([{ ...nophotoProduct("a1"), cabinetStatus: "placeholder" }]);
    const pub = defaultPublicationState();
    expect(modelStatus(pub, m!)).toBe("placeholder");
  });

  it("respects pub.hidden when cabinetStatus is live from API", () => {
    const [m] = buildPartnerModels([
      {
        ...nophotoProduct("live-row"),
        imgs: ["/catalog-fixture/p004-0.webp"],
        cabinetStatus: "live",
      },
    ]);
    const pub = defaultPublicationState();
    pub.hidden.add("live-row");
    expect(modelStatus(pub, m!)).toBe("hidden");
  });

  it("keeps placeholder regardless of pub.hidden", () => {
    const [m] = buildPartnerModels([{ ...nophotoProduct("ph"), cabinetStatus: "placeholder" }]);
    const pub = defaultPublicationState();
    pub.hidden.add("ph");
    expect(modelStatus(pub, m!)).toBe("placeholder");
  });

  it("modelIssuesForDisplay omits nophoto notice for placeholder", () => {
    const [m] = buildPartnerModels([{ ...nophotoProduct("ph"), cabinetStatus: "placeholder" }]);
    expect(modelIssuesForDisplay(m!, "placeholder")).toEqual([]);
    expect(modelIssuesForDisplay(m!, "nophoto")).toEqual(["nophoto"]);
  });

  it("applyLocalShowWithoutPhoto enables only nophoto-only models", () => {
    const models = buildPartnerModels([
      nophotoProduct("ok"),
      { ...nophotoProduct("bad"), price: null },
      { ...nophotoProduct("has"), imgs: ["/x.webp"] },
    ]);
    const next = applyLocalShowWithoutPhoto(models, ["ok", "bad", "has"], true);
    expect(next.find((m) => m.id === "ok")?.cabinetStatus).toBe("placeholder");
    expect(next.find((m) => m.id === "bad")?.cabinetStatus).not.toBe("placeholder");
    expect(next.find((m) => m.id === "has")?.cabinetStatus).not.toBe("placeholder");
  });

  it("batchPartnerCatalogShowWithoutPhoto splits into chunks of 200", async () => {
    const ids = Array.from({ length: 250 }, (_, i) => `m-${i}`);
    vi.mocked(remcardFetch)
      .mockResolvedValueOnce({ updated: 200, skipped: [] })
      .mockResolvedValueOnce({ updated: 50, skipped: [{ modelId: "x", reason: "no_price" }] });
    const result = await batchPartnerCatalogShowWithoutPhoto(ids, true);
    expect(remcardFetch).toHaveBeenCalledTimes(2);
    expect(result.updated).toBe(250);
    expect(result.skippedCount).toBe(1);
    const firstBody = JSON.parse(
      String((vi.mocked(remcardFetch).mock.calls[0]![1] as { body: string }).body),
    );
    expect(firstBody.modelIds).toHaveLength(SHOW_WITHOUT_PHOTO_BATCH_LIMIT);
  });

  it("formats bulk notice for user", () => {
    expect(formatBulkShowWithoutPhotoNotice(true, 3, 1)).toBe(
      "На сайте с заглушкой: 3 модели. Пропущено 1: у них есть фото, нет цены или цена ниже закупки",
    );
  });

  it("maps API error codes to Russian", () => {
    expect(showWithoutPhotoSkipReasonLabel("below_purchase")).toBe("цена ниже закупки");
    expect(
      parseShowWithoutPhotoError(
        new RemcardApiError(400, "bad", { code: "no_price", error: "no_price" }),
      ),
    ).toBe("не задана цена для сайта");
  });
});