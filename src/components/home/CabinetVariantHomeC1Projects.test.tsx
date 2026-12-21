import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CABINET_VARIANTS } from "@/lib/cabinet-variants";
import type { RepairProjectListResponse } from "@/lib/repair-projects/types";
import { CabinetVariantHomeC1Projects } from "./CabinetVariantHomeC1Projects";

vi.mock("@/lib/repair-projects/api", () => ({
  fetchRepairProjects: vi.fn(),
  fetchRepairProjectsTasksBoard: vi.fn(),
}));

const { fetchRepairProjects, fetchRepairProjectsTasksBoard } = await import(
  "@/lib/repair-projects/api"
);

const variant = CABINET_VARIANTS.c1;

function listFixture(): RepairProjectListResponse {
  return {
    projects: [
      {
        id: "pr-1",
        name: "Квартира на Северной",
        state: "active",
        scope: "whole",
        viewerRole: "lead",
        roleLabel: "Веду весь проект",
        leadName: null,
        customerTitle: "Ивановы",
        currentStage: { id: "s1", name: "Черновая", index: 2, total: 8 },
        progress: 24,
        total: 900_000,
        totalKind: "calcs",
        estimateRange: null,
        finishDate: null,
        finishLabel: null,
        doneAt: null,
        myMoves: 1,
        plan: 0,
        spent: 0,
      },
    ],
    counts: { all: 1, action: 1, active: 1, done: 0, archive: 0, trash: 0 },
  };
}

describe("CabinetVariantHomeC1Projects", () => {
  beforeEach(() => {
    cleanup();
    vi.mocked(fetchRepairProjects).mockReset();
    vi.mocked(fetchRepairProjectsTasksBoard).mockReset();
  });

  it("shows today block and up to three projects", async () => {
    vi.mocked(fetchRepairProjects).mockResolvedValue(listFixture());
    vi.mocked(fetchRepairProjectsTasksBoard).mockResolvedValue({
      scope: "mine",
      summary: { open: 1 },
      myTasksCount: 1,
      groups: [
        {
          projectId: "pr-1",
          projectName: "Квартира на Северной",
          openCount: 1,
          tasks: [
            {
              taskId: "t1",
              title: "Согласовать смету",
              projectId: "pr-1",
              projectName: "Квартира на Северной",
              stageId: "st1",
              stageName: "Черновая",
              stageL1Id: "L1-0",
              stepLabel: null,
              due: "2026-01-01",
              overdue: true,
              who: null,
              whoMemberId: null,
              done: false,
              skipped: false,
            },
          ],
        },
      ],
    });

    render(<CabinetVariantHomeC1Projects variant={variant} />);

    await waitFor(() => {
      expect(screen.getByTestId("cabinet-variant-home-today")).toBeInTheDocument();
    });
    expect(screen.getByRole("heading", { name: "Сегодня" })).toBeInTheDocument();
    expect(screen.getByText("Согласовать смету")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Мои проекты" })).toBeInTheDocument();
    expect(screen.getByTestId("cabinet-variant-home-all-projects")).toHaveAttribute(
      "href",
      "/projects",
    );
    expect(screen.getAllByTestId("cabinet-variant-home-project-card")).toHaveLength(1);
  });

  it("hides today when there are no upcoming tasks", async () => {
    vi.mocked(fetchRepairProjects).mockResolvedValue(listFixture());
    vi.mocked(fetchRepairProjectsTasksBoard).mockResolvedValue({
      scope: "mine",
      summary: { open: 0 },
      myTasksCount: 0,
      groups: [],
    });

    render(<CabinetVariantHomeC1Projects variant={variant} />);

    await waitFor(() => {
      expect(screen.getByTestId("cabinet-variant-home-projects")).toBeInTheDocument();
    });
    expect(screen.queryByTestId("cabinet-variant-home-today")).not.toBeInTheDocument();
  });
});