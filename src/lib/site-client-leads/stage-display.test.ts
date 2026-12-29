import { describe, expect, it } from "vitest";
import { siteClientLeadStageDisplay } from "@/lib/site-client-leads/stage-display";

describe("siteClientLeadStageDisplay", () => {
  it("maps site navigator stage codes (case-insensitive) and passes unknown through", () => {
    expect(siteClientLeadStageDisplay("full")).toBe("Полный ремонт");
    expect(siteClientLeadStageDisplay("FULL")).toBe("Полный ремонт");
    expect(siteClientLeadStageDisplay("FURNITURE")).toBe("Мебель и декор");
    expect(siteClientLeadStageDisplay("CUSTOM_STAGE")).toBe("CUSTOM_STAGE");
  });

  it("maps comma-separated codes like on the site", () => {
    expect(siteClientLeadStageDisplay("ROUGH,ENGINEERING")).toBe("Черновые работы, Инженерные");
  });
});