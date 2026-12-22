import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RepairProjectMaterialRequestRemcardSellers } from "@/components/repair-projects/purchases/RepairProjectMaterialRequestRemcardSellers";
import {
  MATERIAL_REQUEST_NO_SELLERS_IN_CITY,
  MATERIAL_REQUEST_SELLERS_LOADING,
} from "@/lib/repair-projects/material-request-sellers-ui";
import type { MaterialRequestDto, MaterialRequestSellerOption } from "@/lib/repair-projects/purchase-types";

const sellers: MaterialRequestSellerOption[] = [
  { id: "sl1", name: "Стройбаза", city: "Краснодар", about: "Черновые материалы", logoUrl: null },
  { id: "sl2", name: "ЭлектроСантех", city: "Краснодар", about: "Электрика", logoUrl: null },
];

const request = (partial: Partial<MaterialRequestDto> = {}): MaterialRequestDto => ({
  id: "req1",
  number: "ЗМ-021",
  sender: { name: "ООО «Демо»", logoUrl: null },
  status: "draft",
  fulfillment: "delivery",
  needDate: null,
  comment: null,
  lines: [],
  sentSellerIds: [],
  eventLog: [],
  replies: [],
  chosenReplyId: null,
  brief: "",
  touched: false,
  sentAt: null,
  publicToken: null,
  linkRevoked: false,
  ...partial,
});

function renderBlock(
  props: Partial<Parameters<typeof RepairProjectMaterialRequestRemcardSellers>[0]> = {},
) {
  return render(
    <RepairProjectMaterialRequestRemcardSellers
      sellers={sellers}
      sellersLoadState="ready"
      request={request()}
      pickedSellerIds={new Set()}
      dispatchedSellerIds={new Set()}
      canEdit
      busy={false}
      onToggleSeller={vi.fn()}
      onSendSellers={vi.fn()}
      {...props}
    />,
  );
}

describe("RepairProjectMaterialRequestRemcardSellers", () => {
  afterEach(() => cleanup());

  it("lists sellers and toggles selection", () => {
    const onToggleSeller = vi.fn();
    renderBlock({ onToggleSeller });
    expect(screen.getByTestId("rt-req-sellers")).toBeTruthy();
    fireEvent.click(screen.getByTestId("rt-req-seller-sl1"));
    expect(onToggleSeller).toHaveBeenCalledWith("sl1", true);
  });

  it("calls send when button clicked", () => {
    const onSendSellers = vi.fn();
    renderBlock({
      onSendSellers,
      pickedSellerIds: new Set(["sl1"]),
    });
    fireEvent.click(screen.getByTestId("rt-req-send-sellers"));
    expect(onSendSellers).toHaveBeenCalled();
  });

  it("shows empty city message only when load ready and list empty", () => {
    renderBlock({ sellers: [], sellersLoadState: "ready" });
    expect(screen.getByTestId("rt-req-sellers-empty").textContent).toBe(
      MATERIAL_REQUEST_NO_SELLERS_IN_CITY,
    );
    expect(screen.queryByTestId("rt-req-send-sellers")).toBeNull();
    expect(screen.queryByTestId("rt-req-sellers-loading")).toBeNull();
  });

  it("shows loading state without empty message", () => {
    renderBlock({ sellers: [], sellersLoadState: "loading" });
    expect(screen.getByTestId("rt-req-sellers-loading").textContent).toBe(
      MATERIAL_REQUEST_SELLERS_LOADING,
    );
    expect(screen.queryByTestId("rt-req-sellers-empty")).toBeNull();
  });

  it("shows error state without empty message", () => {
    renderBlock({ sellers: [], sellersLoadState: "error" });
    expect(screen.getByTestId("rt-req-sellers-error")).toBeTruthy();
    expect(screen.queryByTestId("rt-req-sellers-empty")).toBeNull();
  });

  it("locks dispatched seller checkbox", () => {
    renderBlock({
      pickedSellerIds: new Set(["sl1"]),
      dispatchedSellerIds: new Set(["sl1"]),
    });
    expect(screen.getByTestId("rt-req-seller-sl1")).toBeDisabled();
    expect(screen.getByTestId("rt-req-seller-sl2")).not.toBeDisabled();
  });

  it("hides send when canEdit is false", () => {
    renderBlock({ canEdit: false });
    expect(screen.getByTestId("rt-req-sellers")).toBeTruthy();
    expect(screen.queryByTestId("rt-req-send-sellers")).toBeNull();
    expect(screen.getByTestId("rt-req-seller-sl1")).toBeDisabled();
  });

  it("shows waiting status for dispatched seller", () => {
    renderBlock({
      request: request({ status: "sent", sentSellerIds: ["sl1"] }),
      pickedSellerIds: new Set(["sl1"]),
      dispatchedSellerIds: new Set(["sl1"]),
    });
    expect(screen.getByText("Ждём ответа")).toBeTruthy();
  });
});