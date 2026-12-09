import { describe, expect, it, vi } from "vitest";
import { scrollRepairProjectsSectionToTop } from "@/lib/repair-projects/scroll-section";

describe("scrollRepairProjectsSectionToTop", () => {
  it("scrolls window to top when no routes section", () => {
    const scrollTo = vi.fn();
    vi.stubGlobal("window", { scrollTo, document: { querySelector: () => null } });
    scrollRepairProjectsSectionToTop();
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "auto" });
    vi.unstubAllGlobals();
  });
});