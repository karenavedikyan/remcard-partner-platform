import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { Partner1cItemsTab } from "./Partner1cItemsTab";
import { buildPartnerModels, defaultPublicationState } from "@/lib/partner-1c-catalog/models";
import type { CatalogProductRaw } from "@/lib/partner-1c-catalog/types";
import { blank } from "@/lib/partner-1c-catalog/lk";
import { demoCatalogBranches } from "@/lib/partner-1c-catalog/demo-branches";

function product(id: string, patch: Partial<CatalogProductRaw> = {}): CatalogProductRaw {
  return {
    id,
    cat: "hardware",
    name: id,
    price: 1000,
    unit: "шт",
    imgs: [],
    seller: "optovik",
    avail: "in",
    ...patch,
  };
}

const ui = {
  q: "",
  sectionPath: "",
  status: "" as const,
  branch: "",
  low: false,
  f: blank(),
  selected: new Set(["only-nophoto", "placeholder-1"]),
  layout: "list" as const,
  full: false,
  showCost: false,
};

describe("Partner1cItemsTab bulk without photo", () => {
  it("enables bulk buttons with eligible counts and calls handler", () => {
    const models = buildPartnerModels([
      product("only-nophoto"),
      product("placeholder-1", { cabinetStatus: "placeholder" }),
      product("has-photo", { imgs: ["/a.webp"] }),
    ]);
    const onShow = vi.fn().mockResolvedValue(undefined);
    render(
      <Partner1cItemsTab
        models={models}
        publication={defaultPublicationState(demoCatalogBranches().map((b) => b.id))}
        catalogBranches={demoCatalogBranches()}
        manage
        priceType="РРЦ"
        ui={ui}
        onUi={() => {}}
        onPublication={() => {}}
        onOpenModel={() => {}}
        onShowWithoutPhoto={onShow}
      />,
    );
    const showBtn = screen.getByTestId("pc-bulk-show-without-photo");
    const hideBtn = screen.getByTestId("pc-bulk-hide-without-photo");
    expect(showBtn.textContent).toContain("· 1");
    expect(hideBtn.textContent).toContain("· 1");
    fireEvent.click(showBtn);
    expect(onShow).toHaveBeenCalledWith(["only-nophoto", "placeholder-1"], true);
  });

  it("disables bulk buttons when nothing eligible in selection", () => {
    const models = buildPartnerModels([product("has-photo", { imgs: ["/a.webp"] })]);
    render(
      <Partner1cItemsTab
        models={models}
        publication={defaultPublicationState()}
        catalogBranches={demoCatalogBranches()}
        manage
        priceType="РРЦ"
        ui={{ ...ui, selected: new Set(["has-photo"]) }}
        onUi={() => {}}
        onPublication={() => {}}
        onOpenModel={() => {}}
        onShowWithoutPhoto={vi.fn()}
      />,
    );
    expect(screen.getByTestId("pc-bulk-show-without-photo")).toBeDisabled();
    expect(screen.getByTestId("pc-bulk-hide-without-photo")).toBeDisabled();
  });
});