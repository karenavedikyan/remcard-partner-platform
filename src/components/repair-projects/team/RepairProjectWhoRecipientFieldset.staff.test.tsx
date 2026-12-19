import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { RepairProjectWhoRecipientFieldset } from "@/components/repair-projects/team/RepairProjectWhoRecipientFieldset";
import "@/components/repair-projects/repair-projects.global.css";

const shared = {
  value: { kind: "link" as const },
  onChange: vi.fn(),
  linkName: "",
  onLinkNameChange: vi.fn(),
  partnerQuery: "",
  onPartnerQueryChange: vi.fn(),
  partnerHits: [],
  partnerPick: null,
  onPartnerPick: vi.fn(),
};

describe("RepairProjectWhoRecipientFieldset staff rows", () => {
  it("lists staff candidates before link option in project-assign", () => {
    render(
      <RepairProjectWhoRecipientFieldset
        variant="project-assign"
        executors={[]}
        staffCandidates={[
          { employeePublicId: "emp-9", name: "Ирина К.", roleLabel: "Сметчик" },
        ]}
        {...shared}
      />,
    );
    expect(screen.getByText("Ирина К.")).toBeTruthy();
    expect(screen.getByText("Сметчик · сотрудник")).toBeTruthy();
    expect(screen.getByTestId("rt-who-link")).toBeTruthy();
  });

  it("fires employee choice on select", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <RepairProjectWhoRecipientFieldset
        variant="project-assign"
        executors={[]}
        staffCandidates={[{ employeePublicId: "emp-9", name: "Ирина К.", roleLabel: null }]}
        {...shared}
        onChange={onChange}
      />,
    );
  await user.click(screen.getAllByTestId("rt-who-employee")[0]!);
    expect(onChange).toHaveBeenCalledWith({ kind: "employee", employeePublicId: "emp-9" });
  });
});