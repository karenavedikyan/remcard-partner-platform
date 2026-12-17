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

let stageSearchParams = new URLSearchParams("tab=tasks");
const replace = vi.fn((href: string) => {
  const q = href.indexOf("?");
  if (q >= 0) stageSearchParams = new URLSearchParams(href.slice(q + 1));
});
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn() }),
  useSearchParams: () => stageSearchParams,
}));

const fetchRepairProjectWizardDraft = vi.fn();
vi.mock("@/lib/repair-projects/draft-api", () => ({
  fetchRepairProjectWizardDraft: (...args: unknown[]) => fetchRepairProjectWizardDraft(...args),
}));

const fetchRepairProjectDetail = vi.fn();
const fetchNavigatorRef = vi.fn();
const fetchRepairProjectStagePurchases = vi.fn();

vi.mock("@/lib/repair-projects/api", async (importOriginal) => {
  const mod = await importOriginal<typeof import("@/lib/repair-projects/api")>();
  return {
    ...mod,
    fetchRepairProjectDetail: (...args: unknown[]) => fetchRepairProjectDetail(...args),
    fetchNavigatorRef: (...args: unknown[]) => fetchNavigatorRef(...args),
    fetchRepairProjectStagePurchases: (...args: unknown[]) =>
      fetchRepairProjectStagePurchases(...args),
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
    stageSearchParams = new URLSearchParams("tab=tasks");
    replace.mockReset();
    replace.mockImplementation((href: string) => {
      const q = href.indexOf("?");
      if (q >= 0) stageSearchParams = new URLSearchParams(href.slice(q + 1));
    });
    fetchRepairProjectDetail.mockReset();
    fetchNavigatorRef.mockReset();
    fetchRepairProjectStagePurchases.mockReset();
    vi.mocked(patchRepairProjectTask).mockReset();
    fetchNavigatorRef.mockResolvedValue(NAVIGATOR_FIXTURE_FOREIGN_STAGE);
  });

  const foreignViewWithStep = () => {
    const navigator = {
      ...NAVIGATOR_FIXTURE_FOREIGN_STAGE,
      stages: [
        {
          ...NAVIGATOR_FIXTURE_FOREIGN_STAGE.stages[0]!,
          works: [{ id: "plaster", name: "Штукатурка", calc: [] }],
          steps: [{ id: "L2-pl", title: "Подготовка поверхности", duration: "1" }],
        },
      ],
    };
    const stage = {
      ...DETAIL_FIXTURE_FOREIGN_VIEW.r.stages[0]!,
      tasks: DETAIL_FIXTURE_FOREIGN_VIEW.r.stages[0]!.tasks.map((t, i) =>
        i === 0 ? { ...t, stepId: "L2-pl", nestedSubStageId: null } : t,
      ),
    };
    fetchNavigatorRef.mockResolvedValue(navigator);
    fetchRepairProjectDetail.mockResolvedValue({
      ...DETAIL_FIXTURE_FOREIGN_VIEW,
      r: { ...DETAIL_FIXTURE_FOREIGN_VIEW.r, stages: [stage] },
    });
    return navigator;
  };

  it("view mode: hides step photo add inside rt-viewonly on tasks tab", async () => {
    const user = userEvent.setup();
    foreignViewWithStep();
    render(
      <RepairProjectStageWorkspace
        projectId={DETAIL_FIXTURE_FOREIGN_VIEW.r.id}
        stageL1Id="L1-8"
      />,
    );
    await screen.findByTestId("rt-stage-workspace");
    await user.click(screen.getByText("Подготовка поверхности"));
    expect(screen.getByTestId("rt-viewonly")).toBeInTheDocument();
    expect(screen.queryByTestId("rt-step-photo-add")).not.toBeInTheDocument();
  });

  it("view mode: hides purchase actions inside rt-viewonly on buy tab", async () => {
    stageSearchParams = new URLSearchParams("tab=buy");
    foreignViewWithStep();
    fetchRepairProjectStagePurchases.mockResolvedValue({
      purchases: {
        items: [],
        summary: { total: 0, bought: 0, todo: 0, calcMaterialSum: 0 },
        locked: false,
        memo: [{ id: "memo-1", name: "Мешки", unit: "шт", hint: null, inList: false }],
      },
      materialRequest: null,
    });
    render(
      <RepairProjectStageWorkspace
        projectId={DETAIL_FIXTURE_FOREIGN_VIEW.r.id}
        stageL1Id="L1-8"
      />,
    );
    await screen.findByTestId("rt-stage-workspace");
    await waitFor(() => expect(fetchRepairProjectStagePurchases).toHaveBeenCalled());
    expect(screen.getByTestId("rt-viewonly")).toBeInTheDocument();
    expect(screen.queryByTestId("rt-buy-memo-add")).not.toBeInTheDocument();
    expect(screen.queryByTestId("rt-buy-catalog")).not.toBeInTheDocument();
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