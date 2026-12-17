import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RepairProjectRouteMap } from "@/components/repair-projects/detail/RepairProjectRouteMap";
import { RepairProjectStagesTab } from "@/components/repair-projects/detail/RepairProjectStagesTab";
import {
  DETAIL_FIXTURE_ACTIVE,
  DETAIL_FIXTURE_OWN_EXECUTOR,
  DETAIL_FIXTURE_OWN_SHARED,
  NAVIGATOR_FIXTURE_ROUTE_MAP,
} from "@/lib/repair-projects/detail-fixtures";

describe("RepairProjectRouteMap ownership", () => {
  it("без поручений: нет легенды и знаков", () => {
    render(
      <RepairProjectRouteMap
        r={DETAIL_FIXTURE_ACTIVE.r}
        viewer={DETAIL_FIXTURE_ACTIVE.viewer}
        navigator={NAVIGATOR_FIXTURE_ROUTE_MAP}
      />,
    );
    expect(screen.queryByTestId("rt-own-legend")).toBeNull();
    expect(screen.queryByTestId("rt-track-who")).toBeNull();
  });

  it("с me / mix / team: легенда и три знака на карте", () => {
    render(
      <RepairProjectRouteMap
        r={DETAIL_FIXTURE_OWN_SHARED.r}
        viewer={DETAIL_FIXTURE_OWN_SHARED.viewer}
        navigator={NAVIGATOR_FIXTURE_ROUTE_MAP}
      />,
    );
    const legend = screen.getByTestId("rt-own-legend");
    expect(within(legend).getByText(/Делаю я · 1/)).toBeTruthy();
    expect(within(legend).getByText(/Я и другие · 1/)).toBeTruthy();
    expect(within(legend).getByText(/Делают другие · 1/)).toBeTruthy();
    const tags = screen.getAllByTestId("rt-track-who");
    expect(tags).toHaveLength(3);
    expect(tags.some((el) => el.getAttribute("data-own") === "mix")).toBe(true);
    const mix = tags.find((el) => el.getAttribute("data-own") === "mix");
    expect(mix?.querySelector("i")?.textContent).toContain("Павел Н.");
  });
});

describe("RepairProjectStagesTab ownership", () => {
  it("без поручений: плоский список без групп", () => {
    render(
      <RepairProjectStagesTab
        r={DETAIL_FIXTURE_ACTIVE.r}
        viewer={DETAIL_FIXTURE_ACTIVE.viewer}
        navigator={NAVIGATOR_FIXTURE_ROUTE_MAP}
      />,
    );
    expect(screen.queryByTestId("rt-stages-mine")).toBeNull();
    expect(screen.queryByTestId("rt-stages-mix")).toBeNull();
    expect(screen.queryByTestId("rt-stages-team")).toBeNull();
    expect(screen.queryByTestId("rt-stage-own")).toBeNull();
  });

  it("три группы при shared проекте", () => {
    render(
      <RepairProjectStagesTab
        r={DETAIL_FIXTURE_OWN_SHARED.r}
        viewer={DETAIL_FIXTURE_OWN_SHARED.viewer}
        navigator={NAVIGATOR_FIXTURE_ROUTE_MAP}
      />,
    );
    expect(screen.getByTestId("rt-stages-mine")).toBeTruthy();
    expect(screen.getByTestId("rt-stages-mix")).toBeTruthy();
    expect(screen.getByTestId("rt-stages-team")).toBeTruthy();
    expect(screen.getAllByTestId("rt-stage-own")).toHaveLength(3);
    const teamCard = screen.getByTestId("rt-stage-L1-8");
    expect(teamCard.className).toContain("is-own-team");
  });

  it("исполнитель: нет группы «Делают другие»", () => {
    render(
      <RepairProjectStagesTab
        r={DETAIL_FIXTURE_OWN_EXECUTOR.r}
        viewer={DETAIL_FIXTURE_OWN_EXECUTOR.viewer}
        navigator={NAVIGATOR_FIXTURE_ROUTE_MAP}
      />,
    );
    expect(screen.queryByTestId("rt-stages-team")).toBeNull();
    expect(screen.queryByTestId("rt-stages-mix")).toBeNull();
    expect(screen.queryByTestId("rt-stage-own")).toBeNull();
  });
});