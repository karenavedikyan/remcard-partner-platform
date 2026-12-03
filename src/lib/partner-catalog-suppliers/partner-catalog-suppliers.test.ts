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
import {
  categoryChipsFromSuppliers,
  filterCatalogModels,
  filterSuppliersByCategory,
  freeModelsCount,
  supplierCategoryDisplayLabel,
  supplierContactRows,
} from "./presentation";
import { partnerPublicHasNoRequisites, toPartnerPublicCard } from "@/lib/partner-supplier-card/form";
import { catalogTilesByAddState } from "./stats";

describe("partner-catalog-suppliers wire contract", () => {
  beforeEach(() => {
    resetPartnerSupplierFixtures();
  });

  it("lists suppliers in backend shape", () => {
    const res = fixtureListSuppliers();
    expect(res.suppliers.length).toBeGreaterThan(0);
    const tandoor = res.suppliers.find((s) => s.organizationId === "tandoor");
    expect(tandoor).toBeTruthy();
    expect(tandoor?.supplierRoleLabel).toBeTruthy();
    expect(tandoor?.approvedCategories.length).toBeGreaterThan(0);
    expect(tandoor?.catalogModelsCount).toBeGreaterThan(0);
  });

  it("partner list shows public card contacts without requisites", () => {
    const tandoor = fixtureListSuppliers().suppliers.find((s) => s.organizationId === "tandoor")!;
    expect(tandoor.phone).toBeTruthy();
    expect(tandoor.address).toBeTruthy();
    expect(tandoor.hours).toBeTruthy();
    const contacts = supplierContactRows(tandoor);
    expect(contacts.some((c) => c.key === "Контакты")).toBe(true);
    expect(contacts.some((c) => c.key === "Адрес")).toBe(true);
    const publicCard = toPartnerPublicCard(tandoor);
    expect(partnerPublicHasNoRequisites(publicCard as unknown as Record<string, unknown>)).toBe(true);
    expect(JSON.stringify(tandoor)).not.toMatch(/supplierInn|supplierLegalName|supplierVat|"inn"/i);
  });

  it("builds category chips client-side with Russian labels", () => {
    const res = fixtureListSuppliers();
    const chips = categoryChipsFromSuppliers(res.suppliers);
    expect(chips[0]?.label).toBe("Все");
    const doors = chips.find((c) => c.id === "doors");
    expect(doors?.label).toBe("Двери");
    const handles = chips.find((c) => c.id === "handles");
    expect(handles?.label).toBe("Фурнитура и замки");
    expect(supplierCategoryDisplayLabel("unknown_code")).toBe("Другое");
    expect(filterSuppliersByCategory(res.suppliers, "doors").every((s) =>
      s.approvedCategories.includes("doors"),
    )).toBe(true);
  });

  it("catalog tiles and filters use wire models", () => {
    const catalog = fixtureSupplierCatalog("tandoor");
    expect(catalog?.models[0]?.modelId).toBeTruthy();
    expect(catalog?.models[0]?.stockAtSupplier).toBeTruthy();
    const tiles = catalogTilesByAddState(catalog!.models);
    expect(tiles.find((t) => t.id === "own")?.value).toBeGreaterThan(0);
    const section = catalog!.models[0]!.section;
    const filtered = filterCatalogModels(catalog!.models, { section, freshOnly: true });
    expect(filtered.every((m) => m.section === section && m.addState !== "own")).toBe(true);
  });

  it("free count from list counters", () => {
    const tandoor = fixtureListSuppliers().suppliers.find((s) => s.organizationId === "tandoor")!;
    expect(freeModelsCount(tandoor)).toBe(
      tandoor.catalogModelsCount - tandoor.alreadyYoursCount - tandoor.addedCount,
    );
  });

  it("adds listing and returns { listing }", () => {
    const free = fixtureSupplierCatalog("tandoor")!.models.find((m) => m.addState === "free");
    expect(free).toBeTruthy();
    const res = fixtureAddSupplierListing({
      supplierOrganizationId: "tandoor",
      supplierModelId: free!.modelId,
      priceMode: "rrc",
      stockMode: "SUPPLIER",
    });
    expect(res.listing.id).toBeTruthy();
    const updated = fixtureSupplierCatalog("tandoor")!.models.find((m) => m.modelId === free!.modelId);
    expect(updated?.addState).toBe("added");
    expect(updated?.listingId).toBeTruthy();
    expect(fixtureRemoveSupplierListing(updated!.listingId!)).toBe(true);
  });

  it("batch add returns { listings } wire shape", () => {
    const catalog = fixtureSupplierCatalog("tandoor")!;
    const ids = catalog.models.filter((m) => m.addState === "free").slice(0, 2).map((m) => m.modelId);
    const res = fixtureBatchAddSupplierListings({
      supplierOrganizationId: "tandoor",
      supplierModelIds: ids,
      priceMode: "rrc",
      stockMode: "SUPPLIER",
    });
    expect(Array.isArray(res)).toBe(false);
    expect(Array.isArray(res.listings)).toBe(true);
    expect(res.listings.length).toBe(ids.length);
    expect(res.listings[0]?.id).toBeTruthy();
  });

  it("enforces batch limit", () => {
    const ids = Array.from({ length: BATCH_LIMIT + 1 }, (_, i) => `x${i}`);
    expect(() =>
      fixtureBatchAddSupplierListings({
        supplierOrganizationId: "tandoor",
        supplierModelIds: ids,
        priceMode: "rrc",
        stockMode: "SUPPLIER",
      }),
    ).toThrow("BATCH_TOO_LARGE");
  });

  it("validateMarkup accepts 0-300", () => {
    expect(validateMarkup("35").ok).toBe(true);
    expect(validateMarkup("301").ok).toBe(false);
  });

  it("parseSupplierApiError reads body.error", () => {
    const err = new RemcardApiError(400, "x", { error: "BATCH_TOO_LARGE" });
    expect(parseSupplierApiError(err)).toContain("200");
  });

  it("parseSupplierApiError maps SELF_SUPPLIER from errorCode", () => {
    const err = new RemcardApiError(422, "x", {
      code: "BAD_REQUEST",
      error: "Нельзя подключить позиции собственного каталога",
      errorCode: "SELF_SUPPLIER",
    });
    expect(parseSupplierApiError(err)).toBe("Нельзя подключить позиции собственного каталога");
  });
});