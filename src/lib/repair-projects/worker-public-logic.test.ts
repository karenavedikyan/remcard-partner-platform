import { describe, expect, it } from "vitest";
import {
  buildWorkerTaskRemindMessage,
  workerHeroTitle,
  publicWorkerSubmitError,
  workerProgressPercent,
  workerTaskDueLabel,
} from "@/lib/repair-projects/worker-public-logic";
import type { PublicWorkerSheet } from "@/lib/repair-projects/worker-types";

function sheet(partial: Partial<PublicWorkerSheet["progress"]> & { open?: number }): PublicWorkerSheet {
  const open = partial.open ?? 1;
  const total = partial.total ?? 2;
  const done = partial.done ?? total - open;
  return {
    worker: { name: "Сергей", roleLabel: null, title: "Сергей" },
    lead: { name: "Игорь" },
    project: { title: "Квартира", name: "Квартира", area: 64 },
    stage: null,
    tasks: [],
    photos: { count: 0 },
    comment: null,
    sent: false,
    progress: { total, done, open },
  };
}

describe("worker-public-logic", () => {
  it("formats due label on client", () => {
    expect(workerTaskDueLabel("2026-12-13")).toBe("до 13.12.");
    expect(workerTaskDueLabel(null)).toBe("");
  });

  it("computes progress percent", () => {
    expect(workerProgressPercent(sheet({ total: 5, done: 2, open: 3 }))).toBe(40);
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

  it("builds remind clipboard text like prototype", () => {
    const text = buildWorkerTaskRemindMessage(
      "Сергей",
      "https://remcard.ru/w/demo-token",
    );
    expect(text).toContain("Сергей");
    expect(text).toContain("https://remcard.ru/w/demo-token");
  });
});