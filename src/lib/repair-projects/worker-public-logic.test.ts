import { describe, expect, it } from "vitest";
import {
  buildWorkerTaskRemindMessage,
  workerHeroTitle,
  publicWorkerSubmitError,
  workerOpenedSectionVisible,
  workerProgressPercent,
  workerTaskDueLabel,
} from "@/lib/repair-projects/worker-public-logic";
import type { PublicWorkerSheet } from "@/lib/repair-projects/worker-types";

function sheet(
  partial: Partial<PublicWorkerSheet["progress"]> & { open?: number; projectProgress?: number } = {},
): PublicWorkerSheet {
  const open = partial.open ?? 1;
  const total = partial.total ?? 5;
  const done = partial.done ?? total - open;
  const percent = partial.projectProgress ?? 40;
  return {
    state: "work",
    opened: { customer: null, amount: null },
    worker: { name: "Сергей", roleLabel: null, title: "Сергей" },
    lead: { name: "Игорь" },
    project: { title: "Квартира", name: "Квартира", area: 64, progress: percent, address: null },
    stage: null,
    tasks: [],
    photos: { count: 0 },
    comment: null,
    sent: false,
    progress: { total, done, open, percent },
  };
}

describe("worker-public-logic", () => {
  it("formats due label on client", () => {
    expect(workerTaskDueLabel("2026-12-13")).toBe("до 13.12.");
    expect(workerTaskDueLabel(null)).toBe("");
  });

  it("uses project.progress for ring percent", () => {
    expect(workerProgressPercent(sheet({ projectProgress: 40 }))).toBe(40);
    expect(workerProgressPercent(sheet({ projectProgress: 40, total: 10, done: 0, open: 10 }))).toBe(
      40,
    );
  });

  it("validates submit when open tasks without comment", () => {
    const s = sheet({ open: 1 });
    expect(publicWorkerSubmitError(s, "")).toContain("Не отмечено задач: 1");
    expect(publicWorkerSubmitError(s, "Не успели")).toBeNull();
  });

  it("dedupes role in worker hero title", () => {
    expect(
      workerHeroTitle({
        ...sheet({}),
        worker: { name: "Сергей", roleLabel: "Электрик", title: "Сергей, электрик, Электрик" },
      }),
    ).toBe("Сергей, электрик");
  });

  it("does not repeat name segments when name already includes role", () => {
    expect(
      workerHeroTitle({
        ...sheet({}),
        worker: {
          name: "Сергей, электрик",
          roleLabel: "Электрик",
          title: "Сергей, электрик",
        },
      }),
    ).toBe("Сергей, электрик");
  });

  it("hides opened section in wait and when empty", () => {
    expect(
      workerOpenedSectionVisible({
        ...sheet({}),
        state: "wait",
        opened: { customer: { title: "A", phone: null }, amount: null },
      }),
    ).toBe(false);
    expect(workerOpenedSectionVisible(sheet({}))).toBe(false);
    expect(
      workerOpenedSectionVisible({
        ...sheet({}),
        opened: { customer: { title: "A", phone: null }, amount: null },
      }),
    ).toBe(true);
  });

  it("uses zero percent when project is null", () => {
    expect(workerProgressPercent({ ...sheet({}), project: null })).toBe(0);
  });

  it("builds remind clipboard text like prototype", () => {
    const text = buildWorkerTaskRemindMessage(
      "Сергей",
      "https://remcard.ru/w/demo-token",
    );
    expect(text).toContain("Сергей");
    expect(text).toContain("https://remcard.ru/w/demo-token");
  });
});