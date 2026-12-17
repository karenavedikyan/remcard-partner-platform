import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RtTopTabs } from "@/components/repair-projects/RtTopTabs";

describe("RtTopTabs", () => {
  it("shows Команда between projects and tasks when enabled", () => {
    render(<RtTopTabs active="people" showPeopleTab tasksTodoCount={2} />);
    const tabs = screen.getAllByRole("tab").map((el) => el.textContent?.trim());
    expect(tabs).toEqual(["Проекты", "Команда", "Мои задачи · 2", "Покупки", "Мои расценки"]);
    expect(screen.getByTestId("rt-top-people")).toHaveAttribute("aria-selected", "true");
  });

  it("omits Команда when viewer has no lead projects", () => {
    render(<RtTopTabs active="routes" showPeopleTab={false} />);
    expect(screen.queryByTestId("rt-top-people")).toBeNull();
    const tabs = screen.getAllByRole("tab").map((el) => el.textContent?.trim());
    expect(tabs[0]).toBe("Проекты");
    expect(tabs[1]).toContain("Мои задачи");
  });
});