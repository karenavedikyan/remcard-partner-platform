import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { RepairProjectStageSubmitDialog } from "@/components/repair-projects/stage/RepairProjectStageSubmitDialog";
import { DETAIL_FIXTURE_ACTIVE } from "@/lib/repair-projects/detail-fixtures";

describe("RepairProjectStageSubmitDialog", () => {
  it("renders checklist and submits comment", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(true);
    const stage = DETAIL_FIXTURE_ACTIVE.r.stages[0]!;
    render(
      <RepairProjectStageSubmitDialog
        open
        route={DETAIL_FIXTURE_ACTIVE.r}
        stage={stage}
        viewer={DETAIL_FIXTURE_ACTIVE.viewer}
        onClose={() => {}}
        onSubmit={onSubmit}
      />,
    );
    expect(screen.getByTestId("rt-submit-dialog")).toBeInTheDocument();
    await user.type(screen.getByPlaceholderText(/Что сделано/), "Готово");
    await user.click(screen.getByTestId("rt-submit-save"));
    expect(onSubmit).toHaveBeenCalledWith("Готово");
  });
});