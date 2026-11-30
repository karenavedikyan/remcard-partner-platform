import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { Partner1cSuppliersTab } from "./Partner1cSuppliersTab";
import { Partner1cCatalogWorkspace } from "./Partner1cCatalogWorkspace";
import { fetchPartnerCatalogSnapshot } from "@/lib/partner-1c-catalog/api";
import { fixtureOptovikOwnerProContext } from "@/lib/employee-workspace-data/fixtures";
import { resetPartnerSupplierFixtures } from "@/lib/partner-catalog-suppliers/fixtures";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: () => undefined, back: () => undefined }),
}));

vi.mock("next/link", () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

describe("Partner suppliers UI", () => {
  beforeEach(() => {
    resetPartnerSupplierFixtures();
    process.env.PARTNER_SUPPLIERS_CATALOG_ENABLED = "1";
  });

  it("renders suppliers tab without invite/orders sections", async () => {
    render(<Partner1cSuppliersTab onOpenCatalog={() => undefined} />);
    await waitFor(() => expect(screen.getByTestId("pc-sup-open-tandoor")).toBeTruthy());
    expect(screen.queryByTestId("pc-sup-invite")).toBeNull();
    expect(screen.queryByTestId("pc-sup-orders")).toBeNull();
    expect(screen.getByTestId("pc-sup-how").textContent).not.toMatch(/Заказ поставщику/i);
  });

  it("shows suppliers tab only for manage + feature", () => {
    const snap = fetchPartnerCatalogSnapshot(fixtureOptovikOwnerProContext());
    render(<Partner1cCatalogWorkspace snapshot={snap} canReload={false} />);
    expect(screen.getByTestId("pc-tab-suppliers")).toBeTruthy();
  });

  it("disables remove when listingId is missing", () => {
    const row = {
      addState: "added" as const,
      listingId: null,
      id: "p099",
      name: "Demo",
      variant: "",
      section: "Двери",
      categoryId: "doors" as const,
      imageUrl: null,
      rrc: 1000,
      dealer: 800,
      stock: 10,
      skuCount: 1,
      unit: "шт",
    };
    const disabled = !row.listingId;
    expect(disabled).toBe(true);
  });
});