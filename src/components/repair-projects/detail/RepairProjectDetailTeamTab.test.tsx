import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { RepairProjectDetailTeamTab } from "@/components/repair-projects/detail/RepairProjectDetailTeamTab";
import {
  DETAIL_FIXTURE_ACTIVE,
  NAVIGATOR_FIXTURE_APP_B,
} from "@/lib/repair-projects/detail-fixtures";
import type { RepairProjectDetailResponse } from "@/lib/repair-projects/detail-types";
import {
  fetchRepairProjectDetail,
  patchRepairProjectMemberSees,
  patchRepairProjectRights,
} from "@/lib/repair-projects/api";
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
    patchRepairProjectMemberSees: vi.fn(),
    fetchRepairProjectDetail: vi.fn(),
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
            sees: { customer: true, amount: true },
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
            sees: { customer: true, amount: true },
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

function leadRightsDetail(
  patch: Partial<RepairProjectDetailResponse["r"]> = {},
): RepairProjectDetailResponse {
  return {
    viewer: DETAIL_FIXTURE_ACTIVE.viewer,
    r: {
      ...DETAIL_FIXTURE_ACTIVE.r,
      state: "active",
      downloadForWorkers: false,
      teamRights: { view: true, edit: false },
      ...patch,
    },
  };
}

const rightsPatchOk = {
  ok: true as const,
  downloadForWorkers: false,
  leadSeesTeamWork: true,
  leadEditsTeamWork: false,
};

