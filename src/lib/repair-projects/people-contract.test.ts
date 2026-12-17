import { describe, expect, it } from "vitest";
import { mapRepairProjectPeopleResponse } from "@/lib/repair-projects/people-contract";

describe("mapRepairProjectPeopleResponse", () => {
  it("parses people wire with tasksLeft into left", () => {
    const mapped = mapRepairProjectPeopleResponse({
      people: [
        {
          key: "lead-1",
          isMe: true,
          name: "Игорь В.",
          roleLabel: "Прораб",
          hasAccount: true,
          load: {
            projects: 2,
            stages: 3,
            active: 1,
            todo: 1,
            done: 1,
            tasks: 5,
            tasksLeft: 2,
          },
          items: [
            {
              projectId: "p1",
              projectName: "Квартира",
              projectFinishDate: "2027-01-15",
              projectStagesTotal: 8,
              stageId: "st1",
              stageL1Id: "L1-7",
              stageName: "Инженерия",
              stageIcon: "plug",
              status: "active",
              startDate: "2026-12-01",
              finishDate: "2026-12-20",
              tasks: 2,
              tasksDone: 1,
            },
          ],
        },
      ],
    });
    expect(mapped.people[0]?.load.left).toBe(2);
    expect(mapped.people[0]?.items[0]?.projectName).toBe("Квартира");
  });

  it("rejects malformed payload", () => {
    expect(() => mapRepairProjectPeopleResponse({ people: [{}] })).toThrow();
  });
});