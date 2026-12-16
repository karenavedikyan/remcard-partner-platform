// @vitest-environment node
/**
 * Живой бэкенд: SETTLEMENTS_1C_E2E=1, REMCARD_API_BASE_URL, REMCARD_E2E_TOKEN (cookie remcard-token).
 */
import { describe, expect, it } from "vitest";
import type { SettlementsResponse } from "@/lib/settlements-types";
import {
  directionTotal,
  oneCReconciliationSummary,
  settlementPendingSum,
} from "./ledger";
import { proxyRemcardRequest } from "@/lib/remcard-proxy";

const liveE2e =
  process.env.SETTLEMENTS_1C_E2E === "1" &&
  Boolean(process.env.REMCARD_API_BASE_URL?.trim()) &&
  Boolean(process.env.REMCARD_E2E_TOKEN?.trim());

describe.skipIf(!liveE2e)("settlement 1C reconciliation (live wallet)", () => {
  const cookie = `remcard-token=${process.env.REMCARD_E2E_TOKEN?.trim() ?? ""}`;

  it("pending totals match wallet pendingAmount on open rows", async () => {
    const result = await proxyRemcardRequest({
      method: "GET",
      pathname: "/api/pro/wallet/settlements",
      search: "",
      contentType: null,
      cookieHeader: cookie,
      origin: null,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const data = JSON.parse(new TextDecoder().decode(result.body)) as SettlementsResponse;

    const walletPending = [...data.receivable, ...data.payable].reduce(
      (sum, row) => sum + settlementPendingSum(row),
      0,
    );
    const summary = oneCReconciliationSummary(data.receivable, data.payable);

    expect(summary.totals.receivableConfirmed).toBe(
      directionTotal(data.receivable, data.payable, "receivable"),
    );
    expect(summary.totals.payableConfirmed).toBe(
      directionTotal(data.receivable, data.payable, "payable"),
    );
    expect(summary.totals.receivablePending + summary.totals.payablePending).toBe(walletPending);
  });
});