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

  it("requires at least one product or service direction", () => {
    assert.equal(registrationDirectionsSelected({}), false);
    assert.equal(registrationDirectionsSelected({ productCategoryIds: [], serviceSpecializationIds: [] }), false);
    assert.equal(registrationDirectionsSelected({ productCategoryIds: ["doors"] }), true);
    assert.equal(registrationDirectionsSelected({ serviceSpecializationIds: ["install"] }), true);
    assert.equal(REGISTRATION_DIRECTIONS_REQUIRED_MESSAGE.length > 0, true);
  });
});
