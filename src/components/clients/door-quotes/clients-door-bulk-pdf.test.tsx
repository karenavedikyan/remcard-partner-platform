/**
 * @vitest-environment jsdom
 */
import { render, screen } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { encodeOfferPayload } from "@/lib/doorCalculator/offer";
import { buildCalcCrewTaskDeskOfferPayload } from "@/lib/organization-calc-crew-tasks/desk-offer";
import type { OrganizationCalcCrewTaskListItem } from "@/lib/organization-calc-crew-tasks/types";
import {
  DOOR_DESK_BULK_PDF_SESSION_KEY,
  writeDoorDeskBulkPdfSession,
} from "@/lib/organization-door-desk-lifecycle/bulk-pdf-session";
import { DoorOfferBulkPrintPage } from "@/components/doorCalculator/DoorOfferBulkPrintPage";

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) =>
    createElement("a", { href }, children),
}));

const taskStub = (id: string): OrganizationCalcCrewTaskListItem => ({
  id,
  quoteId: null,
  orderNo: null,
  title: `Задание ${id}`,
  client: "Клиент",
  place: "Адрес",
  context: "",
  executor: "Бригада",
  status: "new",
  total: 1200,
  works: [{ name: "Монтаж", qty: 1, unit: "шт", price: 1200 }],
  token: "tok",
  createdAt: "2026-01-01",
  updatedAt: "2026-01-01",
  archivedAt: null,
  deletedAt: null,
  purgeAt: null,
  daysLeft: null,
});

describe("door desk bulk pdf print page", () => {
  afterEach(() => {
    sessionStorage.removeItem(DOOR_DESK_BULK_PDF_SESSION_KEY);
  });

  it("renders two documents for two selected entries", () => {
    const payloadA = buildCalcCrewTaskDeskOfferPayload(taskStub("t1"), "");
    const payloadB = buildCalcCrewTaskDeskOfferPayload(taskStub("t2"), "");
    writeDoorDeskBulkPdfSession({
      docs: [
        { id: "t1", title: "Задание t1", payload: payloadA },
        { id: "t2", title: "Задание t2", payload: payloadB },
      ],
      problems: [],
    });

    render(<DoorOfferBulkPrintPage initialPartner={null} />);

    expect(screen.getByTestId("door-offer-bulk-docs")).toBeTruthy();
    expect(screen.getByTestId("door-offer-bulk-doc-t1")).toBeTruthy();
    expect(screen.getByTestId("door-offer-bulk-doc-t2")).toBeTruthy();
    expect(document.querySelectorAll(".door-offer-bulk__doc .page").length).toBe(2);
    expect(screen.getByTestId("door-offer-bulk-print")).toHaveTextContent(
      "Печать / Сохранить PDF",
    );
    expect(encodeOfferPayload(payloadA)).toBeTruthy();
  });
});