import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { RepairProjectStageWorkspace } from "@/components/repair-projects/stage/RepairProjectStageWorkspace";
import {
  DETAIL_FIXTURE_APP_B,
  DETAIL_FIXTURE_STAGE_TASKS,
  NAVIGATOR_FIXTURE_APP_B,
  NAVIGATOR_FIXTURE_STAGE_TASKS,
} from "@/lib/repair-projects/detail-fixtures";
import { RemcardApiError } from "@/lib/api-client";
import "@/components/repair-projects/repair-projects.global.css";

const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  useSearchParams: () => new URLSearchParams("tab=tasks"),
}));

const fetchRepairProjectWizardDraft = vi.fn();

vi.mock("@/lib/repair-projects/draft-api", () => ({
  fetchRepairProjectWizardDraft: (...args: unknown[]) => fetchRepairProjectWizardDraft(...args),
}));

const fetchRepairProjectDetail = vi.fn();
const fetchNavigatorRef = vi.fn();

vi.mock("@/lib/repair-projects/api", async (importOriginal) => {
  const mod = await importOriginal<typeof import("@/lib/repair-projects/api")>();
  return {
    ...mod,
    fetchRepairProjectDetail: (...args: unknown[]) => fetchRepairProjectDetail(...args),
    fetchNavigatorRef: (...args: unknown[]) => fetchNavigatorRef(...args),
    patchRepairProjectTask: vi.fn(),
    postRepairProjectTask: vi.fn(),
    deleteRepairProjectTask: vi.fn(),
    postRepairProjectSub: vi.fn(),
    patchRepairProjectStage: vi.fn(),
    postRepairProjectTasksBulk: vi.fn(),
  };
});

