"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AuthFlow } from "@/components/auth/AuthFlow";
import { AdminLoginAccessory } from "@/components/auth/AdminLoginAccessory";
import { RegistrationPreAuthConsent } from "@/components/registration/RegistrationPreAuthConsent";
import { sanitizeLoginKey } from "@/lib/auth-login-key";
import type { AuthFlowStep } from "@/lib/auth-flow";
import { fetchRegistrationCapabilitiesClient } from "@/lib/registration/capabilities";
import {
  bindRegistrationDraftOwner,
  buildJoinHref,
  clearAllRegistrationDrafts,
  getRegistrationDraftOwner,
  loadRegistrationWizardState,
} from "@/lib/registration/draft";
import { isJoinRegistrationKind } from "@/lib/registration/join-finish";
import { parseJoinKindFromFinishReturnTo } from "@/lib/registration/join-kind-capability";
import {
  resolvePendingLoginRegistrationFromStorage,
  shouldInspectLocalRegistrationOnLogin,
} from "@/lib/registration/pending-login-registration";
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
  registrationAgentJoin: registrationFromUrl = false,
  loginKey = null,
}: Props) {
  const sanitizedLoginKey = sanitizeLoginKey(loginKey);
  const inspectLocalRegistration = shouldInspectLocalRegistrationOnLogin({
    loginKey: sanitizedLoginKey,
    registrationFromUrl,
  });
  const needsClientHydration = registrationFromUrl || inspectLocalRegistration;

  const urlJoinKind = registrationFromUrl ? parseJoinKindFromFinishReturnTo(returnTo) : null;
  const [hydrated, setHydrated] = useState(() => !needsClientHydration);
  const [joinKind, setJoinKind] = useState<RegistrationKind | null>(urlJoinKind);
  const [preAuthReady, setPreAuthReady] = useState(false);
  const [preAuthConsents, setPreAuthConsents] = useState<PreAuthConsentsCapability | null>(null);
  const [effectiveRegistrationJoin, setEffectiveRegistrationJoin] = useState(registrationFromUrl);
  const [effectiveJoinRestart, setEffectiveJoinRestart] = useState(false);
  const [effectiveReturnTo, setEffectiveReturnTo] = useState(returnTo ?? null);

  useEffect(() => {
    if (!needsClientHydration) {
      setHydrated(true);
      return;
    }

    let cancelled = false;
    let restoredKind: RegistrationKind | null = urlJoinKind;
    let nextRegistrationJoin = registrationFromUrl;
    let nextJoinRestart = false;
    let nextReturnTo = returnTo ?? null;

    if (!registrationFromUrl && inspectLocalRegistration) {
      const pending = resolvePendingLoginRegistrationFromStorage();
      if (pending.mode === "finish") {
        nextRegistrationJoin = true;
        nextJoinRestart = false;
        nextReturnTo = pending.returnTo;
        restoredKind = pending.kind;
      } else {
        nextRegistrationJoin = false;
        nextJoinRestart = true;
        nextReturnTo = pending.returnTo;
        restoredKind = null;
      }
    } else if (registrationFromUrl) {
      restoredKind = resolveRegistrationJoinKindAfterHydration(returnTo);
    }

    setEffectiveRegistrationJoin(nextRegistrationJoin);
    setEffectiveJoinRestart(nextJoinRestart);
    setEffectiveReturnTo(nextReturnTo);
    setJoinKind(restoredKind);

    if (!nextRegistrationJoin) {
      setPreAuthReady(false);
      setPreAuthConsents(null);
      setHydrated(true);
      return;
    }

    void fetchRegistrationCapabilitiesClient()
      .then((caps) => {
        if (cancelled) return;
        const block = caps.preAuthConsents ?? null;
        setPreAuthConsents(block);
        setPreAuthReady(
          restoredKind && isJoinRegistrationKind(restoredKind)
            ? isPreAuthMessengerGateReady(restoredKind, block)
            : false,
        );
        setHydrated(true);
      })
      .catch(() => {
        if (cancelled) return;
        setPreAuthConsents(null);
        setPreAuthReady(false);
        setHydrated(true);
      });
    return () => {
      cancelled = true;
    };
  }, [
    inspectLocalRegistration,
    needsClientHydration,
    registrationFromUrl,
    returnTo,
    urlJoinKind,
  ]);

  const handleAuthenticated = (userId: string) => {
    const owner = getRegistrationDraftOwner();
    if (owner && owner !== userId) {
      clearAllRegistrationDrafts();
      return;
    }
    if (!owner) {
      bindRegistrationDraftOwner(userId);
    }
  };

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

  if (needsClientHydration && !hydrated) {
    return (
      <div className={styles.loginEntryShell} data-testid="login-registration-hydrating">
        <section className={styles.card}>
          <p className={styles.lead}>Загружаем…</p>
        </section>
      </div>
    );
  }

  const needsRegistrationPreAuth = Boolean(
    effectiveRegistrationJoin && joinKind && isJoinRegistrationKind(joinKind),
  );
  /** Bot loginKey / restored code wait already passed the messenger gate locally. */
  const bypassLocalPreAuthGate =
    Boolean(sanitizedLoginKey) || inspectLocalRegistration;

  if (effectiveRegistrationJoin && !joinKind) {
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

  if (needsRegistrationPreAuth && !preAuthReady && joinKind && !bypassLocalPreAuthGate) {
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
        returnTo={effectiveReturnTo}
        reason={reason}
        initialStep={initialStep}
        loginKey={loginKey}
        registrationAgentJoin={effectiveRegistrationJoin}
        registrationJoinRestart={effectiveJoinRestart}
        registrationJoinKind={needsRegistrationPreAuth ? joinKind : null}
        registrationMessengerGateReady={
          needsRegistrationPreAuth ? preAuthReady || bypassLocalPreAuthGate : true
        }
        onAuthenticated={effectiveRegistrationJoin ? handleAuthenticated : undefined}
        checkSessionOnMount
        layout="full"
      />
      <AdminLoginAccessory returnTo={effectiveReturnTo} autoOpen={false} />
    </div>
  );
}
