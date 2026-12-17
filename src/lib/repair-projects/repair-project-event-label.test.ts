// @vitest-environment node
import { describe, expect, it } from "vitest";
import { repairProjectEventLabel } from "@/lib/repair-projects/repair-project-event-label";

describe("repair project event labels M9", () => {
  it("labels transfer and copy events", () => {
    expect(
      repairProjectEventLabel({
        id: "1",
        at: "",
        actorName: "A",
        kind: "copied",
        meta: null,
      }),
    ).toBe("Создана копия проекта");
    expect(
      repairProjectEventLabel({
        id: "2",
        at: "",
        actorName: "A",
        kind: "transfer_offered",
        meta: { toName: "Пётр" },
      }),
    ).toBe("Предложена передача проекта: Пётр");
    expect(
      repairProjectEventLabel({
        id: "3",
        at: "",
        actorName: "A",
        kind: "created",
        meta: { imported: true },
      }),
    ).toBe("Проект загружен из файла");
    expect(
      repairProjectEventLabel({
        id: "4",
        at: "",
        actorName: "A",
        kind: "team_view_on",
        meta: null,
      }),
    ).toBe("Включил просмотр работы исполнителей");
    expect(
      repairProjectEventLabel({
        id: "5",
        at: "",
        actorName: "A",
        kind: "team_edit_off",
        meta: null,
      }),
    ).toBe("Вернул этапам исполнителей режим «только просмотр»");
    expect(
      repairProjectEventLabel({
        id: "6",
        at: "",
        actorName: "A",
        kind: "team_stage_changed",
        meta: { stageName: "Инженерия", memberNames: ["Павел Н.", "Олег Д."] },
      }),
    ).toBe("Изменил этап «Инженерия» · уведомление: Павел Н., Олег Д.");
  });
});