describe("RepairProjectStageWorkspace", () => {
  beforeEach(() => {
    window.scrollTo = vi.fn() as typeof window.scrollTo;
    replace.mockReset();
    fetchRepairProjectWizardDraft.mockReset();
    fetchRepairProjectDetail.mockReset();
    fetchNavigatorRef.mockReset();
    fetchRepairProjectDetail.mockResolvedValue(DETAIL_FIXTURE_STAGE_TASKS);
    fetchNavigatorRef.mockResolvedValue(NAVIGATOR_FIXTURE_STAGE_TASKS);
  });

  it("renders APP_B engineering stage with navigator L2 steps, not only own tasks", async () => {
    fetchRepairProjectDetail.mockResolvedValue(DETAIL_FIXTURE_APP_B);
    fetchNavigatorRef.mockResolvedValue(NAVIGATOR_FIXTURE_APP_B);
    render(
      <RepairProjectStageWorkspace projectId={DETAIL_FIXTURE_APP_B.r.id} stageL1Id="L1-7" />,
    );
    await screen.findByTestId("rt-stage-workspace");
    expect(screen.getByText(/Электромонтаж \(скрытый\)/)).toBeInTheDocument();
    expect(screen.getByText(/Слаботочка/)).toBeInTheDocument();
    expect(screen.getByTestId("rt-step-own")).toHaveTextContent(/Свои задачи ·/);
  });

  it("keeps nested subs expanded by default", async () => {
    fetchRepairProjectDetail.mockResolvedValue(DETAIL_FIXTURE_APP_B);
    fetchNavigatorRef.mockResolvedValue(NAVIGATOR_FIXTURE_APP_B);
    render(
      <RepairProjectStageWorkspace projectId={DETAIL_FIXTURE_APP_B.r.id} stageL1Id="L1-7" />,
    );
    await screen.findByTestId("rt-stage-workspace");
    const nested = screen.getAllByTestId("rt-sub")[0];
    expect(nested).toHaveAttribute("open");
  });

  it("does not render rt-icon-missing on stage tasks UI", async () => {
    const { container } = render(
      <RepairProjectStageWorkspace
        projectId={DETAIL_FIXTURE_STAGE_TASKS.r.id}
        stageL1Id="L1-0"
      />,
    );
    await screen.findByTestId("rt-stage-workspace");
    expect(container.querySelector(".rt-icon-missing")).toBeNull();
  });

  it("renders stage tasks from fixtures with grouping", async () => {
    render(
      <RepairProjectStageWorkspace
        projectId={DETAIL_FIXTURE_STAGE_TASKS.r.id}
        stageL1Id="L1-0"
      />,
    );
    expect(await screen.findByTestId("rt-stage-workspace")).toBeInTheDocument();
    expect(screen.getAllByTestId("rt-step").length).toBeGreaterThan(0);
    expect(screen.getByTestId("rt-step-own")).toBeInTheDocument();
    expect(screen.getByTestId("rt-step-own")).toHaveTextContent(/Свои задачи ·/);
    expect(screen.queryByRole("group", { name: /Свои задачи/ })).not.toBeInTheDocument();
    expect(screen.getAllByTestId("rt-task-open").length).toBeGreaterThan(0);
    expect(screen.getByTestId("rt-tasks-head")).toHaveTextContent(/2 подэтапа · 1 из 5/);
    expect(screen.getByTestId("rt-tasks-footer-hint")).toHaveTextContent(/срок и сумму/);
    expect(screen.getByTestId("rt-tasks-footer-hint")).not.toHaveTextContent(/ответственного/i);
  });

  it("is read-only when viewer is not lead", async () => {
    fetchRepairProjectDetail.mockResolvedValue({
      ...DETAIL_FIXTURE_STAGE_TASKS,
      viewer: { ...DETAIL_FIXTURE_STAGE_TASKS.viewer, isLead: false },
    });
    render(
      <RepairProjectStageWorkspace
        projectId={DETAIL_FIXTURE_STAGE_TASKS.r.id}
        stageL1Id="L1-0"
      />,
    );
    await screen.findByTestId("rt-stage-workspace");
    const checkbox = screen.getByRole("checkbox", { name: /Осмотреть вводы/ });
    expect(checkbox).toBeDisabled();
    expect(screen.queryByTestId("rt-stage-start")).not.toBeInTheDocument();
  });

  it("allows toggling task when lead", async () => {
    const user = userEvent.setup();
    const { patchRepairProjectTask } = await import("@/lib/repair-projects/api");
    const patchMock = vi.mocked(patchRepairProjectTask);
    patchMock.mockResolvedValue(DETAIL_FIXTURE_STAGE_TASKS);

    render(
      <RepairProjectStageWorkspace
        projectId={DETAIL_FIXTURE_STAGE_TASKS.r.id}
        stageL1Id="L1-0"
      />,
    );
    await screen.findAllByTestId("rt-task-row");
    const checkbox = screen.getByRole("checkbox", { name: /Выполнено: Осмотреть вводы/ });
    await user.click(checkbox);
    await waitFor(() => expect(patchMock).toHaveBeenCalled());
  });

  it("does not show success when patch task fails", async () => {
    const user = userEvent.setup();
    const { patchRepairProjectTask } = await import("@/lib/repair-projects/api");
    const patchMock = vi.mocked(patchRepairProjectTask);
    patchMock.mockRejectedValue(new RemcardApiError(500, "Сервер недоступен"));

    render(
      <RepairProjectStageWorkspace
        projectId={DETAIL_FIXTURE_STAGE_TASKS.r.id}
        stageL1Id="L1-0"
      />,
    );
    await screen.findAllByTestId("rt-task-row");
    const checkbox = screen.getByRole("checkbox", { name: /Выполнено: Осмотреть вводы/ });
    await user.click(checkbox);
    await waitFor(() => expect(patchMock).toHaveBeenCalled());
    await waitFor(() => expect(screen.getByText("Сервер недоступен")).toBeInTheDocument());
    expect(screen.queryByText("План по задаче сохранён.")).not.toBeInTheDocument();
  });

  it("does not GET drafts/:id when loading a regular project stage", async () => {
    render(
      <RepairProjectStageWorkspace
        projectId={DETAIL_FIXTURE_STAGE_TASKS.r.id}
        stageL1Id="L1-0"
      />,
    );
    await screen.findAllByTestId("rt-task-row");
    expect(fetchRepairProjectWizardDraft).not.toHaveBeenCalled();
  });
});