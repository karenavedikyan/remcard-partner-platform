import { describe, expect, it } from "vitest";
import {
  REQUEST_WITH_TERMS_CONTEXT_SUFFIX,
  REQUEST_WITH_TERMS_HINT,
  REQUEST_WITH_TERMS_PARTNER_HINT,
  REQUEST_WITH_TERMS_SENT_NOTICE,
} from "./request-with-terms";

describe("request-with-terms copy", () => {
  it("keeps recommender-facing hints without a feature flag", () => {
    expect(REQUEST_WITH_TERMS_CONTEXT_SUFFIX).toMatch(/условия/);
    expect(REQUEST_WITH_TERMS_HINT).toMatch(/направлять клиентов/);
    expect(REQUEST_WITH_TERMS_PARTNER_HINT).toMatch(/рекомендатель/);
    expect(REQUEST_WITH_TERMS_SENT_NOTICE).toMatch(/условиями/);
  });
});
