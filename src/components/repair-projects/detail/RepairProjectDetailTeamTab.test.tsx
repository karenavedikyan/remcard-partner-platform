import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { RepairProjectDetailTeamTab } from "@/components/repair-projects/detail/RepairProjectDetailTeamTab";
import {
  DETAIL_FIXTURE_ACTIVE,
  NAVIGATOR_FIXTURE_APP_B,
} from "@/lib/repair-projects/detail-fixtures";
import type { RepairProjectDetailResponse } from "@/lib/repair-projects/detail-types";
import "@/components/repair-projects/repair-projects.global.css";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/lib/repair-projects/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/repair-projects/api")>();
  return {
    ...actual,
    postRepairProjectMember: vi.fn(),
    postRepairProjectProgressLinkSend: vi.fn(),
    postRepairProjectProgressLinkRevoke: vi.fn(),
    patchRepairProjectRights: vi.fn(),
  };
});

vi.mock("@/components/repair-projects/worker/useRepairProjectWorkerLinkDialog", () => ({
  useRepairProjectWorkerLinkDialog: () => ({
    openForMember: vi.fn(),
    dialog: null,
  }),
}));

const leadId = DETAIL_FIXTURE_ACTIVE.viewer.memberId!;
const execId = "mem-exec-load";
const execPersonKey = "pk-mem-exec-load";

function teamLoadDetail(
  viewer: RepairProjectDetailResponse["viewer"],
): RepairProjectDetailResponse {
  return {
    viewer,
    r: {
      ...DETAIL_FIXTURE_ACTIVE.r,
      team: {
        lead: {
          id: leadId,
          userId: "lead-user",
          role: "lead",
          status: "active",
          name: "Игорь Волков",
          roleLabel: "Прораб",
          scopeLabel: "Весь проект",
          scopeStageL1Ids: [],
          access: "leads",
          accessLabel: "Ведёт проект",
          personKey: "pk-lead",
        },
        executors: [
          {
            id: execId,
            userId: "exec-user",
            role: "executor",
            status: "active",
            name: "Алексей Смирнов",
            roleLabel: "Электрик",
            scopeLabel: "Инженерия",
            scopeStageL1Ids: ["L1-7"],
            access: "in_remcard",
            accessLabel: "В RemCard",
            personKey: execPersonKey,
          },
        ],
        customer: { title: null, know: "peers" },
        members: [
          {
            id: leadId,
            userId: "lead-user",
            role: "lead",
            status: "active",
            name: "Игорь Волков",
            roleLabel: "Прораб",
            scopeLabel: "Весь проект",
            scopeStageL1Ids: [],
            access: "leads",
            accessLabel: "Ведёт проект",
            personKey: "pk-lead",
          },
          {
            id: execId,
            userId: "exec-user",
            role: "executor",
            status: "active",
            name: "Алексей Смирнов",
            roleLabel: "Электрик",
            scopeLabel: "Инженерия",
            scopeStageL1Ids: ["L1-7"],
            access: "in_remcard",
            accessLabel: "В RemCard",
            personKey: execPersonKey,
          },
        ],
      },
      stages: [
        {
          ...DETAIL_FIXTURE_ACTIVE.r.stages[0]!,
          id: "st-lead",
          stageL1Id: "L1-0",
          status: "active",
          tasks: [
            {
              id: "t-lead",
              title: "Задача ведущего",
              done: false,
              skipped: false,
              responsibleMemberId: leadId,
              dueDate: null,
              workId: null,
              sum: null,
              note: null,
              stepId: null,
              nestedSubStageId: null,
            },
          ],
        },
        {
          ...DETAIL_FIXTURE_ACTIVE.r.stages[1]!,
          id: "st-exec",
          stageL1Id: "L1-7",
          name: "Инженерия",
          status: "todo",
          tasks: [
            {
              id: "t-exec",
              title: "Задача исполнителя",
              done: false,
              skipped: false,
              responsibleMemberId: execId,
              dueDate: null,
              workId: null,
              sum: null,
              note: null,
              stepId: null,
              nestedSubStageId: null,
            },
          ],
        },
      ],
      members: [
        {
          id: leadId,
          userId: "lead-user",
          role: "lead",
          status: "active",
          displayName: "Игорь Волков",
        },
        {
          id: execId,
          userId: "exec-user",
          role: "executor",
          status: "active",
          displayName: "Алексей Смирнов",
        },
      ],
    },
  };
}

describe("RepairProjectDetailTeamTab load", () => {
  it("shows load for every executor row when viewer is lead", () => {
    render(
      <RepairProjectDetailTeamTab
        projectId="pr-team"
        detail={teamLoadDetail(DETAIL_FIXTURE_ACTIVE.viewer)}
        navigator={NAVIGATOR_FIXTURE_APP_B}
        onDetailChange={() => {}}
        onSay={() => {}}
      />,
    );
    const execRows = screen.getAllByTestId("rt-exec");
    expect(execRows).toHaveLength(2);
    const loads = screen.getAllByTestId("rt-exec-load");
    expect(loads).toHaveLength(2);
    expect(within(loads[0]!).getByTestId("rt-load")).toBeTruthy();
    expect(within(loads[1]!).getByText(/задач осталось/)).toBeTruthy();
    const stageLinks = screen.getAllByTestId("rt-exec-stage");
    expect(stageLinks.length).toBeGreaterThanOrEqual(2);
    expect(stageLinks[1]).toHaveAttribute("href", "/projects/pr-team/stages/L1-7");
    expect(screen.getByTestId("rt-exec-all")).toHaveAttribute(
      "href",
      `/projects/people/${execPersonKey}`,
    );
  });

  it("shows load only on own row for executor in foreign project", () => {
    render(
      <RepairProjectDetailTeamTab
        projectId="pr-team"
        detail={teamLoadDetail({
          userId: "exec-user",
          memberId: execId,
          role: "executor",
          isLead: false,
        })}
        navigator={NAVIGATOR_FIXTURE_APP_B}
        onDetailChange={() => {}}
        onSay={() => {}}
      />,
    );
    expect(screen.getAllByTestId("rt-exec")).toHaveLength(2);
    expect(screen.getAllByTestId("rt-exec-load")).toHaveLength(1);
    expect(screen.queryByTestId("rt-exec-all")).toBeNull();
  });

  it("opens stage page when clicking exec stage chip", async () => {
    const user = userEvent.setup();
    render(
      <RepairProjectDetailTeamTab
        projectId="pr-team"
        detail={teamLoadDetail(DETAIL_FIXTURE_ACTIVE.viewer)}
        navigator={NAVIGATOR_FIXTURE_APP_B}
        onDetailChange={() => {}}
        onSay={() => {}}
      />,
    );
    const link = screen.getAllByTestId("rt-exec-stage").find((el) => el.textContent?.includes("Инженерия"));
    expect(link).toBeTruthy();
    await user.click(link!);
    expect(link).toHaveAttribute("href", "/projects/pr-team/stages/L1-7");
  });
});