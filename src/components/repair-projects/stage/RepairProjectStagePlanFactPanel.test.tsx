import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RepairProjectStagePlanFactPanel } from "@/components/repair-projects/stage/RepairProjectStagePlanFactPanel";
import type { RepairProjectRouteStage, RepairProjectViewer } from "@/lib/repair-projects/detail-types";
import "@/components/repair-projects/repair-projects.global.css";

const viewer: RepairProjectViewer = {
  userId: "u1",
  memberId: "m1",
  role: "lead",
  isLead: true,
  canSeeMoney: true,
  canViewQuotes: true,
};

const stage: RepairProjectRouteStage = {
  id: "s1",
  stageL1Id: "L1-1",
  name: "Этап",
  status: "active",
  workIds: [],
  sortOrder: 0,
  startDate: null,
  finishDate: null,
  progress: 0,
  tasks: [],
  planFact: {
    plan: { m: 10_000, w: 20_000, total: 30_000 },
    fact: { m: 5_000, w: 22_000, total: 27_000 },
    diff: { kind: "left", value: 3000 },
    planBy: "hand",
  },
};

describe("RepairProjectStagePlanFactPanel", () => {
  it("renders plan-fact grid with set-plan control", () => {
    render(
      <RepairProjectStagePlanFactPanel stage={stage} viewer={viewer} onSetPlan={() => {}} />,
    );
    expect(screen.getByTestId("rt-stage-planfact")).toBeInTheDocument();
    expect(screen.getByTestId("rt-pfs-all")).toBeInTheDocument();
    expect(screen.getByTestId("rt-pf-set")).toBeInTheDocument();
  });
});