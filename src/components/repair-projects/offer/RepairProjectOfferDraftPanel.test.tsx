import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { RepairProjectOfferDraftPanel } from "@/components/repair-projects/offer/RepairProjectOfferDraftPanel";
import "@/components/repair-projects/repair-projects.global.css";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

describe("RepairProjectOfferDraftPanel", () => {
  it.each([390, 1386])("renders draft note and continue at %ipx", (width) => {
    Object.defineProperty(window, "innerWidth", { value: width, configurable: true });
    render(<RepairProjectOfferDraftPanel projectId="pr-draft" />);
    expect(screen.getByTestId("rt-offer-draft-note")).toBeTruthy();
    expect(screen.getByText(/КП сохранено в черновике проекта/)).toBeTruthy();
    expect(screen.getByTestId("rt-offer-continue")).toHaveTextContent("Продолжить: мои этапы");
  });
});