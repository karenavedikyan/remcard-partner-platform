import { describe, expect, it } from "vitest";
import { isAllowedProxyRoute } from "./remcard-proxy";

const userId = "partner-user-1";

describe("admin partner wallet BFF allowlist", () => {
  it("allows GET wallet-operations for a partner user id", () => {
    expect(
      isAllowedProxyRoute("GET", `/api/admin/partners/${userId}/wallet-operations`),
    ).toBe(true);
  });

  it("allows POST hide and restore under wallet-operations", () => {
    expect(
      isAllowedProxyRoute("POST", `/api/admin/partners/${userId}/wallet-operations/hide`),
    ).toBe(true);
    expect(
      isAllowedProxyRoute("POST", `/api/admin/partners/${userId}/wallet-operations/restore`),
    ).toBe(true);
  });

  it("rejects wrong methods and sibling paths", () => {
    expect(
      isAllowedProxyRoute("POST", `/api/admin/partners/${userId}/wallet-operations`),
    ).toBe(false);
    expect(
      isAllowedProxyRoute("PATCH", `/api/admin/partners/${userId}/wallet-operations/hide`),
    ).toBe(false);
    expect(
      isAllowedProxyRoute("GET", `/api/admin/partners/${userId}/wallet-operations/hide`),
    ).toBe(false);
    expect(
      isAllowedProxyRoute("GET", `/api/admin/partners/${userId}/wallet-operations/extra`),
    ).toBe(false);
    expect(
      isAllowedProxyRoute("POST", `/api/admin/partners/${userId}/wallet-operations/hide/extra`),
    ).toBe(false);
    expect(isAllowedProxyRoute("GET", "/api/admin/partners/registry")).toBe(false);
    expect(isAllowedProxyRoute("GET", `/api/pro/admin/partners/${userId}/wallet-operations`)).toBe(
      false,
    );
  });
});