import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { WizardCustomerPicker } from "@/components/repair-projects/wizard/WizardCustomerPicker";
import type { WizardCustomerKind, WizardCustomerMode } from "@/lib/repair-projects/wizard-types";
import "@/components/repair-projects/repair-projects.global.css";

function PickerHarness({ hideMasterHints }: { hideMasterHints?: boolean }) {
  const [custMode, setCustMode] = useState<WizardCustomerMode>("later");
  const [custKind, setCustKind] = useState<WizardCustomerKind>("person");
  const [members, setMembers] = useState([{ name: "", main: true }]);
  return (
    <WizardCustomerPicker
      custMode={custMode}
      custKind={custKind}
      clientAppealId=""
      clients={[{ appealId: "a1", label: "Клиент" }]}
      members={members}
      org=""
      hideMasterHints={hideMasterHints}
      onCustMode={setCustMode}
      onCustKind={setCustKind}
      onClientAppealId={vi.fn()}
      onMembers={setMembers}
      onOrg={vi.fn()}
    />
  );
}

describe("WizardCustomerPicker hideMasterHints", () => {
  it("shows wizard hints on master steps by default", async () => {
    const user = userEvent.setup();
    render(<PickerHarness />);
    expect(screen.getByTestId("rt-cust-hint-later")).toBeTruthy();
    await user.click(screen.getByTestId("rt-cust-mode-new"));
    expect(screen.getByTestId("rt-cust-hint-new")).toBeTruthy();
  });

  it("hides wizard hints on offer draft when hideMasterHints", async () => {
    const user = userEvent.setup();
    render(<PickerHarness hideMasterHints />);
    expect(screen.queryByTestId("rt-cust-hint-later")).toBeNull();
    await user.click(screen.getByTestId("rt-cust-mode-new"));
    expect(screen.queryByTestId("rt-cust-hint-new")).toBeNull();
  });
});