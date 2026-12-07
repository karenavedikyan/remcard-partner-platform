import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { RtDeferredInput } from "@/components/repair-projects/RtDeferredInput";

function Harness() {
  const [external, setExternal] = useState("12");
  return (
    <RtDeferredInput
      inputKey="stage-1"
      value={external}
      aria-label="sum"
      onValueChange={setExternal}
    />
  );
}

describe("RtDeferredInput", () => {
  it("keeps typed digits when external value updates during focus", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const input = screen.getByLabelText("sum");
    await user.click(input);
    await user.type(input, "34");
    expect(input).toHaveValue("1234");
    expect(document.activeElement).toBe(input);
  });
});