import { describe, expect, it } from "vitest";
import {
  computeOfferPdfSliceBounds,
  offerPdfPageCountFromSliceBounds,
} from "@/lib/repair-projects/offer-pdf-slices";

describe("computeOfferPdfSliceBounds", () => {
  const pageH = 100;

  it("keeps short sheet on one page", () => {
    const bounds = computeOfferPdfSliceBounds(80, pageH, []);
    expect(bounds).toEqual([0, 80]);
    expect(offerPdfPageCountFromSliceBounds(bounds)).toBe(1);
  });

  it("does not cut through an avoid block", () => {
    const blocks = [{ top: 85, bottom: 110 }];
    const bounds = computeOfferPdfSliceBounds(200, pageH, blocks);
    expect(bounds[0]).toBe(0);
    expect(bounds[1]).toBe(85);
    expect(bounds[2]).toBe(200);
    expect(bounds.length).toBe(3);
    expect(offerPdfPageCountFromSliceBounds(bounds)).toBe(2);
  });

  it("merges a tiny trailing slice into the previous page", () => {
    const blocks = [{ top: 85, bottom: 110 }];
    const bounds = computeOfferPdfSliceBounds(200, 100, blocks);
    expect(bounds).toEqual([0, 85, 200]);
  });

  it("moves a block that does not fit in the remainder to the next page", () => {
    const blocks = [{ top: 92, bottom: 104 }];
    const bounds = computeOfferPdfSliceBounds(180, pageH, blocks);
    expect(bounds).toEqual([0, 92, 180]);
  });
});