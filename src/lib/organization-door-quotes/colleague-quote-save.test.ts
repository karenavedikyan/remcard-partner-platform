import { describe, expect, it } from "vitest";
import { resolveDoorQuoteClient } from "@/lib/organization-door-quotes/copy";

/** Как в persistColleagueQuote: без заказчика — черновик. */
function colleagueQuoteUsesDraft(obj: { client: string; phone: string }): boolean {
  return !resolveDoorQuoteClient(obj);
}

describe("colleagueQuoteUsesDraft", () => {
  it("без заказчика сохраняет черновиком", () => {
    expect(colleagueQuoteUsesDraft({ client: "", phone: "" })).toBe(true);
  });

  it("с заказчиком сохраняет как просчёт", () => {
    expect(colleagueQuoteUsesDraft({ client: "Анна", phone: "" })).toBe(false);
    expect(colleagueQuoteUsesDraft({ client: "", phone: "+7900" })).toBe(false);
  });
});