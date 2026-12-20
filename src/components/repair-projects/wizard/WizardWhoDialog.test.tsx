import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { WizardWhoDialog } from "@/components/repair-projects/wizard/WizardWhoDialog";
import { personKeyFromAssignee } from "@/lib/repair-projects/wizard-assignment-logic";
import type { RepairNavigatorStage } from "@/lib/repair-projects/wizard-types";

const stages: RepairNavigatorStage[] = [
  {
    id: "L1-7",
    title: "Инженерия",
    icon: "zap",
    works: [
      { id: "w1", name: "Электрика", calc: [] },
      { id: "w2", name: "Сантехника", calc: [] },
    ],
  },
];

const works = new Set(["w1", "w2"]);

const baseProps = {
  open: true,
  stages,
  works,
  assignees: {} as Record<string, import("@/lib/repair-projects/wizard-types").WizardWorkAssignee>,
  assigneeSees: {},
  onClose: vi.fn(),
  onSave: vi.fn(),
};

describe("WizardWhoDialog", () => {
  it("hides rt-sees when «Я сам» is selected on stage dialog", () => {
    render(
      <WizardWhoDialog
        {...baseProps}
        target={{ mode: "stage", stageId: "L1-7" }}
      />,
    );
    expect(screen.getByTestId("rt-who-me")).toBeChecked();
    expect(screen.queryByTestId("rt-sees")).toBeNull();
  });

  it("shows rt-sees after «Что поручаете» for link master with both unchecked", async () => {
    const user = userEvent.setup();
    render(
      <WizardWhoDialog
        {...baseProps}
        target={{ mode: "stage", stageId: "L1-7" }}
      />,
    );
    await user.click(screen.getByTestId("rt-who-link"));
    const form = screen.getByTestId("rt-wiz-who-form");
    const blocks = form.querySelectorAll(".rt-assign-block");
    const sees = screen.getByTestId("rt-sees");
    const note = form.querySelector(".rt-assign-note");
    expect(blocks.length).toBeGreaterThanOrEqual(2);
    expect(blocks[1]?.nextElementSibling).toBe(sees);
    expect(sees.nextElementSibling).toBe(note);
    const boxes = screen.getAllByRole("checkbox", { name: /Заказчик|Сумма/ });
    expect(boxes[0]).not.toBeChecked();
    expect(boxes[1]).not.toBeChecked();
  });

  it("defaults both sees on for find partner", async () => {
    const user = userEvent.setup();
    render(
      <WizardWhoDialog
        {...baseProps}
        target={{ mode: "stage", stageId: "L1-7" }}
      />,
    );
    await user.click(screen.getByTestId("rt-who-find"));
    const boxes = screen.getAllByRole("checkbox", { name: /Заказчик|Сумма/ });
    expect(boxes[0]).toBeChecked();
    expect(boxes[1]).toBeChecked();
  });

  it("restores saved sees for person with prior assignment", async () => {
    const user = userEvent.setup();
    const partner = {
      kind: "partner" as const,
      partnerPublicId: "pp-1",
      name: "Партнёр",
    };
    const key = personKeyFromAssignee(partner);
    render(
      <WizardWhoDialog
        {...baseProps}
        assignees={{ w1: partner }}
        assigneeSees={{ [key]: { customer: true, amount: false } }}
        target={{ mode: "stage", stageId: "L1-7" }}
      />,
    );
    await user.click(screen.getByText("Партнёр"));
    const boxes = screen.getAllByRole("checkbox", { name: /Заказчик|Сумма/ });
    expect(boxes[0]).toBeChecked();
    expect(boxes[1]).not.toBeChecked();
  });

  it("keeps link name when works Set identity changes during edit", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    const { rerender } = render(
      <WizardWhoDialog
        {...baseProps}
        onSave={onSave}
        works={works}
        target={{ mode: "stage", stageId: "L1-7" }}
      />,
    );
    await user.click(screen.getByTestId("rt-who-link"));
    await user.type(screen.getByLabelText("Имя мастера"), "Сергей");
    rerender(
      <WizardWhoDialog
        {...baseProps}
        onSave={onSave}
        works={new Set(works)}
        target={{ mode: "stage", stageId: "L1-7" }}
      />,
    );
    expect(screen.getByLabelText("Имя мастера")).toHaveValue("Сергей");
    expect(screen.getByTestId("rt-who-link")).toBeChecked();
    await user.click(screen.getByTestId("rt-wiz-who-save"));
    const saved = onSave.mock.calls[0]?.[0] as Record<string, { kind: string; displayName?: string }>;
    expect(saved?.w1).toEqual({ kind: "link", displayName: "Сергей" });
  });

  it("saves sees to assigneeSees on submit", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    render(
      <WizardWhoDialog
        {...baseProps}
        onSave={onSave}
        target={{ mode: "stage", stageId: "L1-7" }}
      />,
    );
    await user.click(screen.getByTestId("rt-who-link"));
    await user.type(screen.getByLabelText("Имя мастера"), "Сергей");
    await user.click(screen.getByTestId("rt-wiz-who-save"));
    expect(onSave).toHaveBeenCalled();
    const [, sees] = onSave.mock.calls[0]!;
    expect(sees).toEqual({
      [personKeyFromAssignee({ kind: "link", displayName: "Сергей" })]: {
        customer: false,
        amount: false,
      },
    });
  });

  it("does not reset sees after manual edit when switching person", async () => {
    const user = userEvent.setup();
    const petr = {
      kind: "partner" as const,
      partnerPublicId: "pp-1",
      name: "Пётр",
    };
    const anna = {
      kind: "partner" as const,
      partnerPublicId: "pp-2",
      name: "Анна",
    };
    const petrKey = personKeyFromAssignee(petr);
    const annaKey = personKeyFromAssignee(anna);
    render(
      <WizardWhoDialog
        {...baseProps}
        assignees={{ w1: petr, w2: anna }}
        assigneeSees={{
          [petrKey]: { customer: true, amount: false },
          [annaKey]: { customer: false, amount: true },
        }}
        target={{ mode: "stage", stageId: "L1-7" }}
      />,
    );
    await user.click(screen.getByText("Пётр"));
    let boxes = screen.getAllByRole("checkbox", { name: /Заказчик|Сумма/ });
    expect(boxes[0]).toBeChecked();
    expect(boxes[1]).not.toBeChecked();
    await user.click(screen.getByText("Анна"));
    boxes = screen.getAllByRole("checkbox", { name: /Заказчик|Сумма/ });
    expect(boxes[0]).not.toBeChecked();
    expect(boxes[1]).toBeChecked();
    await user.click(boxes[0]!);
    await user.click(screen.getByText("Пётр"));
    boxes = screen.getAllByRole("checkbox", { name: /Заказчик|Сумма/ });
    expect(boxes[0]).toBeChecked();
    expect(boxes[1]).toBeChecked();
  });
});