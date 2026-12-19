import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RepairProjectAddCustomerForm } from "@/components/repair-projects/customer/RepairProjectAddCustomerForm";
import { DETAIL_FIXTURE_FRESH } from "@/lib/repair-projects/detail-fixtures";
import type { RepairCalculatorRef } from "@/lib/repair-projects/wizard-types";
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

const fetchWizardClients = vi.fn();
const patchRepairProject = vi.fn();

vi.mock("@/lib/repair-projects/api", () => ({
  fetchWizardClients: () => fetchWizardClients(),
  patchRepairProject: (...args: unknown[]) => patchRepairProject(...args),
}));

const calcStub = { reservePercent: 10, cities: [{ id: "krasnodar", label: "Краснодар", cost: 1 }] } as RepairCalculatorRef;

describe("RepairProjectAddCustomerForm", () => {
  beforeEach(() => {
    fetchWizardClients.mockReset();
    patchRepairProject.mockReset();
    fetchWizardClients.mockResolvedValue([
      { appealId: "a1", label: "Иван из заявки" },
    ]);
    fetchReceivingAppealsWorkspace.mockImplementation(async () =>
      wizardCliWorkspaceResult("active", [
        wizardCliTestRow({ id: "a1", appealTitle: "Иван из заявки" }),
      ]),
    );
  });

  it("saves new customer via PATCH and returns detail", async () => {
    const saved = {
      ...DETAIL_FIXTURE_FRESH,
      r: {
        ...DETAIL_FIXTURE_FRESH.r,
        customer: {
          kind: "person" as const,
          title: "Мария",
          members: [{ name: "Мария", main: true, access: "Приглашение по ссылке" }],
        },
      },
    };
    patchRepairProject.mockResolvedValue(saved);
    const onSaved = vi.fn();
    const user = userEvent.setup();
    render(
      <RepairProjectAddCustomerForm
        projectId="fresh-project"
        detail={DETAIL_FIXTURE_FRESH}
        calc={calcStub}
        onSaved={onSaved}
        onCancel={() => {}}
        onSay={() => {}}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Новый заказчик" }));
    const nameInput = screen.getAllByRole("textbox")[0];
    await user.type(nameInput, "Мария");
    await user.click(screen.getByTestId("rt-cust-save"));
    expect(patchRepairProject).toHaveBeenCalledWith(
      "fresh-project",
      expect.objectContaining({
        customer: {
          mode: "new",
          kind: "person",
          title: "Мария",
          members: [{ name: "Мария", main: true }],
        },
      }),
    );
    expect(onSaved).toHaveBeenCalledWith(saved);
  });
});