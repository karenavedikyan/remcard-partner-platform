import Link from "next/link";
import type { AvailablePartner, BlockedPartner, BlockedPartnerNextStep } from "@/lib/certificate-types";
import { programIncompleteMessage } from "@/lib/mini-app/mini-cert-blocked";
import styles from "./recommendations.module.css";

type ProgramIncompletePartner = Pick<AvailablePartner, "storeUserId" | "storeName" | "programMissing">;

type Props = {
  partners: BlockedPartner[];
  /** Partners filtered out of the picker because programReady=false. */
  programIncomplete?: ProgramIncompletePartner[];
  /** Search/invite entry used when no concrete agreement row exists yet. */
  inviteHref: string;
};

const NEXT_STEP_LABEL: Record<BlockedPartnerNextStep, string | null> = {
  invite_reciprocal: "Отправить встречное приглашение",
  review_pending: "Ждём ответ партнёра",
  resume_partnership: "Возобновить сотрудничество",
  reinvite: "Пригласить снова",
  review_terms: "Проверить условия",
  none: null,
};

export function blockedPartnerHref(partner: BlockedPartner, inviteHref: string): string {
  if (partner.nextStep === "invite_reciprocal" || partner.nextStep === "reinvite") {
    return inviteHref;
  }
  const rowId = partner.partnershipId ?? partner.reversePartnershipId;
  return rowId ? `/partners?terms=${encodeURIComponent(rowId)}` : "/partners";
}

/** Partners that exist but cannot receive your certificates yet, each with a reason and a next step. */
export function BlockedPartnersNotice({ partners, programIncomplete = [], inviteHref }: Props) {
  if (partners.length === 0 && programIncomplete.length === 0) return null;
  return (
    <section
      className={styles.notice}
      data-testid="certificate-blocked-partners"
      aria-label="Почему не видно партнёра"
    >
      <strong>Почему не видно партнёра</strong>
      <ul>
        {partners.map((partner) => {
          const label = NEXT_STEP_LABEL[partner.nextStep];
          return (
            <li
              key={`${partner.partnerUserId}:${partner.partnershipId ?? partner.reversePartnershipId ?? "none"}`}
              data-testid={`certificate-blocked-${partner.partnerUserId}`}
              data-reason={partner.reason}
            >
              <strong>{partner.storeName}</strong>
              <p className={styles.meta}>{partner.message}</p>
              {label ? (
                <Link
                  href={blockedPartnerHref(partner, inviteHref)}
                  className={styles.termsLink}
                  data-testid={`certificate-blocked-action-${partner.partnerUserId}`}
                >
                  {label}
                </Link>
              ) : null}
            </li>
          );
        })}
        {programIncomplete.map((partner) => {
          const missing = partner.programMissing ?? [];
          return (
            <li
              key={`program-${partner.storeUserId}`}
              data-testid={`certificate-blocked-program-${partner.storeUserId}`}
              data-reason="PROGRAM_INCOMPLETE"
            >
              <strong>{partner.storeName}</strong>
              <p className={styles.meta}>
                {programIncompleteMessage(partner.storeName, missing)}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
