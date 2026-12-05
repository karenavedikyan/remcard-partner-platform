import { describe, expect, it } from "vitest";
import {
  specialistApiStepFromWizardIndex,
  specialistWizardIndexFromApiStep,
} from "./wizard-step-map";

describe("specialist wizard step map (R06 API ↔ 5-step UI)", () => {
  it("maps legacy API steps 3–4 to contacts and review UI indices", () => {
    expect(specialistWizardIndexFromApiStep(1)).toBe(0);
    expect(specialistWizardIndexFromApiStep(2)).toBe(1);
    expect(specialistWizardIndexFromApiStep(3)).toBe(3);
    expect(specialistWizardIndexFromApiStep(4)).toBe(4);
  });

  it("round-trips review and contacts for persisted draft steps", () => {
    expect(specialistApiStepFromWizardIndex(3)).toBe(3);
    expect(specialistApiStepFromWizardIndex(4)).toBe(4);
  });
});