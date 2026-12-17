import { describe, expect, it } from "vitest";
import {
  DETAIL_FIXTURE_ACTIVE,
  DETAIL_FIXTURE_OWN_EXECUTOR,
  DETAIL_FIXTURE_OWN_SHARED,
} from "@/lib/repair-projects/detail-fixtures";
import {
  projectShared,
  shortWho,
  stageOwn,
  stageOwnOthersLabel,
} from "@/lib/repair-projects/ownership";

const LEAD = "cmxdibkpf0003215rx8uyizh3";

describe("stageOwn", () => {
  it("возвращает me, mix и team по правилу исполнителей", () => {
    const { stages } = DETAIL_FIXTURE_OWN_SHARED.r;
    expect(stageOwn(stages[0]!, LEAD, LEAD)).toBe("me");
    expect(stageOwn(stages[1]!, LEAD, LEAD)).toBe("mix");
    expect(stageOwn(stages[2]!, LEAD, LEAD)).toBe("team");
  });

  it("считает этап без задач этапом ведущего", () => {
    const empty = { ...DETAIL_FIXTURE_ACTIVE.r.stages[0]!, tasks: [] };
    expect(stageOwn(empty, LEAD, LEAD)).toBe("me");
  });

  it("не учитывает пропущенные задачи", () => {
    const st = DETAIL_FIXTURE_ACTIVE.r.stages[0]!;
    const withSkip = {
      ...st,
      tasks: [
        ...st.tasks,
        {
          ...st.tasks[0]!,
          id: "skip-delegate",
          skipped: true,
          responsibleMemberId: "other-member",
        },
      ],
    };
    expect(stageOwn(withSkip, LEAD, LEAD)).toBe("me");
  });
});

describe("projectShared", () => {
  it("ложно без поручений", () => {
    expect(projectShared(DETAIL_FIXTURE_ACTIVE.r, LEAD, LEAD)).toBe(false);
  });

  it("истинно при этапах mix или team", () => {
    expect(projectShared(DETAIL_FIXTURE_OWN_SHARED.r, LEAD, LEAD)).toBe(true);
  });
});

describe("shortWho и подписи", () => {
  it("сокращает фамилию как в эталоне", () => {
    expect(shortWho("Андрей Ковалёв")).toBe("Андрей К.");
    expect(shortWho("Павел Нестеров")).toBe("Павел Н.");
  });

  it("показывает «3 человека» для нескольких исполнителей", () => {
    const mix = DETAIL_FIXTURE_OWN_SHARED.r.stages[1]!;
    expect(stageOwnOthersLabel(mix, DETAIL_FIXTURE_OWN_SHARED.r.members, LEAD, LEAD)).toBe(
      "Павел Н.",
    );
    const team = DETAIL_FIXTURE_OWN_SHARED.r.stages[2]!;
    expect(stageOwnOthersLabel(team, DETAIL_FIXTURE_OWN_SHARED.r.members, LEAD, LEAD)).toBe(
      "Андрей К.",
    );
  });

  it("у исполнителя этап me, без чужой группы", () => {
    const st = DETAIL_FIXTURE_OWN_EXECUTOR.r.stages[0]!;
    const viewer = DETAIL_FIXTURE_OWN_EXECUTOR.viewer.memberId!;
    expect(stageOwn(st, viewer, LEAD)).toBe("me");
    expect(projectShared(DETAIL_FIXTURE_OWN_EXECUTOR.r, viewer, LEAD)).toBe(false);
  });
});