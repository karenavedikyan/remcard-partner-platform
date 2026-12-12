// @vitest-environment node
import { describe, expect, it } from "vitest";
import { freshWizardState } from "@/lib/repair-projects/wizard-mapper";
import {
  buildCustomerPayload,
  validateWizardOfferWho,
} from "@/lib/repair-projects/wizard-mapper";
import { buildWizardOfferWireBody } from "@/lib/repair-projects/draft-api";
import { wizardSnapshotFromState } from "@/lib/repair-projects/wizard-draft-serialize";

describe("wizard offer-who customer wire", () => {
  it("later mode sends customer.mode later", () => {
    const state = freshWizardState();
    state.custMode = "later";
    expect(validateWizardOfferWho(state, [])).toBeNull();
    const customer = buildCustomerPayload(state, "");
    expect(customer).toEqual({ mode: "later" });
    const wire = buildWizardOfferWireBody({
      create: {
        calculatorAnswers: { objectType: "apartment-new", area: 64, city: "krasnodar" },
        scope: "whole",
        specializationKind: "foreman",
        workIds: [],
        customer,
      },
      wizard: wizardSnapshotFromState(state),
    });
    expect(wire.customer).toEqual({ mode: "later" });
  });

  it("new mode without name blocks before API", () => {
    const state = freshWizardState();
    state.custMode = "new";
    state.members = [{ name: "", main: true, access: "" }];
    expect(validateWizardOfferWho(state, [])).toMatch(/Добавлю позже/);
    expect(buildCustomerPayload(state, "")).toBeUndefined();
  });
});