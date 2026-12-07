import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RepairProjectsUnavailable } from "./RepairProjectsUnavailable";

describe("RepairProjectsUnavailable", () => {
  it("uses page heading and panel without inline styles", () => {
    const { container } = render(<RepairProjectsUnavailable pageEyebrow="Магазин" />);
    expect(screen.getByText("Магазин")).toBeTruthy();
    expect(screen.getByRole("heading", { level: 1, name: "Проекты" })).toBeTruthy();
    expect(screen.getByText("Раздел недоступен для вашего профиля")).toBeTruthy();
    expect(container.querySelector("[style]")).toBeNull();
  });
});
