import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { RepairProjectDraftRow } from "@/components/repair-projects/lifecycle/RepairProjectDraftRow";
import "@/components/repair-projects/repair-projects.global.css";

const draft = {
  id: "dr-1",
  title: "Квартира 60 м²",
  offerId: "off-1",
  wizard: { step: 3 },
  updatedAt: "2026-12-11T12:00:00Z",
  offerNumber: "КП-014",
  offerStatus: "draft",
};

describe("RepairProjectDraftRow", () => {
  it.each([390, 1386])("shows prototype row at %ipx", (width) => {
    Object.defineProperty(window, "innerWidth", { value: width, configurable: true });
    render(
      <RepairProjectDraftRow draft={draft} onResume={vi.fn()} onDelete={vi.fn()} />,
    );
    expect(screen.getByTestId("rt-draft-row")).toBeTruthy();
    expect(screen.getByText(/Черновик: Квартира 60 м²/)).toBeTruthy();
    expect(screen.getByTestId("rt-draft-resume")).toHaveTextContent("Продолжить");
    expect(screen.getByTestId("rt-draft-del")).toHaveTextContent("Удалить черновик");
  });

  it("shows localized offer status for sent without latin slug", () => {
    render(
      <RepairProjectDraftRow
        draft={{ ...draft, offerNumber: "КП-004", offerStatus: "sent" }}
        onResume={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    expect(screen.getByText(/КП № КП-004, отправлено на согласование/)).toBeTruthy();
    expect(screen.queryByText(/, sent/)).toBeNull();
  });

  it("omits unknown offer status label", () => {
    render(
      <RepairProjectDraftRow
        draft={{ ...draft, offerNumber: "КП-099", offerStatus: "unknown" }}
        onResume={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    expect(screen.getByText(/КП № КП-099\./)).toBeTruthy();
    expect(screen.queryByText(/unknown/)).toBeNull();
  });

  it("fires resume and delete", async () => {
    const user = userEvent.setup();
    const onResume = vi.fn();
    const onDelete = vi.fn();
    render(<RepairProjectDraftRow draft={draft} onResume={onResume} onDelete={onDelete} />);
    await user.click(screen.getByTestId("rt-draft-resume"));
    await user.click(screen.getByTestId("rt-draft-del"));
    expect(onResume).toHaveBeenCalledWith("dr-1");
    expect(onDelete).toHaveBeenCalledWith("dr-1");
  });
});