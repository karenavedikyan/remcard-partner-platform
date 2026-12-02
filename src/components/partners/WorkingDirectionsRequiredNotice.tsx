"use client";

import Link from "next/link";
import {
  NO_WORKING_DIRECTIONS_MESSAGE,
} from "@/lib/partnership-rules";
import { profileHrefForIssuerFocus } from "@/lib/recommendation-profile-focus";
import styles from "./PartnerInviteDialog.module.css";
import buttonStyles from "@/components/ui/Button.module.css";

type Props = {
  returnTo?: string;
  testId?: string;
  className?: string;
  message?: string;
};

export function WorkingDirectionsRequiredNotice({
  returnTo = "/partners",
  testId = "working-directions-required",
  className,
  message = NO_WORKING_DIRECTIONS_MESSAGE,
}: Props) {
  const href = profileHrefForIssuerFocus(returnTo, "directions");
  return (
    <div className={className ?? styles.notice} role="alert" data-testid={testId}>
      <p>{message}</p>
      <div className={styles.actions}>
        <Link
          href={href}
          className={`${buttonStyles.button} ${buttonStyles.secondary}`}
          role="button"
        >
          Открыть профиль
        </Link>
      </div>
    </div>
  );
}
