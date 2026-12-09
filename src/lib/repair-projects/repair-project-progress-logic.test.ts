import { describe, expect, it } from "vitest";
import {
  progressPercentFromPublicStages,
  repairProjectProgressFromTasks,
  repairProjectRouteProgressPercent,
  repairProjectStageProgressPercent,
} from "@/lib/repair-projects/repair-project-progress-logic";

type Row = {
  label: string;
  stage: { status: "todo" | "active" | "review" | "done"; tasks: Array<{ done: boolean; skipped?: boolean }> };
  expected: number;
};

const task = (done: boolean, skipped = false) => ({ done, skipped });

describe("repairProjectStageProgressPercent", () => {
  it.each<Row>([
    {
      label: "принятый этап без задач",
      stage: { status: "done", tasks: [] },
      expected: 100,
    },
    {
      label: "активный, нет задач",
      stage: { status: "active", tasks: [] },
      expected: 0,
    },
    {
      label: "активный, 2 из 24",
      stage: {
        status: "active",
        tasks: [task(true), task(true), ...Array.from({ length: 22 }, () => task(false))],
      },
      expected: 8,
    },
    {
      label: "на приёмке, 24 из 24",
      stage: {
        status: "review",
        tasks: Array.from({ length: 24 }, () => task(true)),
      },
      expected: 100,
    },
    {
      label: "skipped не входят в знаменатель",
      stage: {
        status: "active",
        tasks: [task(true), task(false, true), task(false, true)],
      },
      expected: 100,
    },
    {
      label: "todo с задачами",
      stage: { status: "todo", tasks: [task(true), task(false)] },
      expected: 50,
    },
  ])("$label → $expected%", ({ stage, expected }) => {
    expect(repairProjectStageProgressPercent(stage)).toBe(expected);
  });
});

describe("repairProjectRouteProgressPercent", () => {
  it.each([
    {
      label: "два этапа: принят + 2/24 в работе",
      stages: [
        { status: "done" as const, tasks: [] },
        {
          status: "active" as const,
          tasks: [task(true), task(true), ...Array.from({ length: 22 }, () => task(false))],
        },
      ],
      expected: Math.round((100 + 8) / 2),
    },
    {
      label: "три этапа: 0 + 50 + 100",
      stages: [
        { status: "todo" as const, tasks: [] },
        { status: "active" as const, tasks: [task(true), task(false)] },
        { status: "done" as const, tasks: [] },
      ],
      expected: Math.round((0 + 50 + 100) / 3),
    },
    {
      label: "пустой список",
      stages: [],
      expected: 0,
    },
  ])("$label → $expected%", ({ stages, expected }) => {
    expect(repairProjectRouteProgressPercent(stages)).toBe(expected);
  });
});

describe("repairProjectProgressFromTasks (узел шага)", () => {
  it.each([
    { tasks: [] as Array<{ done: boolean; skipped?: boolean }>, expected: 0 },
    { tasks: [task(true), task(false)], expected: 50 },
    { tasks: [task(true), task(false, true)], expected: 100 },
  ])("tasks → $expected%", ({ tasks, expected }) => {
    expect(repairProjectProgressFromTasks(tasks)).toBe(expected);
  });
});

describe("progressPercentFromPublicStages (только /p, бэкенд)", () => {
  it("averages legacy stage weights", () => {
    expect(
      progressPercentFromPublicStages([
        { status: "done" },
        { status: "review" },
        { status: "active" },
        { status: "todo" },
      ]),
    ).toBe(Math.round((100 + 85 + 45 + 0) / 4));
  });
});