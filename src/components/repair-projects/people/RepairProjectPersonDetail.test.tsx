import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { RepairProjectPersonDetail } from "@/components/repair-projects/people/RepairProjectPersonDetail";
import { NAVIGATOR_FIXTURE_APP_B } from "@/lib/repair-projects/detail-fixtures";
import type { RepairProjectPersonRow } from "@/lib/repair-projects/people-types";
import "@/components/repair-projects/repair-projects.global.css";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
    [key: string]: unknown;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const person: RepairProjectPersonRow = {
  key: "me",
  isMe: true,
  name: "Игорь Волков",
  roleLabel: null,
  hasAccount: true,
  load: {
    projects: 1,
    stages: 1,
    active: 1,
    todo: 0,
    done: 0,
    tasks: 2,
    left: 1,
  },
  items: [
    {
      projectId: "pr-1",
      projectName: "Объект",
      projectFinishDate: "2027-03-01",
      projectStagesTotal: 5,
      stageId: "st",
      stageL1Id: "L1-7",
      stageName: "Инженерия",
      status: "active",
      startDate: "2026-12-01",
      finishDate: "2026-12-15",
      tasks: 2,
      tasksDone: 1,
    },
  ],
};

describe("RepairProjectPersonDetail", () => {
  it("groups project routes and links to stage", () => {
    render(
      <RepairProjectPersonDetail
        person={person}
        navigator={NAVIGATOR_FIXTURE_APP_B}
        stageTitle={(id) => id}
      />,
    );
    expect(screen.getByTestId("rt-person-page")).toBeTruthy();
    expect(screen.getAllByTestId("rt-person-route")).toHaveLength(1);
    const stage = screen.getByTestId("rt-person-stage");
    expect(stage).toHaveAttribute("href", "/projects/pr-1/stages/L1-7");
    expect(stage.textContent).toContain("задачи: 1 из 2");
  });
});