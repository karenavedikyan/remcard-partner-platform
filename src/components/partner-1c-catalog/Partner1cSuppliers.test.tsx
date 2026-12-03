import { render, screen, waitFor } from "@testing-library/react";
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
  });

  it("renders suppliers tab without invite/orders sections", async () => {
    render(<Partner1cSuppliersTab onOpenCatalog={() => undefined} />);
    await waitFor(() => expect(screen.getByTestId("pc-sup-open-tandoor")).toBeTruthy());
    expect(screen.queryByTestId("pc-sup-invite")).toBeNull();
    expect(screen.queryByTestId("pc-sup-orders")).toBeNull();
    expect(screen.getByTestId("pc-sup-how").textContent).not.toMatch(/Заказ поставщику/i);
  });

  it("shows Open catalog button and Russian category labels when models exist", async () => {
    render(<Partner1cSuppliersTab onOpenCatalog={() => undefined} />);
    const openBtn = await screen.findByTestId("pc-sup-open-tandoor");
    expect(openBtn.textContent).toMatch(/Открыть каталог/);
    expect(openBtn.className).toMatch(/btn/);
    expect(openBtn.className).toMatch(/primary/);
    const cats = screen.getByTestId("pc-sup-cats");
    expect(cats.textContent).toMatch(/Двери/);
    expect(cats.textContent).toMatch(/Фурнитура и замки/);
    expect(cats.textContent).not.toMatch(/\bdoors\b/);
    expect(cats.textContent).not.toMatch(/\bhandles\b/);
    const card = screen.getByTestId("pc-sup-tandoor");
    expect(card.textContent).toMatch(/Двери/);
    expect(card.textContent).toMatch(/Фурнитура и замки/);
    expect(card.textContent).not.toMatch(/\bdoors\b/);
  });

  it("shows suppliers tab only for manage when suppliers API is available", async () => {
    const snap = fetchPartnerCatalogSnapshot(fixtureOptovikOwnerProContext());
    render(<Partner1cCatalogWorkspace snapshot={snap} canReload={false} />);
    await waitFor(() => expect(screen.getByTestId("pc-tab-suppliers")).toBeTruthy());
  });

  it("lists wire models with addStateLabel", async () => {
    const { fixtureSupplierCatalog } = await import("@/lib/partner-catalog-suppliers/fixtures");
    const model = fixtureSupplierCatalog("tandoor")!.models.find((m) => m.addState === "free");
    expect(model?.addStateLabel).toBe("Можно добавить");
    expect(model?.modelId).toBeTruthy();
  });
});