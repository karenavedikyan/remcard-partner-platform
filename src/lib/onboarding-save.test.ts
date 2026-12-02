import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildOrganizationUpsertBody,
  buildProfilePatchBody,
  displayNameMatchesSaved,
  organizationNameMatchesSaved,
} from "./onboarding-save.ts";

describe("onboarding-save", () => {
  it("buildProfilePatchBody omits displayName for STORE", () => {
    const body = buildProfilePatchBody({
      partnerType: "STORE",
      city: "Краснодар",
      displayName: "Магазин Тест",
      organizationName: "Магазин Тест",
      allStages: false,
      selectedStages: [],
      storeCategories: ["doors"],
    });
    assert.equal(body.city, "Краснодар");
    assert.equal(body.partnerType, "STORE");
    assert.equal("storeCategories" in body, false);
    assert.equal("displayName" in body, false);
  });

  it("buildOrganizationUpsertBody keeps org name separate from profile PATCH", () => {
    const body = buildOrganizationUpsertBody({
      partnerType: "STORE",
      city: "Краснодар",
      displayName: "Иван",
      organizationName: "Магазин Тест",
      allStages: false,
      selectedStages: [],
      storeCategories: ["doors"],
    });
    assert.deepEqual(body, {
      name: "Магазин Тест",
      partnerType: "STORE",
    });
  });

  it("buildProfilePatchBody sends only working minimum for MASTER", () => {
    const body = buildProfilePatchBody({
      partnerType: "MASTER",
      city: "Краснодар",
      displayName: "",
      organizationName: "",
      allStages: false,
      selectedStages: ["L1-0"],
      storeCategories: [],
    });
    assert.equal(body.city, "Краснодар");
    assert.equal(body.partnerType, "MASTER");
    assert.equal("specializations" in body, false);
    assert.equal("displayName" in body, false);
  });

  it("buildProfilePatchBody includes working directions when set", () => {
    const body = buildProfilePatchBody({
      partnerType: "STORE",
      city: "Краснодар",
      displayName: "Иван",
      organizationName: "Магазин",
      allStages: false,
      selectedStages: [],
      storeCategories: [],
      productCategoryIds: ["doors", "flooring"],
      serviceSpecializationIds: ["install"],
    });
    assert.deepEqual(body.productCategoryIds, ["doors", "flooring"]);
    assert.deepEqual(body.serviceSpecializationIds, ["install"]);
  });

  it("displayNameMatchesSaved compares trimmed values", () => {
    assert.equal(displayNameMatchesSaved("  Shop  ", "Shop"), true);
    assert.equal(displayNameMatchesSaved("Shop A", "Shop B"), false);
  });

  it("organizationNameMatchesSaved compares trimmed values", () => {
    assert.equal(organizationNameMatchesSaved("  Org  ", "Org"), true);
    assert.equal(organizationNameMatchesSaved("A", "B"), false);
  });
});
