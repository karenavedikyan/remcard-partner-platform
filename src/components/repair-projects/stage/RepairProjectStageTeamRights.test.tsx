import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { RepairProjectStageWorkspace } from "@/components/repair-projects/stage/RepairProjectStageWorkspace";
import {
  DETAIL_FIXTURE_FOREIGN_EDIT,
  DETAIL_FIXTURE_FOREIGN_HIDDEN,
  DETAIL_FIXTURE_FOREIGN_VIEW,
  DETAIL_FIXTURE_OWN_SHARED,
  NAVIGATOR_FIXTURE_FOREIGN_STAGE,
  NAVIGATOR_FIXTURE_ROUTE_MAP,
} from "@/lib/repair-projects/detail-fixtures";
import { patchRepairProjectTask } from "@/lib/repair-projects/api";
import "@/components/repair-projects/repair-projects.global.css";

const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn() }),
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

describe("RepairProjectStageWorkspace team stage rights", () => {
  beforeEach(() => {
    window.scrollTo = vi.fn() as typeof window.scrollTo;
    replace.mockReset();
    fetchRepairProjectDetail.mockReset();
    fetchNavigatorRef.mockReset();
    vi.mocked(patchRepairProjectTask).mockReset();
    fetchNavigatorRef.mockResolvedValue(NAVIGATOR_FIXTURE_FOREIGN_STAGE);
  });

  it("view mode: band, blocked interaction message, no patch on task click", async () => {
    const user = userEvent.setup();
    fetchRepairProjectDetail.mockResolvedValue(DETAIL_FIXTURE_FOREIGN_VIEW);
    render(
      <RepairProjectStageWorkspace
        projectId={DETAIL_FIXTURE_FOREIGN_VIEW.r.id}
        stageL1Id="L1-8"
      />,
    );
    await screen.findByTestId("rt-stage-workspace");
    expect(screen.getByTestId("rt-stage-foreign")).toHaveClass("is-view");
    expect(screen.getByText(/Только просмотр/)).toBeInTheDocument();
    expect(screen.getByTestId("rt-viewonly")).toBeInTheDocument();
    await user.click(screen.getAllByTestId("rt-task-open")[0]!);
    expect(patchRepairProjectTask).not.toHaveBeenCalled();
    await waitFor(() => {
      expect(
        screen.getByText(
          "Этап только для просмотра. Менять его можно после включения в настройках проекта.",
        ),
      ).toBeInTheDocument();
    });
    await user.click(screen.getByTestId("rt-stage-tab-photos"));
    expect(replace).toHaveBeenCalled();
  });

  it("edit mode: band is-edit and patch shows executor notice", async () => {
    const user = userEvent.setup();
    fetchRepairProjectDetail.mockResolvedValue(DETAIL_FIXTURE_FOREIGN_EDIT);
    vi.mocked(patchRepairProjectTask).mockResolvedValue(DETAIL_FIXTURE_FOREIGN_EDIT);
    render(
      <RepairProjectStageWorkspace
        projectId={DETAIL_FIXTURE_FOREIGN_EDIT.r.id}
        stageL1Id="L1-8"
      />,
    );
    await screen.findByTestId("rt-stage-workspace");
    expect(screen.getByTestId("rt-stage-foreign")).toHaveClass("is-edit");
    expect(screen.queryByTestId("rt-viewonly")).not.toBeInTheDocument();
    const checkbox = screen.getAllByRole("checkbox").find((el) => !el.hasAttribute("checked"))!;
    await user.click(checkbox!);
    await waitFor(() => expect(patchRepairProjectTask).toHaveBeenCalled());
    await waitFor(() => {
      expect(screen.getByText(/получит уведомление: вы изменили этап/)).toBeInTheDocument();
    });
  });

  it("own stage layout unchanged without foreign band", async () => {
    fetchNavigatorRef.mockResolvedValue(NAVIGATOR_FIXTURE_ROUTE_MAP);
    fetchRepairProjectDetail.mockResolvedValue({
      ...DETAIL_FIXTURE_FOREIGN_VIEW,
      r: {
        ...DETAIL_FIXTURE_FOREIGN_VIEW.r,
        id: "pr-own-stage",
        stages: [
          {
            ...DETAIL_FIXTURE_OWN_SHARED.r.stages.find((s) => s.stageL1Id === "L1-0")!,
          },
        ],
      },
    });
    render(
      <RepairProjectStageWorkspace projectId="pr-own-stage" stageL1Id="L1-0" />,
    );
    await screen.findByTestId("rt-stage-workspace");
    expect(screen.queryByTestId("rt-stage-foreign")).not.toBeInTheDocument();
    expect(screen.queryByTestId("rt-viewonly")).not.toBeInTheDocument();
  });

  it("hidden mode: only head, no tabs", async () => {
    fetchRepairProjectDetail.mockResolvedValue(DETAIL_FIXTURE_FOREIGN_HIDDEN);
    render(
      <RepairProjectStageWorkspace
        projectId={DETAIL_FIXTURE_FOREIGN_HIDDEN.r.id}
        stageL1Id="L1-8"
      />,
    );
    await screen.findByTestId("rt-stage-workspace");
    expect(screen.getByTestId("rt-stage-foreign")).toHaveClass("is-hidden");
    expect(screen.queryByTestId("rt-stage-tab-tasks")).not.toBeInTheDocument();
    expect(screen.getByTestId("rt-stage-done")).toBeInTheDocument();
  });
});