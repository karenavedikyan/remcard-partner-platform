import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  REGISTRATION_DIRECTIONS_REQUIRED_MESSAGE,
  registrationDirectionsSelected,
  registrationKindHasDirectionsStep,
} from "./join-directions.ts";

describe("registration join directions", () => {
  it("enables the categories step only for specialist, store, and company", () => {
    assert.equal(registrationKindHasDirectionsStep("specialist"), true);
    assert.equal(registrationKindHasDirectionsStep("store"), true);
    assert.equal(registrationKindHasDirectionsStep("company"), true);
    assert.equal(registrationKindHasDirectionsStep("agent"), false);
    assert.equal(registrationKindHasDirectionsStep("employee"), false);
    assert.equal(registrationKindHasDirectionsStep(""), false);
  });

  it("requires at least one product or service direction for business roles", () => {
    assert.equal(registrationDirectionsSelected("company", {}), false);
    assert.equal(
      registrationDirectionsSelected("store", {
        productCategoryIds: [],
        serviceSpecializationIds: [],
      }),
      false,
    );
    assert.equal(
      registrationDirectionsSelected("company", { productCategoryIds: ["doors"] }),
      true,
    );
    assert.equal(
      registrationDirectionsSelected("store", { serviceSpecializationIds: ["install"] }),
      true,
    );
    assert.equal(REGISTRATION_DIRECTIONS_REQUIRED_MESSAGE.length > 0, true);
  });

  it("validates specialist work mode like the prototype", () => {
    assert.equal(
      registrationDirectionsSelected("specialist", { serviceSpecializationIds: [] }),
      false,
    );
    assert.equal(
      registrationDirectionsSelected("specialist", { serviceSpecializationIds: ["renovation"] }),
      true,
    );
    assert.equal(
      registrationDirectionsSelected("specialist", { serviceSpecializationIds: ["doors"] }),
      true,
    );
    assert.equal(
      registrationDirectionsSelected("specialist", {
        serviceSpecializationIds: ["renovation", "doors"],
      }),
      true,
    );
  });
});
