import { readFileSync } from "node:fs";
import path from "node:path";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { WizardStepCustomer } from "@/components/repair-projects/wizard/WizardStepCustomer";
import type { RepairCalculatorRef, RepairEstimateResponse } from "@/lib/repair-projects/wizard-types";

const calc = {
  cities: [{ id: "krasnodar", label: "Краснодар", cost: 1 }],
} as RepairCalculatorRef;

const estimate = {
  dmin: 60,
  dmax: 90,
  placeLabel: "Краснодар",
} as RepairEstimateResponse;

const baseProps = {
  calc,
  obj: {
    objectType: "apartment-new",
    city: "krasnodar",
    scope: "full" as const,
    roomType: null,
    area: 60,
    rooms: 2,
    stage: "bare",
    segment: "comfort",
    style: null,
    options: [],
    custom: [],
    customDraft: { label: "", sum: "", perM2: "", mode: "m2", err: "" },
    furniture: "none",
    appliance: "none",
    localityName: "",
    localityRegion: "",
  },
  estimate,
  custMode: "later" as const,
  custKind: "person" as const,
  clientAppealId: "",
  clients: [],
  members: [{ name: "", main: true }],
  org: "",
  address: "",
  start: "2027-03-01",
  finish: "2027-06-01",
  onCustMode: () => {},
  onCustKind: () => {},
  onClientAppealId: () => {},
  onMembers: () => {},
  onOrg: () => {},
  onAddress: () => {},
  onStart: () => {},
  onFinish: () => {},
};

const globalCss = readFileSync(
  path.join(import.meta.dirname, "..", "repair-projects.global.css"),
  "utf8",
);

describe("WizardStepCustomer date fields layout", () => {
  it.each([390, 1386])("renders date fields inside addr form at %ipx host", (width) => {
    Object.defineProperty(window, "innerWidth", { value: width, configurable: true });
    render(
      <div className="rt-section" style={{ width: Math.min(width, 560) }}>
        <WizardStepCustomer {...baseProps} />
      </div>,
    );
    expect(screen.getByLabelText("Начало работ")).toHaveAttribute("type", "date");
    expect(screen.getByTestId("rt-finish-field").querySelector('input[type="date"]')).toBeTruthy();
    expect(screen.getByLabelText("Начало работ").closest(".rt-form--addr")).toBeTruthy();
  });

  it("global css constrains date inputs for narrow Safari hosts", () => {
    expect(globalCss).toContain("input[type=\"date\"]");
    expect(globalCss).toContain("width:100%");
    expect(globalCss).toContain("max-width:100%");
    expect(globalCss).toContain("min-width:0");
    expect(globalCss).toContain("text-align:left");
    expect(globalCss).toContain(".rt-form--addr input[type=\"date\"]");
  });
});