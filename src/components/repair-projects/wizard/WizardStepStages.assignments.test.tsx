import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { WizardStepStages } from "@/components/repair-projects/wizard/WizardStepStages";
import { freshWizardState } from "@/lib/repair-projects/wizard-mapper";
import type {
  RepairCalculatorRef,
  RepairEstimateResponse,
  RepairNavigatorRef,
} from "@/lib/repair-projects/wizard-types";
import "@/components/repair-projects/repair-projects.global.css";

const calc = {
  kinds: { foreman: { label: "Прораб", whole: true, works: ["electric", "paint"] } },
} as unknown as RepairCalculatorRef;

const navigator: RepairNavigatorRef = {
  objectType: "apartment-new",
  roomType: null,
  stages: [
    {
      id: "L1-7",
      title: "Инженерия",
      icon: "zap",
      works: [{ id: "electric", name: "Электрика", calc: [] }],
    },
    {
      id: "L1-8",
      title: "Отделка",
      icon: "paint",
      works: [{ id: "paint", name: "Покраска", calc: [] }],
    },
  ],
};

const estimate = {
  displayTotal: 1_000_000,
  min: 900_000,
  max: 1_100_000,
  dmin: 10,
  dmax: 20,
  planTouched: false,
  objectSummary: "Квартира",
  planBars: [],
} as RepairEstimateResponse;

describe("WizardStepStages assignments", () => {
  it("opens who dialog from stage button and shows hint", async () => {
    const user = userEvent.setup();
    const onOpenWhoForStage = vi.fn();
    const state = freshWizardState();
    const works = new Set(["electric", "paint"]);
    render(
      <WizardStepStages
        calc={calc}
        navigator={navigator}
        obj={state.obj}
        estimate={estimate}
        scope="whole"
        kind="foreman"
        works={works}
        workAssignees={{
          paint: { kind: "link", displayName: "Сергей" },
        }}
        stages={navigator.stages}
        onEditAnswers={() => {}}
        onScopeChange={() => {}}
        onKindChange={() => {}}
        onToggleWork={() => {}}
        onOpenWhoForStage={onOpenWhoForStage}
        onOpenWhoForPerson={() => {}}
        onOpenTeamLink={() => {}}
      />,
    );
    expect(screen.getByTestId("rt-wiz-who-hint")).toBeInTheDocument();
    const buttons = screen.getAllByTestId("rt-wiz-who");
    await user.click(buttons[1]!);
    expect(onOpenWhoForStage).toHaveBeenCalledWith("L1-8");
    const finishBtn = buttons.find((b) => b.textContent?.includes("Сергей"));
    expect(finishBtn).toBeDefined();
  });
});