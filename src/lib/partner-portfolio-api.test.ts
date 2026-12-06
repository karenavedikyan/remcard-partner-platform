import { describe, expect, it } from "vitest";
import { parsePartnerPortfolioList } from "./partner-portfolio-api";

describe("parsePartnerPortfolioList", () => {
  it("parses array payload", () => {
    expect(
      parsePartnerPortfolioList([{ id: "a", imageUrl: "https://x/1.jpg" }]),
    ).toEqual([{ id: "a", imageUrl: "https://x/1.jpg", main: false }]);
  });

  it("parses items wrapper", () => {
    expect(
      parsePartnerPortfolioList({
        items: [{ id: "b", url: "https://x/2.jpg", main: true }],
      }),
    ).toEqual([{ id: "b", imageUrl: "https://x/2.jpg", main: true }]);
  });
});