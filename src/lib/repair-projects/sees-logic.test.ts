import { describe, expect, it } from "vitest";
import {
  seesDefault,
  seesForAssignRecipient,
  seesOfMember,
  seesText,
  viewerSeesAmount,
  viewerSeesCustomer,
} from "@/lib/repair-projects/sees-logic";
import type { RepairProjectTeamMemberRow } from "@/lib/repair-projects/team-types";

const member = (partial: Partial<RepairProjectTeamMemberRow> & Pick<RepairProjectTeamMemberRow, "id">): RepairProjectTeamMemberRow => ({
  id: partial.id,
  userId: null,
  role: "executor",
  status: "active",
  name: "Test",
  roleLabel: null,
  scopeLabel: "",
  scopeStageL1Ids: [],
  access: "in_remcard",
  accessLabel: "В RemCard",
  personKey: "pk",
  ...partial,
});

describe("sees-logic", () => {
  it("seesDefault: partner both on, link both off", () => {
    expect(seesDefault(false)).toEqual({ customer: true, amount: true });
    expect(seesDefault(true)).toEqual({ customer: false, amount: false });
  });

  it("seesOfMember returns only explicit row.sees", () => {
    expect(seesOfMember(member({ id: "1", access: "by_link" }))).toBeUndefined();
    expect(
      seesOfMember(
        member({
          id: "2",
          sees: { customer: true, amount: false },
        }),
      ),
    ).toEqual({ customer: true, amount: false });
  });

  it("seesText matches prototype strings", () => {
    expect(seesText({ customer: true, amount: true })).toBe("Видит заказчика и сумму");
    expect(seesText({ customer: true, amount: false })).toBe("Видит заказчика");
    expect(seesText({ customer: false, amount: true })).toBe("Видит сумму");
    expect(seesText({ customer: false, amount: false })).toBe(
      "Видит только свои задачи и адрес",
    );
  });

  it("seesForRecipientChoice: member without sees is null", () => {
    const exec = member({ id: "e1", access: "by_link" });
    expect(seesForAssignRecipient({ kind: "member", memberId: "e1" }, [exec])).toBeNull();
  });

  it("seesForAssignRecipient", () => {
    const exec = member({
      id: "e1",
      sees: { customer: false, amount: true },
    });
    expect(seesForAssignRecipient({ kind: "link" }, [exec])).toEqual({
      customer: false,
      amount: false,
    });
    expect(seesForAssignRecipient({ kind: "find" }, [exec])).toEqual({
      customer: true,
      amount: true,
    });
    expect(seesForAssignRecipient({ kind: "member", memberId: "e1" }, [exec])).toEqual({
      customer: false,
      amount: true,
    });
    expect(seesForAssignRecipient({ kind: "self" }, [exec])).toBeNull();
  });

  it("viewer gates", () => {
    expect(viewerSeesCustomer(false, { customer: false, amount: true })).toBe(false);
    expect(viewerSeesAmount(false, { customer: true, amount: false })).toBe(false);
    expect(viewerSeesCustomer(true, { customer: false, amount: false })).toBe(true);
  });
});