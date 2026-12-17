import type {
  RepairProjectMemberSees,
  RepairProjectTeamMemberRow,
} from "@/lib/repair-projects/team-types";

export type SeesAssignRecipientChoice =
  | { kind: "member"; memberId: string }
  | { kind: "link" }
  | { kind: "find" }
  | { kind: "self" }
  | { kind: "person"; personKey: string };

const SEES_LABELS: Array<{ key: keyof RepairProjectMemberSees; text: string; textRu: string }> =
  [
    { key: "customer", text: "Заказчик и контакты", textRu: "заказчика" },
    { key: "amount", text: "Сумма за работу", textRu: "сумму" },
  ];

export function seesDefault(byLink: boolean): RepairProjectMemberSees {
  return { customer: !byLink, amount: !byLink };
}

export function seesOfMember(member: Pick<RepairProjectTeamMemberRow, "sees" | "access">): RepairProjectMemberSees {
  if (member.sees) return member.sees;
  return seesDefault(member.access === "by_link");
}

export function seesText(sees: RepairProjectMemberSees): string {
  const parts = SEES_LABELS.filter((x) => sees[x.key]).map((x) => x.textRu);
  if (parts.length === 2) return "Видит заказчика и сумму";
  if (parts.length === 1) {
    return parts[0] === "заказчика" ? "Видит заказчика" : "Видит сумму";
  }
  return "Видит только свои задачи и адрес";
}

export function seesFieldLabels(): Array<{ key: keyof RepairProjectMemberSees; label: string }> {
  return SEES_LABELS.map(({ key, text }) => ({ key, label: text }));
}

export function seesForAssignRecipient(
  who: SeesAssignRecipientChoice,
  executors: RepairProjectTeamMemberRow[],
): RepairProjectMemberSees | null {
  if (who.kind === "self") return null;
  if (who.kind === "link") return seesDefault(true);
  if (who.kind === "find") return seesDefault(false);
  if (who.kind === "member") {
    const m = executors.find((x) => x.id === who.memberId);
    return m ? seesOfMember(m) : seesDefault(false);
  }
  return seesDefault(false);
}

export function viewerSeesCustomer(
  isLead: boolean,
  sees: RepairProjectMemberSees | null | undefined,
): boolean {
  if (isLead) return true;
  return sees?.customer !== false;
}

export function viewerSeesAmount(
  isLead: boolean,
  sees: RepairProjectMemberSees | null | undefined,
): boolean {
  if (isLead) return true;
  return sees?.amount !== false;
}