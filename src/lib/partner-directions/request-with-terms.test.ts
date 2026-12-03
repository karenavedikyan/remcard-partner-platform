import { afterEach, describe, expect, it } from "vitest";
import { requestWithTermsFeatureEnabled } from "./request-with-terms";

describe("requestWithTermsFeatureEnabled", () => {
  const prev = process.env.NEXT_PUBLIC_REQUEST_WITH_TERMS_ENABLED;

  afterEach(() => {
    if (prev === undefined) delete process.env.NEXT_PUBLIC_REQUEST_WITH_TERMS_ENABLED;
    else process.env.NEXT_PUBLIC_REQUEST_WITH_TERMS_ENABLED = prev;
  });

  it("is off by default", () => {
    delete process.env.NEXT_PUBLIC_REQUEST_WITH_TERMS_ENABLED;
    expect(requestWithTermsFeatureEnabled()).toBe(false);
  });

  it("turns on with NEXT_PUBLIC_REQUEST_WITH_TERMS_ENABLED=1", () => {
    process.env.NEXT_PUBLIC_REQUEST_WITH_TERMS_ENABLED = "1";
    expect(requestWithTermsFeatureEnabled()).toBe(true);
  });
});
