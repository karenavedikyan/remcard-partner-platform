import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { resolveCatalogMediaUrl, resolveCatalogMediaUrls } from "./catalog-media-url";

describe("resolveCatalogMediaUrl", () => {
  const prev = process.env.NEXT_PUBLIC_REMCARD_SITE_URL;

  beforeEach(() => {
    process.env.NEXT_PUBLIC_REMCARD_SITE_URL = "https://remcard.ru";
  });

  afterEach(() => {
    if (prev === undefined) delete process.env.NEXT_PUBLIC_REMCARD_SITE_URL;
    else process.env.NEXT_PUBLIC_REMCARD_SITE_URL = prev;
  });

  it("prefixes catalog-media paths with public site origin", () => {
    expect(resolveCatalogMediaUrl("/api/catalog-media/abc/preview")).toBe(
      "https://remcard.ru/api/catalog-media/abc/preview",
    );
  });

  it("leaves absolute URLs unchanged", () => {
    const abs = "https://cdn.example.com/x.jpg";
    expect(resolveCatalogMediaUrl(abs)).toBe(abs);
  });

  it("leaves local fixture paths on same origin", () => {
    expect(resolveCatalogMediaUrl("/catalog-fixture/p004-0.webp")).toBe(
      "/catalog-fixture/p004-0.webp",
    );
  });

  it("maps arrays", () => {
    expect(
      resolveCatalogMediaUrls(["/api/catalog-media/a/preview", "/catalog-fixture/b.webp"]),
    ).toEqual(["https://remcard.ru/api/catalog-media/a/preview", "/catalog-fixture/b.webp"]);
  });
});