import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { RepairProjectAssignDialog } from "@/components/repair-projects/team/RepairProjectAssignDialog";
import {
  ASSIGN_LINK_MASTER_DUPLICATE_MESSAGE,
  WORKER_LINK_AFTER_ASSIGN_BANNER,
} from "@/lib/repair-projects/worker-link-flow";
import { DETAIL_FIXTURE_ACTIVE, NAVIGATOR_FIXTURE_STAGE_TASKS } from "@/lib/repair-projects/detail-fixtures";
import type { RepairProjectTeamMemberRow } from "@/lib/repair-projects/team-types";

const stage = DETAIL_FIXTURE_ACTIVE.r.stages[0]!;

const linkExecutor: RepairProjectTeamMemberRow = {
  id: "mem-link",
  userId: null,
  role: "executor",
  status: "active",
  name: "Кристина",
  roleLabel: "Плиточник",
  scopeLabel: "Весь объект",
  scopeStageL1Ids: ["L1-0"],
  access: "by_link",
  accessLabel: "По ссылке",
};

const baseProps = {
  open: true,
  title: "Поручить: Диагностика",
  stage,
  stageL1Id: "L1-0",
  navigator: NAVIGATOR_FIXTURE_STAGE_TASKS,
  executors: [linkExecutor],
  viewerMemberId: DETAIL_FIXTURE_ACTIVE.viewer.memberId,
  memberName: () => "исполнитель",
  onClose: vi.fn(),
  onSubmit: vi.fn(),
};

describe("RepairProjectAssignDialog", () => {
  it("shows duplicate link-master error inside dialog", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onSubmit = vi.fn().mockResolvedValue({ ok: false as const, linkDuplicate: true });
    render(
      <RepairProjectAssignDialog
        {...baseProps}
        onClose={onClose}
        onSubmit={onSubmit}
        executors={[]}
      />,
    );

    await user.click(screen.getByTestId("rt-who-link"));
    const nameInput = screen.getByLabelText("Имя мастера");
    await user.type(nameInput, "Кристина");
    await user.click(screen.getByTestId("rt-assign-save"));

    expect(screen.getByRole("alert", { name: undefined })).toHaveAttribute("data-rt-link-err");
    expect(screen.getByText(ASSIGN_LINK_MASTER_DUPLICATE_MESSAGE)).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
    expect(nameInput).toHaveFocus();
  });

  it("calls onAssigned with worker link target after success", async () => {
    const user = userEvent.setup();
    const onAssigned = vi.fn();
    const onSubmit = vi.fn().mockResolvedValue({
      ok: true as const,
      sayMessage: WORKER_LINK_AFTER_ASSIGN_BANNER,
      workerLinkTarget: { memberId: "mem-link", memberName: "Кристина" },
    });
    render(
      <RepairProjectAssignDialog
        {...baseProps}
        executors={[]}
        onSubmit={onSubmit}
        onAssigned={onAssigned}
      />,
    );

    await user.click(screen.getByTestId("rt-who-link"));
    await user.type(screen.getByLabelText("Имя мастера"), "Кристина");
    await user.click(screen.getByTestId("rt-assign-save"));

    expect(onAssigned).toHaveBeenCalledWith({
      ok: true,
      sayMessage: WORKER_LINK_AFTER_ASSIGN_BANNER,
      workerLinkTarget: { memberId: "mem-link", memberName: "Кристина" },
    });
  });

  it("renders rt-worker-link for by_link executors", async () => {
    const user = userEvent.setup();
    const onWorkerLink = vi.fn();
    render(<RepairProjectAssignDialog {...baseProps} onWorkerLink={onWorkerLink} />);

    const btn = screen.getByTestId("rt-worker-link");
    await user.click(btn);
    expect(onWorkerLink).toHaveBeenCalledWith("mem-link");
  });

  it("accepts due date from keyboard input event", () => {
    render(<RepairProjectAssignDialog {...baseProps} />);
    const due = screen.getByLabelText("Срок") as HTMLInputElement;
    fireEvent.input(due, { target: { value: "2026-12-15" } });
    expect(due.value).toBe("2026-12-15");
  });
});