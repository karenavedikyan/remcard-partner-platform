import type { RepairProjectWhoRecipientChoice } from "@/components/repair-projects/team/RepairProjectWhoRecipientFieldset";
import type {
  RepairProjectMemberSees,
  RepairProjectTeamMemberRow,
} from "@/lib/repair-projects/team-types";

export type SeesAssignRecipientChoice = RepairProjectWhoRecipientChoice;

export type SeesRecipientContext = {
  executors?: RepairProjectTeamMemberRow[];
  savedByPersonKey?: Record<string, RepairProjectMemberSees>;
  personIsExternalLink?: (personKey: string) => boolean;
};

const SEES_LABELS: Array<{ key: keyof RepairProjectMemberSees; text: string; textRu: string }> =
  [
    { key: "customer", text: "Заказчик и контакты", textRu: "заказчика" },
    { key: "amount", text: "Сумма за работу", textRu: "сумму" },
  ];

export function seesDefault(byLink: boolean): RepairProjectMemberSees {
  return { customer: !byLink, amount: !byLink };
}

export function seesOfMember(
  member: Pick<RepairProjectTeamMemberRow, "sees">,
): RepairProjectMemberSees | undefined {
  return member.sees ?? undefined;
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

export function seesForRecipientChoice(
  who: SeesAssignRecipientChoice,
  ctx: SeesRecipientContext = {},
): RepairProjectMemberSees | null {
  if (who.kind === "self") return null;
  if (who.kind === "link") return seesDefault(true);
  if (who.kind === "find") return seesDefault(false);
  if (who.kind === "employee") return seesDefault(false);
  if (who.kind === "member") {
    const m = ctx.executors?.find((x) => x.id === who.memberId);
    return m?.sees ?? null;
  }
  if (who.kind === "person") {
    const saved = ctx.savedByPersonKey?.[who.personKey];
    if (saved) return saved;
    return seesDefault(ctx.personIsExternalLink?.(who.personKey) ?? false);
  }
  return seesDefault(false);
}

/** @deprecated use seesForRecipientChoice */
export function seesForAssignRecipient(
  who: SeesAssignRecipientChoice,
  executors: RepairProjectTeamMemberRow[],
): RepairProjectMemberSees | null {
  return seesForRecipientChoice(who, { executors });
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