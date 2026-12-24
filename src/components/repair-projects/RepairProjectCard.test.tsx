import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RepairProjectCard } from "@/components/repair-projects/RepairProjectCard";
import type { RepairProjectCard as CardModel } from "@/lib/repair-projects/types";
import "@/components/repair-projects/repair-projects.global.css";

function card(partial: Partial<CardModel>): CardModel {
  return {
    id: "p1",
    name: "ЖК Солнечный",
    state: "active",
    scope: "whole",
    viewerRole: "lead",
    roleLabel: "Веду весь проект",
    leadName: null,
    customerTitle: null,
    currentStage: null,
    progress: 10,
    total: null,
    totalKind: null,
    estimateRange: null,
    finishDate: null,
    finishLabel: null,
    doneAt: null,
    myMoves: 0,
    plan: 0,
    spent: 0,
    canSeeMoney: true,
    canViewQuotes: true,
    ...partial,
  };
}

describe("RepairProjectCard rt-card-given", () => {
  it("shows mine and team labels", () => {
    render(<RepairProjectCard project={card({ ownStages: { me: 2, mix: 1, team: 4 } })} />);
    const el = screen.getByTestId("rt-card-given");
    expect(el.textContent).toContain("Я · 3 этапа");
    expect(el.textContent).toContain("Другие · 4 этапа");
  });

  it("shows all-team label when no mine stages", () => {
    render(<RepairProjectCard project={card({ ownStages: { me: 0, mix: 0, team: 5 } })} />);
    expect(screen.getByTestId("rt-card-given").textContent).toContain(
      "Всё делают другие · 5 этапов",
    );
  });

  it("hides label without team assignments", () => {
    render(<RepairProjectCard project={card({ ownStages: { me: 3, mix: 0, team: 0 } })} />);
    expect(screen.queryByTestId("rt-card-given")).toBeNull();
    render(<RepairProjectCard project={card({ ownStages: null })} />);
    expect(screen.queryByTestId("rt-card-given")).toBeNull();
  });
});