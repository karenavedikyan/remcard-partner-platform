import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { BusinessOwnerHomeDashboard } from "./BusinessOwnerHomeDashboard";

vi.mock("@/lib/api-client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api-client")>();
  return {
    ...actual,
    remcardFetch: vi.fn(() => Promise.resolve({ partnerships: [] })),
  };
});

vi.mock("@/components/profile/ProfileBranchContextSwitcher", () => ({
  ProfileBranchContextSwitcher: () => <div data-testid="branch-switcher" />,
}));

describe("BusinessOwnerHomeDashboard org-staff-view", () => {
  it("uses lead home tiles instead of legacy stat row", async () => {
    render(
      <BusinessOwnerHomeDashboard partnerType="STORE" homeAccessMode="org-staff-view" />,
    );
    expect(screen.getByRole("heading", { name: /Начните с продажи/i })).toBeTruthy();
    await waitFor(() => expect(screen.getByTestId("ld-home")).toBeTruthy());
    expect(screen.queryByText("С чего начать")).toBeNull();
    expect(screen.queryByText("Продажи сегодня")).toBeNull();
  });

  it("lists door calculator in lead-home rest row when present in nav", async () => {
    render(
      <BusinessOwnerHomeDashboard
        partnerType="COMPANY"
        homeAccessMode="org-staff-view"
        showDoorCalculatorEntry
      />,
    );
    await waitFor(() => expect(screen.getByTestId("ld-mini-calc")).toBeTruthy());
    expect(screen.getByTestId("ld-mini-calc")).toHaveAttribute(
      "href",
      "/doors-calculator",
    );
  });
});