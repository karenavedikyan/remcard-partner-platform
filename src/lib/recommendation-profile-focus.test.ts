import { describe, expect, it } from "vitest";
import {
  ctaLabelForIssuerCode,
  ctaLabelForIssuerFocus,
  parseProfileFocusFromQuery,
  profileHrefForIssuerFocus,
  profileHrefForIssuerMissing,
  profileHrefForOfferLogo,
  profileReturnLabelForPath,
  isRepairProjectOfferReturnPath,
  resolveFocusableElement,
} from "./recommendation-profile-focus";

describe("recommendation-profile-focus", () => {
  it("builds profile deep link with returnTo and focus", () => {
    expect(profileHrefForIssuerMissing("directionOrAgent", "/recommendations/new")).toBe(
      "/profile?returnTo=%2Frecommendations%2Fnew&section=basics&focus=partnerType",
    );
    expect(profileHrefForIssuerMissing("city", "/recommendations/new")).toContain("focus=city");
    expect(profileHrefForIssuerFocus("/recommendations/new", "agentActivity")).toContain(
      "focus=agentActivity",
    );
  });

  it("builds offer logo profile link and return labels", () => {
    expect(isRepairProjectOfferReturnPath("/projects/abc/offer")).toBe(true);
    expect(isRepairProjectOfferReturnPath("/projects/abc")).toBe(false);
    expect(profileHrefForOfferLogo("/projects/abc/offer")).toBe(
      "/profile?returnTo=%2Fprojects%2Fabc%2Foffer&focus=logo",
    );
    expect(profileReturnLabelForPath("/projects/abc/offer")).toBe("← Вернуться к КП");
    expect(parseProfileFocusFromQuery("logo")).toBe("logo");
  });

  it("whitelists focus query values", () => {
    expect(parseProfileFocusFromQuery("city")).toBe("city");
    expect(parseProfileFocusFromQuery("'; DROP TABLE--")).toBeUndefined();
    expect(parseProfileFocusFromQuery("")).toBeUndefined();
  });

  it("uses choose vs fill CTA copy", () => {
    expect(ctaLabelForIssuerCode("directionOrAgent")).toBe("Заполнить данные специалиста");
    expect(ctaLabelForIssuerCode("publicName")).toBe("Заполнить в профиле");
    expect(ctaLabelForIssuerFocus("directions")).toBe("Открыть профиль");
    expect(ctaLabelForIssuerFocus("agentActivity")).toBe("Указать агента в профиле");
  });

  it("resolves focus target on input or nested control", () => {
    document.body.innerHTML =
      '<div data-profile-focus="city"><label><input id="c" /></label></div>';
    const root = document.querySelector('[data-profile-focus="city"]')!;
    const el = resolveFocusableElement(root);
    expect(el?.id).toBe("c");
    document.body.innerHTML = '<input data-profile-focus="displayName" id="d" />';
    const input = document.querySelector('[data-profile-focus="displayName"]')!;
    expect(resolveFocusableElement(input)?.id).toBe("d");
  });
});
