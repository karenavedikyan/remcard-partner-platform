import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { RepairProjectStageSubmitDialog } from "@/components/repair-projects/stage/RepairProjectStageSubmitDialog";
import { DETAIL_FIXTURE_ACTIVE } from "@/lib/repair-projects/detail-fixtures";

describe("RepairProjectStageSubmitDialog", () => {
  it("renders checklist and submits comment", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onSubmit = vi.fn().mockResolvedValue({ ok: true as const });
    const stage = DETAIL_FIXTURE_ACTIVE.r.stages[0]!;
    render(
      <RepairProjectStageSubmitDialog
        open
        route={DETAIL_FIXTURE_ACTIVE.r}
        stage={stage}
        viewer={DETAIL_FIXTURE_ACTIVE.viewer}
        onClose={onClose}
        onSubmit={onSubmit}
      />,
    );
    expect(screen.getByTestId("rt-submit-dialog")).toBeInTheDocument();
    await user.type(screen.getByPlaceholderText(/Что сделано/), "Готово");
    await user.click(screen.getByTestId("rt-submit-save"));
    expect(onSubmit).toHaveBeenCalledWith("Готово");
    expect(onClose).toHaveBeenCalled();
  });

  it("shows API error and keeps dialog open", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onSubmit = vi.fn().mockResolvedValue({
      ok: false as const,
      error: "На этапе 3 незакрытых задач — подтвердите сдачу",
    });
    const stage = {
      ...DETAIL_FIXTURE_ACTIVE.r.stages[0]!,
      tasks: [
        ...DETAIL_FIXTURE_ACTIVE.r.stages[0]!.tasks,
        {
          id: "open-1",
          title: "Не сделано",
          done: false,
          skipped: false,
          responsibleMemberId: null,
          dueDate: null,
          workId: null,
          sum: null,
          note: null,
          stepId: null,
          nestedSubStageId: null,
        },
      ],
    };
    render(
      <RepairProjectStageSubmitDialog
        open
        route={DETAIL_FIXTURE_ACTIVE.r}
        stage={stage}
        viewer={DETAIL_FIXTURE_ACTIVE.viewer}
        onClose={onClose}
        onSubmit={onSubmit}
      />,
    );
    await user.click(screen.getByTestId("rt-submit-save"));
    expect(screen.getByTestId("rt-submit-error")).toHaveTextContent("незакрытых задач");
    expect(onClose).not.toHaveBeenCalled();
  });
});