describe("RepairProjectDetailTeamTab rights", () => {
  beforeEach(() => {
    vi.mocked(patchRepairProjectRights).mockReset();
    vi.mocked(fetchRepairProjectDetail).mockReset();
  });

  it.each([
    {
      name: "download",
      button: () => screen.getByRole("button", { name: "Разрешить" }),
      patchBody: { downloadForWorkers: true },
      patchOk: { ...rightsPatchOk, downloadForWorkers: true },
      afterDetail: leadRightsDetail({ downloadForWorkers: true }),
      say: "Исполнители могут скачивать версию «Для заказчика».",
      assertUi: () =>
        expect(within(screen.getByTestId("rt-dl-allow")).getByText("Разрешено")).toBeInTheDocument(),
    },
    {
      name: "team edit",
      button: () => screen.getByTestId("rt-team-edit-toggle"),
      patchBody: { leadEditsTeamWork: true },
      patchOk: { ...rightsPatchOk, leadEditsTeamWork: true },
      afterDetail: leadRightsDetail({ teamRights: { view: true, edit: true } }),
      say: "Теперь вы можете менять этапы исполнителей. О каждом изменении они получат уведомление.",
      assertUi: () =>
        expect(within(screen.getByTestId("rt-team-edit")).getByText("Включено")).toBeInTheDocument(),
    },
    {
      name: "team view off",
      button: () => screen.getByTestId("rt-team-view-toggle"),
      patchBody: { leadSeesTeamWork: false, leadEditsTeamWork: false },
      patchOk: {
        ...rightsPatchOk,
        leadSeesTeamWork: false,
        leadEditsTeamWork: false,
      },
      afterDetail: leadRightsDetail({
        teamRights: { view: false, edit: false },
      }),
      say: "Просмотр работы исполнителей отключён.",
      assertUi: () =>
        expect(within(screen.getByTestId("rt-team-view")).getByText("Отключено")).toBeInTheDocument(),
    },
  ])(
    "toggles $name from backend rights response without client exception",
    async ({ button, patchBody, patchOk, afterDetail, say, assertUi }) => {
      const user = userEvent.setup();
      const onDetailChange = vi.fn();
      const onSay = vi.fn();
      vi.mocked(patchRepairProjectRights).mockResolvedValue(patchOk);
      vi.mocked(fetchRepairProjectDetail).mockResolvedValue(afterDetail);
      const { rerender } = render(
        <RepairProjectDetailTeamTab
          projectId="pr-rights"
          detail={leadRightsDetail()}
          navigator={NAVIGATOR_FIXTURE_APP_B}
          onDetailChange={onDetailChange}
          onSay={onSay}
        />,
      );
      await user.click(button());
      await waitFor(() => expect(patchRepairProjectRights).toHaveBeenCalledWith("pr-rights", patchBody));
      await waitFor(() => expect(fetchRepairProjectDetail).toHaveBeenCalledWith("pr-rights"));
      await waitFor(() => expect(onDetailChange).toHaveBeenCalledWith(afterDetail));
      await waitFor(() => expect(onSay).toHaveBeenCalledWith(say));
      rerender(
        <RepairProjectDetailTeamTab
          projectId="pr-rights"
          detail={afterDetail}
          navigator={NAVIGATOR_FIXTURE_APP_B}
          onDetailChange={onDetailChange}
          onSay={onSay}
        />,
      );
      assertUi();
    },
  );
});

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

  it("hides sees line and access when executor row has no sees", () => {
    const detail = teamLoadDetail(DETAIL_FIXTURE_ACTIVE.viewer);
    const stripSees = <T extends { sees?: unknown }>(row: T) => {
      const { sees: _s, ...rest } = row;
      return rest;
    };
    const withoutSees: RepairProjectDetailResponse = {
      ...detail,
      r: {
        ...detail.r,
        team: {
          ...detail.r.team!,
          executors: detail.r.team!.executors.map(stripSees),
          members: detail.r.team!.members.map((m) =>
            m.id === execId ? stripSees(m) : m,
          ),
        },
      },
    };
    render(
      <RepairProjectDetailTeamTab
        projectId="pr-team"
        detail={withoutSees}
        navigator={NAVIGATOR_FIXTURE_APP_B}
        onDetailChange={() => {}}
        onSay={() => {}}
      />,
    );
    const execRow = screen.getAllByTestId("rt-exec")[1]!;
    expect(within(execRow).queryByTestId("rt-exec-sees")).toBeNull();
    expect(within(execRow).queryByTestId("rt-exec-sees-btn")).toBeNull();
  });

  it("shows sees line and opens access dialog for lead", async () => {
    const user = userEvent.setup();
    const onDetailChange = vi.fn();
    const detail = teamLoadDetail(DETAIL_FIXTURE_ACTIVE.viewer);
    const after = {
      ...detail,
      r: {
        ...detail.r,
        team: {
          ...detail.r.team!,
          members: detail.r.team!.members.map((m) =>
            m.id === execId ? { ...m, sees: { customer: false, amount: true } } : m,
          ),
          executors: detail.r.team!.executors.map((m) =>
            m.id === execId ? { ...m, sees: { customer: false, amount: true } } : m,
          ),
        },
      },
    };
    vi.mocked(patchRepairProjectMemberSees).mockResolvedValue(after);
    render(
      <RepairProjectDetailTeamTab
        projectId="pr-team"
        detail={detail}
        navigator={NAVIGATOR_FIXTURE_APP_B}
        onDetailChange={onDetailChange}
        onSay={() => {}}
      />,
    );
    const execRow = screen.getAllByTestId("rt-exec")[1]!;
    expect(within(execRow).getByTestId("rt-exec-sees")).toHaveTextContent("Видит заказчика и сумму");
    expect(within(execRow).queryByTestId("rt-exec-sees-btn")).toBeTruthy();
    await user.click(within(execRow).getByTestId("rt-exec-sees-btn"));
    expect(screen.getByTestId("rt-sees-form")).toBeInTheDocument();
    await user.click(screen.getByTestId("rt-sees-save"));
    await waitFor(() =>
      expect(patchRepairProjectMemberSees).toHaveBeenCalledWith("pr-team", execId, {
        sees: { customer: true, amount: true },
      }),
    );
  });

  it("shows rt-cust-closed for executor without customer sees", () => {
    render(
      <RepairProjectDetailTeamTab
        projectId="pr-team"
        detail={{
          ...teamLoadDetail({
            userId: "exec-user",
            memberId: execId,
            role: "executor",
            isLead: false,
            sees: { customer: false, amount: true },
          }),
        }}
        navigator={NAVIGATOR_FIXTURE_APP_B}
        onDetailChange={() => {}}
        onSay={() => {}}
      />,
    );
    expect(screen.getByTestId("rt-cust-closed")).toHaveTextContent(
      "Данные заказчика ведущий вам не открыл.",
    );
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