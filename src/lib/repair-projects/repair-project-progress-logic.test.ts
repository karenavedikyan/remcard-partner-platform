import { describe, expect, it } from "vitest";
import {
  progressPercentFromPublicStages,
  progressPercentFromTasks,
} from "@/lib/repair-projects/repair-project-progress-logic";

describe("repair-project-progress-logic", () => {
  it("averages stage weights for public sheet", () => {
    const pct = progressPercentFromPublicStages([
      { status: "done" },
      { status: "review" },
      { status: "active" },
      { status: "todo" },
    ]);
    expect(pct).toBe(Math.round((100 + 85 + 45 + 0) / 4));
  });

  it("counts task completion for cabinet progress", () => {
    expect(
      progressPercentFromTasks([
        { done: true, skipped: false },
        { done: true, skipped: false },
        ...Array.from({ length: 22 }, () => ({ done: false, skipped: false })),
      ]),
    ).toBe(8);
  });
});