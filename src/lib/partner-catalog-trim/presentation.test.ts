import { describe, expect, it } from "vitest";
import {
  trimKitPositionCountLabel,
  trimKitStatusPresentation,
} from "./presentation";
import type { TrimKitWire } from "./types";

const baseKit = (): TrimKitWire => ({
  id: "k1",
  title: "T",
  path: ["a", "b"],
  source: "1c",
  items: [{ kind: "box", name: "Короб" }],
  doorKeys: ["d1"],
  suggestedDoorKeys: [],
  status: "auto",
  why: "test",
});

describe("trimKitStatusPresentation", () => {
  it("статусы по договору", () => {
    expect(trimKitStatusPresentation({ ...baseKit(), status: "auto" }).text).toBe(
      "Найдено точно",
    );
    expect(trimKitStatusPresentation({ ...baseKit(), status: "confirmed" }).text).toBe(
      "Подтверждено вами",
    );
    expect(trimKitStatusPresentation({ ...baseKit(), status: "check" }).text).toBe("Проверьте");
    expect(
      trimKitStatusPresentation({
        ...baseKit(),
        status: "confirmed",
        doorKeys: [],
      }).text,
    ).toBe("Без дверей");
  });
});

describe("trimKitPositionCountLabel", () => {
  it("склоняет позиции", () => {
    expect(trimKitPositionCountLabel(1)).toBe("1 позиция");
    expect(trimKitPositionCountLabel(3)).toBe("3 позиции");
    expect(trimKitPositionCountLabel(5)).toBe("5 позиций");
  });
});