/**
 * @vitest-environment jsdom
 */
import { describe, expect, it } from "vitest";
import {
  DEFAULT_DOOR_SELLER_REQUEST_PRIVACY,
  hideMeFromSellerRequestPrivacy,
  readDoorSellerRequestPrivacy,
  writeDoorSellerRequestPrivacy,
} from "@/lib/doorCalculator/door-seller-request-privacy";

describe("doorSellerRequestPrivacy", () => {
  it("hideMe when partner hidden", () => {
    expect(hideMeFromSellerRequestPrivacy(DEFAULT_DOOR_SELLER_REQUEST_PRIVACY)).toBe(false);
    expect(
      hideMeFromSellerRequestPrivacy({ showCustomer: true, showPartner: false }),
    ).toBe(true);
  });

  it("round-trips in sessionStorage", () => {
    writeDoorSellerRequestPrivacy("q1", { showCustomer: false, showPartner: true });
    expect(readDoorSellerRequestPrivacy("q1")).toEqual({
      showCustomer: false,
      showPartner: true,
    });
  });
});