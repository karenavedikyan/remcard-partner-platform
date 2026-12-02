"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { resolvePendingLoginRegistrationFromStorage } from "@/lib/registration/pending-login-registration";
import styles from "./auth.module.css";

/**
 * Client bridge for /onboarding: pick join finish vs /join from local draft.
 * Server already verified session + needsProfileOnboarding.
 */
export function OnboardingJoinRedirect() {
  const router = useRouter();

  useEffect(() => {
    const destination = resolvePendingLoginRegistrationFromStorage().returnTo;
    router.replace(destination);
  }, [router]);

  return (
    <main className={styles.page} data-testid="onboarding-join-redirecting">
      <section className={styles.card}>
        <p className={styles.lead}>Продолжаем регистрацию…</p>
      </section>
    </main>
  );
}
