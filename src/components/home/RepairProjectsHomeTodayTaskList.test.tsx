import "@testing-library/jest-dom/vitest";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { RepairProjectTaskBoardRow } from "@/lib/repair-projects/team-types";
import { RepairProjectsHomeTodayTaskList } from "./RepairProjectsHomeTodayTaskList";

const task: RepairProjectTaskBoardRow = {
  taskId: "t1",
  title: "Согласовать этап",
  projectId: "pr-1",
  projectName: "Квартира на Северной",
  stageId: "st1",
  stageName: "Черновая",
  stageL1Id: "L1-0",
  stepLabel: null,
  due: "2026-01-01",
  overdue: false,
  who: null,
  whoMemberId: null,
  done: false,
  skipped: false,
};

describe("RepairProjectsHomeTodayTaskList", () => {
  it("renders task row svg and not rt-icon-missing", () => {
    const { container } = render(
      <RepairProjectsHomeTodayTaskList
        tasks={[task]}
        heading="Сегодня"
        headingId="test-today"
        sectionTestId="test-today-section"
      />,
    );
    const action = container.querySelector(".rt-action");
    expect(action?.querySelector("svg")).toBeTruthy();
    expect(action?.querySelector(".rt-icon-missing")).toBeFalsy();
  });
});