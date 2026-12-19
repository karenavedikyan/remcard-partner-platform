import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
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

const fetchRepairProjectStaffList = vi.fn();

vi.mock("@/lib/repair-projects/api", async (importOriginal) => {
  const orig = await importOriginal<typeof import("@/lib/repair-projects/api")>();
  return {
    ...orig,
    fetchRepairProjectStaffList: () => fetchRepairProjectStaffList(),
  };
});

describe("RepairProjectAssignDialog", () => {
  beforeEach(() => {
    fetchRepairProjectStaffList.mockReset();
    fetchRepairProjectStaffList.mockResolvedValue({
      staff: [{ employeePublicId: "emp-1", name: "Сотрудник А.", roleLabel: "Прораб" }],
    });
  });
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

  it("defaults sees unchecked for external link master", async () => {
    const user = userEvent.setup();
    render(<RepairProjectAssignDialog {...baseProps} executors={[]} />);
    await user.click(screen.getByTestId("rt-who-link"));
    const boxes = screen.getAllByRole("checkbox", { name: /Заказчик|Сумма/ });
    expect(boxes[0]).not.toBeChecked();
    expect(boxes[1]).not.toBeChecked();
  });

  it("defaults sees from member row when switching who before manual edit", async () => {
    const user = userEvent.setup();
    const petr = {
      ...linkExecutor,
      id: "mem-in",
      access: "in_remcard" as const,
      name: "Пётр",
      sees: { customer: true, amount: false },
    };
    const anna = {
      ...linkExecutor,
      id: "mem-anna",
      access: "in_remcard" as const,
      name: "Анна",
      sees: { customer: false, amount: true },
    };
    render(
      <RepairProjectAssignDialog
        {...baseProps}
        executors={[petr, anna]}
      />,
    );
    await user.click(screen.getByText("Пётр"));
    let boxes = screen.getAllByRole("checkbox", { name: /Заказчик|Сумма/ });
    expect(boxes[0]).toBeChecked();
    expect(boxes[1]).not.toBeChecked();
    await user.click(screen.getByText("Анна"));
    boxes = screen.getAllByRole("checkbox", { name: /Заказчик|Сумма/ });
    expect(boxes[0]).not.toBeChecked();
    expect(boxes[1]).toBeChecked();
    await user.click(boxes[0]!);
    await user.click(screen.getByText("Пётр"));
    boxes = screen.getAllByRole("checkbox", { name: /Заказчик|Сумма/ });
    expect(boxes[0]).toBeChecked();
    expect(boxes[1]).toBeChecked();
  });

  it("sends sees in assign body for link master", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue({ ok: true as const, sayMessage: "ok" });
    render(<RepairProjectAssignDialog {...baseProps} executors={[]} onSubmit={onSubmit} />);
    await user.click(screen.getByTestId("rt-who-link"));
    await user.type(screen.getByLabelText("Имя мастера"), "Новый");
    await user.click(screen.getByTestId("rt-assign-save"));
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        sees: { customer: false, amount: false },
        linkMaster: { displayName: "Новый" },
      }),
    );
  });

  it("refetches staff list each time dialog opens", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <RepairProjectAssignDialog {...baseProps} open={false} executors={[]} />,
    );
    expect(fetchRepairProjectStaffList).not.toHaveBeenCalled();

    rerender(<RepairProjectAssignDialog {...baseProps} open executors={[]} />);
    await waitFor(() => expect(fetchRepairProjectStaffList).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.getByText("Сотрудник А.")).toBeTruthy());

    rerender(<RepairProjectAssignDialog {...baseProps} open={false} executors={[]} />);
    fetchRepairProjectStaffList.mockResolvedValue({
      staff: [{ employeePublicId: "emp-2", name: "Второй сотрудник", roleLabel: null }],
    });
    rerender(<RepairProjectAssignDialog {...baseProps} open executors={[]} />);
    await waitFor(() => expect(fetchRepairProjectStaffList).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.getByText("Второй сотрудник")).toBeTruthy());
  });

  it("submits employeePublicId when staff is selected", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue({ ok: true as const, sayMessage: "ok" });
    render(<RepairProjectAssignDialog {...baseProps} executors={[]} onSubmit={onSubmit} />);
    const employeeRow = await waitFor(() => screen.getAllByTestId("rt-who-employee")[0]!);
    await user.click(employeeRow);
    await user.click(screen.getByTestId("rt-assign-save"));
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        employeePublicId: "emp-1",
        sees: { customer: true, amount: true },
      }),
    );
  });

  it("labels isStaff executor with role and сотрудник", () => {
    render(
      <RepairProjectAssignDialog
        {...baseProps}
        executors={[
          {
            ...linkExecutor,
            id: "mem-staff",
            access: "in_remcard",
            isStaff: true,
            name: "Мария",
            roleLabel: "Менеджер",
          },
        ]}
      />,
    );
    expect(screen.getByText(/Менеджер · сотрудник/)).toBeInTheDocument();
  });

  it("accepts due date from keyboard input event", () => {
    render(<RepairProjectAssignDialog {...baseProps} />);
    const due = screen.getByLabelText("Срок") as HTMLInputElement;
    fireEvent.input(due, { target: { value: "2026-12-15" } });
    expect(due.value).toBe("2026-12-15");
  });
});