import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RepairProjectPersonRowCard } from "@/components/repair-projects/people/RepairProjectPersonRow";
import type { RepairProjectPersonRow } from "@/lib/repair-projects/people-types";
import "@/components/repair-projects/repair-projects.global.css";

const person: RepairProjectPersonRow = {
  key: "exec-1",
  isMe: false,
  isStaff: false,
  name: "Алексей Смирнов",
  roleLabel: "электрик",
  hasAccount: true,
  load: {
    projects: 2,
    stages: 2,
    active: 1,
    todo: 1,
    done: 0,
    tasks: 4,
    left: 2,
  },
  items: [
    {
      projectId: "p1",
      projectName: "Квартира",
      projectFinishDate: null,
      projectStagesTotal: 8,
      stageId: "st1",
      stageL1Id: "L1-7",
      stageName: "Инженерия",
      stageIcon: "plug",
      status: "active",
      startDate: null,
      finishDate: null,
      tasks: 2,
      tasksDone: 1,
    },
    {
      projectId: "p2",
      projectName: "Дом",
      projectFinishDate: null,
      projectStagesTotal: 6,
      stageId: "st2",
      stageL1Id: "L1-8",
      stageName: "Отделка",
      stageIcon: "paintbrush",
      status: "todo",
      startDate: null,
      finishDate: null,
      tasks: 1,
      tasksDone: 0,
    },
  ],
};

const staffIdle: RepairProjectPersonRow = {
  key: "staff-idle",
  isMe: false,
  isStaff: true,
  name: "Ирина Белова",
  roleLabel: "менеджер по работе с клиентами",
  hasAccount: true,
  load: {
    projects: 0,
    stages: 0,
    active: 0,
    todo: 0,
    done: 0,
    tasks: 0,
    left: 0,
  },
  items: [],
};

describe("RepairProjectPersonRowCard", () => {
  it("renders staff without assignments with subtitle and Не начато", () => {
    render(<RepairProjectPersonRowCard person={staffIdle} />);
    const row = screen.getByTestId("rt-person");
    expect(row.className).not.toContain("is-free");
    expect(screen.getByText("Менеджер по работе с клиентами · ваш сотрудник")).toBeTruthy();
    expect(screen.getByText("Не начато")).toBeTruthy();
    expect(screen.getByRole("link", { name: /Открыть: Ирина/ })).toHaveAttribute(
      "href",
      "/projects/people/staff-idle",
    );
  });

  it("renders load and at most three now lines", () => {
    render(<RepairProjectPersonRowCard person={person} />);
    expect(screen.getByTestId("rt-person")).toBeTruthy();
    expect(screen.getByTestId("rt-load")).toBeTruthy();
    const now = screen.getByTestId("rt-person-now");
    expect(now.querySelectorAll("li")).toHaveLength(1);
    expect(screen.getByRole("link", { name: /Открыть: Алексей/ })).toHaveAttribute(
      "href",
      "/projects/people/exec-1",
    );
  });
});