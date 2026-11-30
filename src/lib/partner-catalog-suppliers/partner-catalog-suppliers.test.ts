import { describe, expect, it, beforeEach } from "vitest";
import { RemcardApiError } from "@/lib/api-client";
import { BATCH_LIMIT } from "./constants";
import { parseSupplierApiError } from "./errors";
import {
  fixtureAddSupplierListing,
  fixtureBatchAddSupplierListings,
  fixtureListSuppliers,
  fixtureRemoveSupplierListing,
  fixtureSupplierCatalog,
  resetPartnerSupplierFixtures,
} from "./fixtures";
import { validateMarkup } from "./markup";
import { catalogTilesByAddState } from "./stats";

describe("partner-catalog-suppliers lib", () => {
  beforeEach(() => {
    resetPartnerSupplierFixtures();
  });

  it("lists Tandoor and category chips", () => {
    const res = fixtureListSuppliers();
    expect(res.suppliers.some((s) => s.id === "tandoor")).toBe(true);
    expect(res.categoryCounts[0]?.count).toBeGreaterThan(0);
  });

  it("catalog tiles reflect add states", () => {
    const catalog = fixtureSupplierCatalog("tandoor");
    expect(catalog).not.toBeNull();
    const tiles = catalogTilesByAddState(catalog!.models);
    expect(tiles.find((t) => t.id === "own")?.value).toBeGreaterThan(0);
  });

  it("adds and removes listing in fixtures", () => {
    const free = fixtureSupplierCatalog("tandoor")!.models.find((m) => m.addState === "free");
    expect(free).toBeTruthy();
    const added = fixtureAddSupplierListing({
      supplierId: "tandoor",
      modelId: free!.id,
      priceMode: "rrc",
    });
    expect(added?.addState).toBe("added");
    expect(added?.listingId).toBeTruthy();
    expect(fixtureRemoveSupplierListing(added!.listingId!)).toBe(true);
  });

  it("enforces batch limit", () => {
    const ids = Array.from({ length: BATCH_LIMIT + 1 }, (_, i) => `x${i}`);
    expect(() =>
      fixtureBatchAddSupplierListings({
        supplierId: "tandoor",
        modelIds: ids,
        priceMode: "rrc",
      }),
    ).toThrow("batch_limit");
  });

  it("validateMarkup accepts 0-300", () => {
    expect(validateMarkup("35").ok).toBe(true);
    expect(validateMarkup("301").ok).toBe(false);
  });

  it("parseSupplierApiError reads body.error", () => {
    const err = new RemcardApiError(400, "x", { error: "batch_limit" });
    expect(parseSupplierApiError(err)).toContain("200");
  });
});