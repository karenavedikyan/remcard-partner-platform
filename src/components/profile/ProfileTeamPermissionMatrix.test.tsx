import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ProfileTeamPermissionMatrix } from "./ProfileTeamPermissionMatrix";
import { flagsFromActionIds } from "@/lib/prof-i-permissions";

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
    await user.click(screen.getByTestId("team-perm-cash"));
    expect(onChange).toHaveBeenCalled();
    const last = onChange.mock.calls.at(-1)?.[0];
    expect(last.canPayBonusCash).toBe(true);
    expect(last.canViewWallet).toBe(true);
  });

  it("shows and toggles «Менять филиал у обращений» (canChangeAppealBranch)", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <ProfileTeamPermissionMatrix
        value={flagsFromActionIds(["clients"])}
        onChange={onChange}
      />,
    );
    const row = screen.getByTestId("team-perm-appeal-branch");
    expect(row).not.toBeChecked();
    expect(screen.getByText("Менять филиал у обращений")).toBeInTheDocument();
    await user.click(row);
    expect(onChange).toHaveBeenCalled();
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
    expect(screen.getByTestId("team-perm-appeal-branch")).toBeChecked();
  });
});
