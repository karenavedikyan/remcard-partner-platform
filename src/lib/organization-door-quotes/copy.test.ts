// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  doorQuoteOpeningsMeta,
  resolveDoorQuoteClient,
} from "@/lib/organization-door-quotes/copy";

describe("organization door quotes copy", () => {
  it("formats opening meta", () => {
    expect(doorQuoteOpeningsMeta(1)).toBe("1 проём");
    expect(doorQuoteOpeningsMeta(3)).toBe("3 проёма");
    expect(doorQuoteOpeningsMeta(5)).toBe("5 проёмов");
  });

  it("resolves client from name or phone", () => {
    expect(resolveDoorQuoteClient({ client: " Иван ", phone: "+7" })).toBe("Иван");
    expect(resolveDoorQuoteClient({ client: "", phone: " 8900 " })).toBe("8900");
    expect(resolveDoorQuoteClient({ client: "", phone: "" })).toBe("");
  });
});