import { describe, expect, it } from "vitest";
import {
  offerPdfDownloadFilename,
  offerPdfPageCountForCanvas,
  pickOfferSheetElement,
} from "@/lib/repair-projects/offer-pdf";

describe("offerPdfDownloadFilename", () => {
  it("does not duplicate КП- prefix when already present", () => {
    expect(offerPdfDownloadFilename("КП-014")).toBe("КП-014.pdf");
    expect(offerPdfDownloadFilename("кп-007")).toBe("кп-007.pdf");
  });

  it("adds КП- when missing and strips invalid path characters", () => {
    expect(offerPdfDownloadFilename("007")).toBe("КП-007.pdf");
    expect(offerPdfDownloadFilename('bad/name:001')).toBe("КП-bad-name-001.pdf");
    expect(offerPdfDownloadFilename("  ")).toBe("КП-без-номера.pdf");
  });
});

describe("pickOfferSheetElement", () => {
  it("returns article.rt-kp inside host", () => {
    const host = document.createElement("div");
    const sheet = document.createElement("article");
    sheet.className = "rt-kp";
    host.append(sheet);
    expect(pickOfferSheetElement(host)).toBe(sheet);
  });

  it("returns element when host is rt-kp", () => {
    const sheet = document.createElement("article");
    sheet.className = "rt-kp";
    expect(pickOfferSheetElement(sheet)).toBe(sheet);
  });

  it("returns null when missing", () => {
    expect(pickOfferSheetElement(null)).toBeNull();
    expect(pickOfferSheetElement(document.createElement("div"))).toBeNull();
  });
});

describe("offerPdfPageCountForCanvas", () => {
  it("counts A4 pages from canvas height", () => {
    const width = 800;
    const onePageHeight = (275 * width) / 184;
    expect(offerPdfPageCountForCanvas({ width, height: onePageHeight })).toBe(1);
    expect(offerPdfPageCountForCanvas({ width, height: onePageHeight * 2.1 })).toBe(3);
  });
});