// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { MaterialRequestReplyForm } from "@/components/repair-projects/purchases/MaterialRequestReplyForm";
import { MATERIAL_REPLY_PRICE_MISS_MESSAGE } from "@/lib/repair-projects/material-reply-logic";
import type { PublicReplyLineDraft } from "@/lib/repair-projects/material-reply-logic";

const positions = [
  { key: "p1", group: "G", title: "One", qty: "1 шт" },
  { key: "p2", group: "G", title: "Two", qty: "2 шт" },
];

describe("MaterialRequestReplyForm validation", () => {
  it("blocks submit without price and highlights the row", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
  const lines: PublicReplyLineDraft[] = [
      { key: "p1", price: "100", stock: "yes", sub: "" },
      { key: "p2", price: "", stock: "yes", sub: "" },
    ];
    render(
      <MaterialRequestReplyForm
        positions={positions}
        fulfillment="pickup"
        sellerName="Seller"
        lines={lines}
        onLinesChange={() => {}}
        delivery=""
        onDeliveryChange={() => {}}
        days="1"
        onDaysChange={() => {}}
        note=""
        onNoteChange={() => {}}
        declineMode={false}
        onDeclineModeChange={() => {}}
        declineReason=""
        onDeclineReasonChange={() => {}}
        onSubmit={onSubmit}
      />,
    );
    await user.click(screen.getByTestId("rt-mr-send"));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent(MATERIAL_REPLY_PRICE_MISS_MESSAGE);
    expect(screen.getByTestId("rt-mr-row-1").className).toContain("is-miss");
  });

  it("submits when stock no is set without price", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <MaterialRequestReplyForm
        positions={positions}
        fulfillment="pickup"
        sellerName="Seller"
        lines={[
          { key: "p1", price: "100", stock: "yes", sub: "" },
          { key: "p2", price: "", stock: "no", sub: "" },
        ]}
        onLinesChange={() => {}}
        delivery=""
        onDeliveryChange={() => {}}
        days="1"
        onDaysChange={() => {}}
        note=""
        onNoteChange={() => {}}
        declineMode={false}
        onDeclineModeChange={() => {}}
        declineReason=""
        onDeclineReasonChange={() => {}}
        onSubmit={onSubmit}
      />,
    );
    await user.click(screen.getByTestId("rt-mr-send"));
    expect(onSubmit).toHaveBeenCalled();
  });
});