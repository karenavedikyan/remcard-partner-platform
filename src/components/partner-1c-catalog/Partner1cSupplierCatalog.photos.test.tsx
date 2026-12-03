import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { getLegalSiteUrl } from "@/lib/auth-config";
import { SupplierCatalogModelThumb } from "./Partner1cSupplierCatalog";

describe("SupplierCatalogModelThumb", () => {
  const prev = process.env.NEXT_PUBLIC_REMCARD_SITE_URL;

  beforeEach(() => {
    process.env.NEXT_PUBLIC_REMCARD_SITE_URL = "https://remcard.ru";
  });

  afterEach(() => {
    if (prev === undefined) delete process.env.NEXT_PUBLIC_REMCARD_SITE_URL;
    else process.env.NEXT_PUBLIC_REMCARD_SITE_URL = prev;
  });

  it("renders relative catalog-media photoUrl as absolute site URL", () => {
    render(<SupplierCatalogModelThumb photoUrl="/api/catalog-media/abc/preview" />);
    const img = screen.getByTestId("pc-sup-thumb");
    expect(img.getAttribute("src")).toBe(`${getLegalSiteUrl()}/api/catalog-media/abc/preview`);
  });

  it("leaves absolute https photoUrl unchanged", () => {
    const abs = "https://cdn.example.com/model.jpg";
    render(<SupplierCatalogModelThumb photoUrl={abs} />);
    expect(screen.getByTestId("pc-sup-thumb").getAttribute("src")).toBe(abs);
  });

  it("shows pc-thumb--none placeholder when image fails to load", () => {
    render(<SupplierCatalogModelThumb photoUrl="/api/catalog-media/abc/preview" />);
    fireEvent.error(screen.getByTestId("pc-sup-thumb"));
    expect(screen.getByTestId("pc-sup-thumb-none").className).toMatch(/pc-thumb--none/);
    expect(screen.queryByTestId("pc-sup-thumb")).toBeNull();
  });

  it("shows placeholder when photoUrl is missing", () => {
    render(<SupplierCatalogModelThumb photoUrl={null} />);
    expect(screen.getByTestId("pc-sup-thumb-none")).toBeTruthy();
  });
});
