import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { ProfileTeamPermissionMatrix } from "./ProfileTeamPermissionMatrix";
import { flagsFromActionIds, normalizePermissionFlags } from "@/lib/prof-i-permissions";

describe("ProfileTeamPermissionMatrix", () => {
  it("adds ledger when cash is enabled", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <ProfileTeamPermissionMatrix
        value={flagsFromActionIds(["own"])}
        onChange={onChange}
      />,
    );
    await user.click(screen.getByTestId("staff-right-cash"));
    const last = onChange.mock.calls.at(-1)?.[0];
    expect(last.canPayBonusCash).toBe(true);
    expect(last.canViewWallet).toBe(true);
  });

  it("shows and toggles appeal-branch (canChangeAppealBranch)", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <ProfileTeamPermissionMatrix
        value={flagsFromActionIds(["clients"])}
        onChange={onChange}
      />,
    );
    const row = screen.getByTestId("staff-right-appeal-branch");
    expect(row).not.toBeChecked();
    await user.click(row);
    const last = onChange.mock.calls.at(-1)?.[0];
    expect(last.canChangeAppealBranch).toBe(true);
    expect(last.canManageLeads).toBe(true);
  });

  it("reads saved canChangeAppealBranch as checked", () => {
    render(
      <ProfileTeamPermissionMatrix
        value={flagsFromActionIds(["appeal-branch"])}
        onChange={() => {}}
      />,
    );
    expect(screen.getByTestId("staff-right-appeal-branch")).toBeChecked();
  });

  it("toggles new rights on and off and preserves flags in value", async () => {
    const user = userEvent.setup();
    let latest = flagsFromActionIds(["own"]);
    function Harness() {
      const [value, setValue] = useState(() => flagsFromActionIds(["own"]));
      return (
        <ProfileTeamPermissionMatrix
          value={value}
          onChange={(next) => {
            latest = next;
            setValue(next);
          }}
        />
      );
    }
    render(<Harness />);
    for (const id of ["quotes", "projects", "projectsAll"] as const) {
      await user.click(screen.getByTestId(`staff-right-${id}`));
      expect(screen.getByTestId(`staff-right-${id}`)).toBeChecked();
    }
    const saved = normalizePermissionFlags(latest);
    expect(saved.canViewQuotes).toBe(true);
    expect(saved.canCreateProjects).toBe(true);
    expect(saved.canViewAllProjects).toBe(true);

    await user.click(screen.getByTestId("staff-right-quotes"));
    expect(screen.getByTestId("staff-right-quotes")).not.toBeChecked();
    expect(latest.canViewQuotes).toBe(false);
  });

  it("hides orders and requests but keeps their saved values", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <ProfileTeamPermissionMatrix
        value={flagsFromActionIds(["orders", "requests"])}
        onChange={onChange}
      />,
    );
    expect(screen.queryByTestId("staff-right-orders")).not.toBeInTheDocument();
    expect(screen.queryByTestId("staff-right-requests")).not.toBeInTheDocument();
    await user.click(screen.getByTestId("staff-right-projects"));
    const last = onChange.mock.calls.at(-1)?.[0];
    expect(last.canManageOrders).toBe(true);
    expect(last.canManageRequests).toBe(true);
  });

  it("shows Новое on fresh rights", () => {
    render(
      <ProfileTeamPermissionMatrix
        value={flagsFromActionIds([])}
        onChange={() => {}}
      />,
    );
    expect(screen.getAllByText("Новое").length).toBe(3);
  });

  it("omits the projects group for store employer", () => {
    render(
      <ProfileTeamPermissionMatrix
        employer="store"
        value={flagsFromActionIds(["own"])}
        onChange={() => {}}
      />,
    );
    expect(screen.queryByText("Проекты")).not.toBeInTheDocument();
    expect(screen.queryByTestId("staff-right-projects")).not.toBeInTheDocument();
    expect(screen.queryByTestId("staff-right-quotes")).not.toBeInTheDocument();
  });
});