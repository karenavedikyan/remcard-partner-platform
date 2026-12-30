import { describe, expect, it } from "vitest";
import { doorDeskDocMarkLabels } from "@/lib/organization-door-quotes/desk-doc-marks";

describe("doorDeskDocMarkLabels", () => {
  it("returns КП, Заявка and Задание when flags are set", () => {
    expect(doorDeskDocMarkLabels({ kp: true, buy: true, task: true })).toEqual([
      "КП",
      "Заявка",
      "Задание",
    ]);
    expect(doorDeskDocMarkLabels({ kp: true, buy: false, task: false })).toEqual(["КП"]);
    expect(doorDeskDocMarkLabels({ kp: false, buy: false, task: false })).toEqual([]);
  });
});