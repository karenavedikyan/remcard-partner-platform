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
    await user.click(screen.getByTestId("staff-right-orders"));
    expect(screen.getByTestId("staff-right-orders")).toBeChecked();
    expect(screen.getByTestId("staff-right-quotes")).toBeChecked();
    for (const id of ["projects", "projectsAll"] as const) {
      await user.click(screen.getByTestId(`staff-right-${id}`));
      expect(screen.getByTestId(`staff-right-${id}`)).toBeChecked();
    }
    const saved = normalizePermissionFlags(latest);
    expect(saved.canManageOrders).toBe(true);
    expect(saved.canViewQuotes).toBe(true);
    expect(saved.canCreateProjects).toBe(true);
    expect(saved.canViewAllProjects).toBe(true);

    await user.click(screen.getByTestId("staff-right-quotes"));
    expect(screen.getByTestId("staff-right-quotes")).not.toBeChecked();
    expect(screen.getByTestId("staff-right-orders")).not.toBeChecked();
    expect(latest.canViewQuotes).toBe(false);
    expect(latest.canManageOrders).toBe(false);
  });

  it("enabling orders also enables quotes", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <ProfileTeamPermissionMatrix
        value={flagsFromActionIds(["own"])}
        onChange={onChange}
      />,
    );
    await user.click(screen.getByTestId("staff-right-orders"));
    const last = onChange.mock.calls.at(-1)?.[0];
    expect(last.canManageOrders).toBe(true);
    expect(last.canViewQuotes).toBe(true);
  });

  it("hides requests but keeps saved values; orders and quotes are visible", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <ProfileTeamPermissionMatrix
        value={flagsFromActionIds(["orders", "requests", "quotes"])}
        onChange={onChange}
      />,
    );
    expect(screen.queryByTestId("staff-right-requests")).not.toBeInTheDocument();
    expect(screen.getByTestId("staff-right-orders")).toBeChecked();
    expect(screen.getByTestId("staff-right-quotes")).toBeChecked();
    await user.click(screen.getByTestId("staff-right-projects"));
    const last = onChange.mock.calls.at(-1)?.[0];
    expect(last.canManageOrders).toBe(true);
    expect(last.canManageRequests).toBe(true);
    expect(last.canViewQuotes).toBe(true);
  });

  it("shows Новое on fresh rights", () => {
    render(
      <ProfileTeamPermissionMatrix
        value={flagsFromActionIds([])}
        onChange={() => {}}
      />,
    );
    expect(screen.getAllByText("Новое").length).toBe(4);
  });

  it("omits the projects group for store employer but shows orders and quotes", () => {
    render(
      <ProfileTeamPermissionMatrix
        employer="store"
        value={flagsFromActionIds(["own"])}
        onChange={() => {}}
      />,
    );
    expect(screen.queryByText("Проекты")).not.toBeInTheDocument();
    expect(screen.queryByTestId("staff-right-projects")).not.toBeInTheDocument();
    expect(screen.getByTestId("staff-right-quotes")).toBeInTheDocument();
    expect(screen.getByTestId("staff-right-orders")).toBeInTheDocument();
  });

  it("omits orders for specialist employer", () => {
    render(
      <ProfileTeamPermissionMatrix
        employer="specialist"
        value={flagsFromActionIds(["orders", "quotes"])}
        onChange={() => {}}
      />,
    );
    expect(screen.queryByTestId("staff-right-orders")).not.toBeInTheDocument();
    expect(screen.getByTestId("staff-right-quotes")).toBeChecked();
  });
});