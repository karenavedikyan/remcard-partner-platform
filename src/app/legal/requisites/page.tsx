import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SessionGate } from "@/components/auth/SessionGate";
import { CabinetShell } from "@/components/layout/CabinetShell";
import { PageHeading } from "@/components/ui/PageHeading";
import { Panel } from "@/components/ui/Panel";
import { getLegalSiteUrl } from "@/lib/auth-config";
import { remcardRequisites, resolveRemcardRequisiteFields } from "@/lib/legal/remcard-requisites";
import { getSessionUser, requireProPageUser } from "@/lib/session";
import styles from "./requisites.module.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: remcardRequisites.title,
  robots: { index: false, follow: false },
};

const RETURN_PATH = "/legal/requisites";

function RequisitesContent() {
  const fields = resolveRemcardRequisiteFields();
  const offerHref = `${getLegalSiteUrl()}${remcardRequisites.offerPath}`;

  return (
    <>
      <PageHeading eyebrow="RemCard" title={remcardRequisites.title} />
      <Panel>
        <dl className={styles.facts} data-testid="remcard-requisites-fields">
          {fields.map((field) => (
            <div key={field.label}>
              <dt>{field.label}</dt>
              <dd>{field.value}</dd>
            </div>
          ))}
        </dl>
        <p className={styles.footnote} data-testid="remcard-requisites-footnote">
          {remcardRequisites.footnote}{" "}
          <Link href={offerHref} target="_blank" rel="noopener noreferrer">
            {remcardRequisites.offerLinkLabel}
          </Link>
        </p>
      </Panel>
    </>
  );
}

export default async function LegalRequisitesPage() {
  const user = await getSessionUser();
  if (!user) {
    return <SessionGate reason="session" returnTo={RETURN_PATH} />;
  }
  if (user.isBlocked) {
    redirect("/?reason=blocked");
  }

  const content = <RequisitesContent />;

  // Platform admins are authenticated but outside the partner CabinetShell gate.
  if (user.staffRole === "ADMIN" || user.staffRole === "OWNER") {
    return content;
  }

  const proUser = await requireProPageUser(RETURN_PATH);
  if (!proUser) {
    return <SessionGate reason="session" returnTo={RETURN_PATH} />;
  }

  return <CabinetShell returnTo={RETURN_PATH}>{content}</CabinetShell>;
}
