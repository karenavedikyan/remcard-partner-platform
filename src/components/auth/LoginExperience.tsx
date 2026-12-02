"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AuthFlow } from "@/components/auth/AuthFlow";
import { AdminLoginAccessory } from "@/components/auth/AdminLoginAccessory";
import { RegistrationPreAuthConsent } from "@/components/registration/RegistrationPreAuthConsent";
import type { AuthFlowStep } from "@/lib/auth-flow";
import { fetchRegistrationCapabilitiesClient } from "@/lib/registration/capabilities";
import {
  buildJoinHref,
  loadRegistrationWizardState,
} from "@/lib/registration/draft";
import { isJoinRegistrationKind } from "@/lib/registration/join-finish";
import { parseJoinKindFromFinishReturnTo } from "@/lib/registration/join-kind-capability";
import { isPreAuthMessengerGateReady } from "@/lib/registration/pre-auth-consent";
import type { PreAuthConsentsCapability, RegistrationKind } from "@/lib/registration/types";
import styles from "./auth.module.css";

export type AdminCapabilitiesState = "pending" | "enabled" | "disabled" | "error";

type Props = {
  returnTo?: string | null;
  reason?: string;
  initialStep?: AuthFlowStep;
  initialMode?: "partner" | "admin";
  registrationAgentJoin?: boolean;
  /** One-time key from bot «Войти в кабинет» (`/login?loginKey=`). */
  loginKey?: string | null;
};

export function resolveRegistrationJoinKindAfterHydration(
  returnTo: string | null | undefined,
): RegistrationKind | null {
  const fromReturn = parseJoinKindFromFinishReturnTo(returnTo);
  if (fromReturn) return fromReturn;
  const wizard = loadRegistrationWizardState();
  if (wizard?.kind && isJoinRegistrationKind(wizard.kind)) return wizard.kind;
  return null;
}

export function LoginExperience({
  returnTo,
  reason,
  initialStep,
  initialMode = "partner",
  registrationAgentJoin,
  loginKey = null,
}: Props) {
  const urlJoinKind = registrationAgentJoin ? parseJoinKindFromFinishReturnTo(returnTo) : null;
  const [hydrated, setHydrated] = useState(() => !registrationAgentJoin);
  const [joinKind, setJoinKind] = useState<RegistrationKind | null>(urlJoinKind);
  const [preAuthReady, setPreAuthReady] = useState(false);
  const [preAuthConsents, setPreAuthConsents] = useState<PreAuthConsentsCapability | null>(null);

  useEffect(() => {
    if (!registrationAgentJoin) {
      setHydrated(true);
      return;
    }
    const restored = resolveRegistrationJoinKindAfterHydration(returnTo);
    setJoinKind(restored);
    let cancelled = false;
    void fetchRegistrationCapabilitiesClient().then((caps) => {
      if (cancelled) return;
      const block = caps.preAuthConsents ?? null;
      setPreAuthConsents(block);
      setPreAuthReady(
        restored && isJoinRegistrationKind(restored)
          ? isPreAuthMessengerGateReady(restored, block)
          : false,
      );
      setHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, [registrationAgentJoin, returnTo]);

  if (initialMode === "admin") {
    return (
      <div className={styles.loginEntryShell}>
        <AuthFlow
          returnTo={null}
          reason={reason}
          initialStep={initialStep}
          loginKey={loginKey}
          checkSessionOnMount={false}
          layout="full"
        />
        <AdminLoginAccessory returnTo={returnTo} autoOpen />
      </div>
    );
  }

  if (registrationAgentJoin && !hydrated) {
    return (
      <div className={styles.loginEntryShell} data-testid="login-registration-hydrating">
        <section className={styles.card}>
          <p className={styles.lead}>Загружаем…</p>
        </section>
      </div>
    );
  }

  const needsRegistrationPreAuth = Boolean(
    registrationAgentJoin && joinKind && isJoinRegistrationKind(joinKind),
  );

  if (registrationAgentJoin && !joinKind) {
    return (
      <div className={styles.loginEntryShell}>
        <section className={styles.card} data-testid="login-registration-missing-kind">
          <h1 className={styles.title}>Продолжение регистрации</h1>
          <p className={styles.lead}>
            Не удалось определить тип регистрации для этого входа. Вернитесь к выбору типа в
            регистрации и пройдите шаги заново.
          </p>
          <Link href={buildJoinHref({})} className={styles.entryRegistrationCta}>
            К регистрации
          </Link>
        </section>
      </div>
    );
  }

  if (needsRegistrationPreAuth && !preAuthReady && joinKind) {
    return (
      <div className={styles.loginEntryShell}>
        <RegistrationPreAuthConsent
          kind={joinKind}
          preAuthConsents={preAuthConsents}
          onContinue={() => {
            setPreAuthReady(isPreAuthMessengerGateReady(joinKind, preAuthConsents));
          }}
        />
        <p className={styles.lead}>
          <Link href={buildJoinHref({ role: joinKind })}>Вернуться к шагам регистрации</Link>
        </p>
      </div>
    );
  }

  return (
    <div className={styles.loginEntryShell}>
      <AuthFlow
        returnTo={returnTo}
        reason={reason}
        initialStep={initialStep}
        loginKey={loginKey}
        registrationAgentJoin={registrationAgentJoin}
        registrationJoinKind={needsRegistrationPreAuth ? joinKind : null}
        registrationMessengerGateReady={needsRegistrationPreAuth ? preAuthReady : true}
        checkSessionOnMount
        layout="full"
      />
      <AdminLoginAccessory returnTo={returnTo} autoOpen={false} />
    </div>
  );
}
