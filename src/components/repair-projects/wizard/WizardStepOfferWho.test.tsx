import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { waitFor } from "@testing-library/react";
import { WizardStepOfferWho } from "@/components/repair-projects/wizard/WizardStepOfferWho";
import { WIZARD_NEW_CUSTOMER_ERROR } from "@/lib/repair-projects/wizard-mapper";
import {
  wizardCliTestRow,
  wizardCliWorkspaceResult,
} from "@/components/repair-projects/wizard/wizard-cli-test-support";
import "@/components/repair-projects/repair-projects.global.css";

const fetchReceivingAppealsWorkspace = vi.fn();

vi.mock("@/lib/clients-parity/receiving-appeals-api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/clients-parity/receiving-appeals-api")>();
  return {
    ...actual,
    fetchReceivingAppealsWorkspace: (...args: unknown[]) => fetchReceivingAppealsWorkspace(...args),
  };
});

const baseProps = {
  custMode: "existing" as const,
  custKind: "person" as const,
  clientAppealId: "",
  members: [{ name: "", main: true }],
  org: "",
  error: "",
  creating: false,
  onCustMode: vi.fn(),
  onCustKind: vi.fn(),
  onClientAppealId: vi.fn(),
  onMembers: vi.fn(),
  onOrg: vi.fn(),
  onBackToPlan: vi.fn(),
  onConfirmOffer: vi.fn(),
};

describe("WizardStepOfferWho", () => {
  beforeEach(() => {
    fetchReceivingAppealsWorkspace.mockReset();
    fetchReceivingAppealsWorkspace.mockImplementation(async (filters?: { bucket?: string }) => {
      const bucket = filters?.bucket ?? "active";
      if (bucket === "active") {
        return wizardCliWorkspaceResult("active", [
          wizardCliTestRow({ id: "a1", appealTitle: "Иван Петров" }),
          wizardCliTestRow({ id: "a2", appealTitle: "Мария Сидорова" }),
        ]);
      }
      return wizardCliWorkspaceResult(bucket as "archive" | "trash", []);
    });
  });

  it.each([390, 1386])("renders offer-who shell at %ipx", async (width) => {
    Object.defineProperty(window, "innerWidth", { value: width, configurable: true });
    render(
      <div className="rt-section" style={{ width: Math.min(width, 720) }}>
        <WizardStepOfferWho {...baseProps} />
      </div>,
    );
    expect(screen.getByTestId("rt-offer-who")).toBeTruthy();
    expect(screen.getByTestId("rt-offer-who-go")).toHaveTextContent("Сформировать КП");
    await waitFor(() => expect(screen.getByTestId("rt-cli")).toBeTruthy());
    const picks = screen.getAllByTestId("rt-cli-pick") as HTMLInputElement[];
    expect(picks.every((p) => !p.checked)).toBe(true);
    expect(screen.getByText(/КП сохранится в черновике проекта/)).toBeTruthy();
    expect(screen.queryByText(/Проект создастся вместе с КП/)).toBeNull();
  });

  it("shows new-customer validation error with role=alert", async () => {
    const user = userEvent.setup();
    render(<WizardStepOfferWho {...baseProps} custMode="new" error={WIZARD_NEW_CUSTOMER_ERROR} />);
    expect(screen.getByRole("alert")).toHaveTextContent(WIZARD_NEW_CUSTOMER_ERROR);
    await user.click(screen.getByTestId("rt-offer-who-go"));
    expect(baseProps.onConfirmOffer).toHaveBeenCalled();
  });

  it("calls back handlers", async () => {
    const user = userEvent.setup();
    const onBackToPlan = vi.fn();
    render(<WizardStepOfferWho {...baseProps} onBackToPlan={onBackToPlan} />);
    await user.click(screen.getByTestId("rt-offer-who-plan"));
    await user.click(screen.getByRole("button", { name: "Назад" }));
    expect(onBackToPlan).toHaveBeenCalledTimes(2);
  });
});