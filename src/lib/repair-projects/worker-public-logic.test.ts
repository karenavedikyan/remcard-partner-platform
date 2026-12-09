import { describe, expect, it } from "vitest";
import {
  buildWorkerTaskRemindMessage,
  publicWorkerSubmitError,
} from "@/lib/repair-projects/worker-public-logic";

describe("worker-public-logic", () => {
  it("validates submit when open tasks without comment", () => {
    const tasks = [
      { id: "1", title: "A", dueLabel: "", done: true },
      { id: "2", title: "B", dueLabel: "", done: false },
    ];
    expect(publicWorkerSubmitError(tasks, "")).toContain("Не отмечено задач: 1");
    expect(publicWorkerSubmitError(tasks, "Не успели")).toBeNull();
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