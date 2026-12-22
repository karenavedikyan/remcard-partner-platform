import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RepairProjectMaterialRequestPublicView } from "@/components/repair-projects/purchases/RepairProjectMaterialRequestPublicView";
import {
  fetchPublicMaterialRequest,
  postPublicMaterialRequestReply,
} from "@/lib/repair-projects/api";
import snapshot from "@/lib/repair-projects/fixtures/material-request-public.snapshot.json";
import type { PublicMaterialRequestResponse } from "@/lib/repair-projects/purchase-types";

vi.mock("@/lib/repair-projects/api", () => ({
  fetchPublicMaterialRequest: vi.fn(),
  postPublicMaterialRequestReply: vi.fn(),
}));

describe("RepairProjectMaterialRequestPublicView layout markup", () => {
  beforeEach(() => {
    vi.mocked(fetchPublicMaterialRequest).mockResolvedValue(
      snapshot as PublicMaterialRequestResponse,
    );
    vi.mocked(postPublicMaterialRequestReply).mockResolvedValue({
      reply: {
        id: "r1",
        sellerName: "Test",
        via: "link",
        lines: [],
        deliveryRub: null,
        readyDays: 2,
        note: null,
        declined: false,
        declineReason: null,
        totals: { positions: 1, inStock: 1, goods: 0, delivery: 0, total: 0 },
        createdAt: "2026-12-01T00:00:00.000Z",
      },
    });
  });

  it("renders position fields in .rt-mr-fields with .field labels", async () => {
    render(<RepairProjectMaterialRequestPublicView token="layout-test" />);
    const form = await screen.findByTestId("rt-mr-form");
    const row = within(form).getByTestId("rt-mr-row-0");
    expect(row.querySelector(".rt-mr-fields")).toBeTruthy();
    const price = within(form).getByTestId("rt-mr-price-0");
    expect(price.closest("label")?.className).toMatch(/\bfield\b/);
    const stock = within(form).getByTestId("rt-mr-stock-0");
    expect(stock.closest("label")?.className).toMatch(/\bfield\b/);
  });

  it("uses compact specialist meta block on the sheet column", async () => {
    render(<RepairProjectMaterialRequestPublicView token="layout-test" />);
    const sheet = await screen.findByTestId("rt-mr-sheet");
    expect(sheet.className).toMatch(/rt-mr-sheet/);
    expect(sheet.querySelector(".rt-mr-dl dt")?.textContent).toBe("Специалист");
  });

  it("ties page title number to № with a non-breaking space", async () => {
    render(<RepairProjectMaterialRequestPublicView token="layout-test" />);
    const h1 = await screen.findByRole("heading", { level: 1 });
    expect(h1.textContent).toBe(`Заявка на материалы №\u00a0${snapshot.sheet.number}`);
  });

  it("shows sender brand in the sheet header", async () => {
    render(<RepairProjectMaterialRequestPublicView token="layout-test" />);
    const sheet = await screen.findByTestId("rt-mr-sheet");
    const brand = within(sheet).getByTestId("rt-kp-brand");
    expect(brand.textContent).toContain("ООО «Демо Ремонт»");
  });
});