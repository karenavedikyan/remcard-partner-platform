"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { remcardFetch, RemcardApiError } from "@/lib/api-client";
import type { CabinetReadiness } from "@/lib/cabinet-readiness";
import {
  hasPendingRegistrationConsents,
  loginConsentRequirements,
  registrationConsentRequirements,
} from "@/lib/cabinet-readiness";
import {
  isDocumentVersionMismatch,
  recordConsentRequirements,
} from "@/lib/auth-consent";
import {
  fetchAuthMeSafe,
  fetchReadinessSafe,
  type SessionFetchKind,
} from "@/lib/auth-session";
import {
  mapAccessDeniedMessage,
  mapPostLoginBlocked,
  mapVerifyCodeError,
  messengerCodeResendHint,
  messengerCodeWaitHint,
  messengerLoginUrl,
  REGISTRATION_CROSS_BROWSER_CODE_HINT,
  resolveAuthFlowFromReadiness,
  resolveDestinationAfterAuth,
  sanitizeReturnTo,
  sessionRetryMessage,
  type AuthFlowStep,
  type AuthLoginProvider,
} from "@/lib/auth-flow";
import {
  buildVerifyCodeBody,
  buildVerifyLoginKeyBody,
  mapLoginKeyError,
  sanitizeLoginKey,
  stripLoginKeyFromSearch,
} from "@/lib/auth-login-key";
import {
  clearAuthLoginPending,
  loadAuthLoginPending,
  saveAuthLoginPending,
} from "@/lib/auth-login-pending";
import { getMaxBotLoginUrl, getTelegramBotLoginUrl } from "@/lib/auth-config";
import {
  applyRegistrationPreAuthConsentHandoff,
  type PreAuthHandoffRetryKind,
} from "@/lib/registration/pre-auth-consent-handoff";
import {
  bindPreAuthSnapshotToVerifiedUser,
  clearPreAuthSnapshotForDifferentUser,
  discardStalePreAuthSnapshotOnSessionResume,
  isPreAuthHandoffPendingForUser,
  loadPreAuthConsentSnapshot,
  markPreAuthHandoffPending,
} from "@/lib/registration/pre-auth-consent";
import type { RegistrationKind } from "@/lib/registration/types";
import { BrandMark } from "@/components/layout/BrandMark";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Button } from "@/components/ui/Button";
import { OtpInput } from "./OtpInput";
import { ConsentStep } from "./ConsentStep";
import styles from "./auth.module.css";

type AuthFlowProps = {
  returnTo?: string | null;
  reason?: string;
  /** Legacy hint only; session is always checked on mount. */
  initialStep?: AuthFlowStep;
  /** One-time key from bot «Войти в кабинет» deep link (`/login?loginKey=`). */
  loginKey?: string | null;
  /** Agent registration via /join uses finish step instead of legacy onboarding. */
  registrationAgentJoin?: boolean;
  /**
   * loginKey without a complete local draft: skip OnboardingForm / consent gate and
   * continue in /join; ready profiles go to the cabinet.
   */
  registrationJoinRestart?: boolean;
  /** Local pre-auth acknowledgement before opening MAX/Telegram (join registration only). */
  registrationMessengerGateReady?: boolean;
  registrationJoinKind?: RegistrationKind | null;
  /** Join confirmation: return to last registration data step (categories when present). */
  onRegistrationBackToData?: () => void;
  /** Admin entry must not automatically reuse a partner session. */
  checkSessionOnMount?: boolean;
  layout?: "full" | "embedded";
  onAuthenticated?: (userId: string) => void;
};

type RetryKind = "network" | "server" | "session_lost";

type PreAuthHandoffApplyOutcome =
  | { action: "apply"; readiness: CabinetReadiness }
  | { action: "stop" };

const REASON_MESSAGES: Record<string, string> = {
  session: "Сессия завершилась. Войдите снова.",
  blocked: "Аккаунт заблокирован.",
  role: "Для доступа нужен профиль партнёра.",
};

function openMessengerForLogin(url: string) {
  window.open(url, "_blank", "noopener,noreferrer");
}

function stripLoginKeyFromAddressBar() {
  if (typeof window === "undefined") return;
  const nextSearch = stripLoginKeyFromSearch(window.location.search);
  const next = `${window.location.pathname}${nextSearch}${window.location.hash}`;
  window.history.replaceState(window.history.state, "", next);
}

export function AuthFlow({
  returnTo,
  reason,
  loginKey: loginKeyProp = null,
  registrationAgentJoin,
  registrationJoinRestart = false,
  registrationMessengerGateReady = true,
  registrationJoinKind = null,
  onRegistrationBackToData,
  checkSessionOnMount = true,
  layout = "full",
  onAuthenticated,
}: AuthFlowProps) {
  const router = useRouter();
  const submitLock = useRef(false);
  const codeConsumedRef = useRef(false);
  const flowActiveRef = useRef(true);
  const preAuthHandoffLock = useRef(false);
  const loginKeyConsumedRef = useRef(false);
  const sanitizedLoginKey = sanitizeLoginKey(loginKeyProp);
  const [step, setStep] = useState<AuthFlowStep>(() => {
    if (sanitizedLoginKey) return "login_key";
    return checkSessionOnMount ? "checking_session" : "provider";
  });
  const [provider, setProvider] = useState<AuthLoginProvider>("MAX");
  const [code, setCode] = useState("");
  const [readiness, setReadiness] = useState<CabinetReadiness | null>(null);
  const [error, setError] = useState("");
  const [booting, setBooting] = useState(() => Boolean(sanitizedLoginKey) || checkSessionOnMount);
  const [loading, setLoading] = useState(false);
  const [retryKind, setRetryKind] = useState<RetryKind>("network");
  const [consentResetToken, setConsentResetToken] = useState(0);
  const [resendStatus, setResendStatus] = useState("");

  const telegramBotUrl = getTelegramBotLoginUrl();
  const maxBotUrl = getMaxBotLoginUrl();

  const showProviderStep = useCallback(() => {
    setError("");
    setResendStatus("");
    setStep("provider");
  }, []);

  const showCodeStep = useCallback(
    (nextProvider: AuthLoginProvider, hint: string, options?: { openMessenger?: boolean }) => {
      setProvider(nextProvider);
      setError("");
      setResendStatus(hint);
      saveAuthLoginPending(nextProvider);
      setStep("code");
      if (options?.openMessenger) {
        openMessengerForLogin(messengerLoginUrl(nextProvider, maxBotUrl, telegramBotUrl));
      }
    },
    [maxBotUrl, telegramBotUrl],
  );

  const restorePendingCodeStep = useCallback((): boolean => {
    const pending = loadAuthLoginPending();
    if (!pending) return false;
    setProvider(pending.provider);
    setError("");
    setResendStatus(messengerCodeWaitHint(pending.provider));
    setStep("code");
    return true;
  }, []);

  const finishFlow = useCallback(
    (r: CabinetReadiness) => {
      if (!flowActiveRef.current) return;
      const destination = resolveDestinationAfterAuth(r, returnTo ?? null, {
        registrationAgentJoin,
        registrationJoinRestart,
      });
      router.replace(destination);
      router.refresh();
    },
    [registrationAgentJoin, registrationJoinRestart, returnTo, router],
  );

  const applyReadiness = useCallback(
    (r: CabinetReadiness) => {
      setReadiness(r);
      if (registrationJoinRestart && r.needsProfileOnboarding) {
        finishFlow(r);
        return;
      }
      if (registrationAgentJoin && hasPendingRegistrationConsents(r)) {
        setStep("consents");
        return;
      }
      const next = resolveAuthFlowFromReadiness(r);
      if (next === "complete") {
        finishFlow(r);
        return;
      }
      if (next === "onboarding") {
        const inviteReturn = sanitizeReturnTo(returnTo ?? null);
        if (inviteReturn?.startsWith("/invite/")) {
          router.replace(inviteReturn);
          router.refresh();
          return;
        }
        finishFlow(r);
        return;
      }
      if (next === "access_denied") {
        setError(mapAccessDeniedMessage(r));
        setStep("access_denied");
        return;
      }
      setStep("consents");
    },
    [finishFlow, registrationAgentJoin, registrationJoinRestart, returnTo, router],
  );

  const handleSessionFailure = useCallback(
    (kind: SessionFetchKind, status?: number) => {
      if (kind === "unauthorized") {
        if (codeConsumedRef.current) {
          setRetryKind("session_lost");
          setError(sessionRetryMessage("session_lost"));
          setStep("session_retry");
          return;
        }
        if (restorePendingCodeStep()) return;
        setStep("provider");
        return;
      }
      if (kind === "blocked") {
        setError("Аккаунт заблокирован.");
        setStep("blocked");
        return;
      }
      if (status === 401) {
        setRetryKind("session_lost");
        setError(sessionRetryMessage("session_lost"));
        setStep("session_retry");
        return;
      }
      setRetryKind(kind === "network" ? "network" : "server");
      setError(sessionRetryMessage(kind === "network" ? "network" : "server"));
      setStep("session_retry");
    },
    [restorePendingCodeStep],
  );

  const reloadReadiness = useCallback(async (): Promise<CabinetReadiness | null> => {
    const result = await fetchReadinessSafe();
    if (!result.ok) {
      handleSessionFailure(result.kind, result.status);
      return null;
    }
    setReadiness(result.data);
    return result.data;
  }, [handleSessionFailure]);

  const surfacePreAuthHandoffError = useCallback(
    (retryKind: PreAuthHandoffRetryKind, message: string) => {
      if (retryKind === "blocked") {
        setError(message);
        setStep("blocked");
        return;
      }
      if (retryKind === "session_lost") {
        setRetryKind("session_lost");
        setError(message || sessionRetryMessage("session_lost"));
        setStep("session_retry");
        return;
      }
      const kind: RetryKind = retryKind === "network" ? "network" : "server";
      setRetryKind(kind);
      setError(message || sessionRetryMessage(kind));
      setStep("session_retry");
    },
    [],
  );

  const maybeApplyPreAuthHandoff = useCallback(
    async (userId: string, current: CabinetReadiness): Promise<PreAuthHandoffApplyOutcome> => {
      if (!registrationAgentJoin || !registrationJoinKind || !userId) {
        return { action: "apply", readiness: current };
      }
      if (!hasPendingRegistrationConsents(current)) {
        return { action: "apply", readiness: current };
      }
      if (preAuthHandoffLock.current) {
        return { action: "apply", readiness: current };
      }
      preAuthHandoffLock.current = true;
      try {
        const result = await applyRegistrationPreAuthConsentHandoff(
          registrationJoinKind,
          userId,
          current,
        );
        if (result.status === "applied") {
          const refreshed = await reloadReadiness();
          if (!refreshed) {
            return { action: "stop" };
          }
          return { action: "apply", readiness: refreshed };
        }
        if (result.status === "error") {
          surfacePreAuthHandoffError(result.retryKind, result.message);
          return { action: "stop" };
        }
        if (result.status === "needs_ui") {
          if (result.message) setError(result.message);
          const refreshed = await reloadReadiness();
          if (!refreshed) {
            return { action: "stop" };
          }
          return { action: "apply", readiness: refreshed };
        }
        return { action: "apply", readiness: current };
      } finally {
        preAuthHandoffLock.current = false;
      }
    },
    [registrationAgentJoin, registrationJoinKind, reloadReadiness, surfacePreAuthHandoffError],
  );

  const completeAfterVerify = useCallback(
    async (userId: string | undefined) => {
      clearAuthLoginPending();
      const meResult = await fetchAuthMeSafe();
      if (!meResult.ok) {
        handleSessionFailure(meResult.kind, meResult.status);
        return;
      }
      const verifiedUserId = meResult.data.user?.id ?? userId;
      if (verifiedUserId) {
        onAuthenticated?.(verifiedUserId);
      }
      const blocked = mapPostLoginBlocked(meResult.data.user ?? null);
      if (blocked) {
        setError(blocked);
        setStep("blocked");
        return;
      }

      const snapshot =
        registrationJoinKind != null ? loadPreAuthConsentSnapshot(registrationJoinKind) : null;
      if (snapshot && verifiedUserId) {
        markPreAuthHandoffPending(snapshot.registrationKind, snapshot.attemptId);
        bindPreAuthSnapshotToVerifiedUser(snapshot.registrationKind, verifiedUserId);
      }

      setStep("loading_readiness");
      const readinessResult = await fetchReadinessSafe();
      if (!readinessResult.ok) {
        handleSessionFailure(readinessResult.kind, readinessResult.status);
        return;
      }
      let readinessData = readinessResult.data;
      if (verifiedUserId && registrationAgentJoin && registrationJoinKind) {
        const handoff = await maybeApplyPreAuthHandoff(verifiedUserId, readinessData);
        if (handoff.action === "stop") {
          return;
        }
        readinessData = handoff.readiness;
      }
      applyReadiness(readinessData);
    },
    [
      applyReadiness,
      handleSessionFailure,
      maybeApplyPreAuthHandoff,
      onAuthenticated,
      registrationAgentJoin,
      registrationJoinKind,
    ],
  );

  const consumeLoginKey = useCallback(
    async (key: string, isActive: () => boolean) => {
      if (loginKeyConsumedRef.current) return;
      loginKeyConsumedRef.current = true;
      setBooting(true);
      setStep("login_key");
      setError("");
      stripLoginKeyFromAddressBar();
      try {
        await remcardFetch("/api/auth/verify-code", {
          method: "POST",
          body: buildVerifyLoginKeyBody(key),
        });
        if (!isActive()) return;
        codeConsumedRef.current = true;
        await completeAfterVerify(undefined);
      } catch (caught) {
        if (!isActive()) return;
        if (caught instanceof RemcardApiError) {
          if (caught.status === 403) {
            setError(mapLoginKeyError(caught.status, caught.body));
            setStep("blocked");
            return;
          }
          setError(mapLoginKeyError(caught.status, caught.body));
        } else {
          setError("Не удалось выполнить вход по ссылке.");
        }
        setStep("login_key_invalid");
      } finally {
        if (isActive()) setBooting(false);
      }
    },
    [completeAfterVerify],
  );

  const runSessionCheck = useCallback(
    async (isActive: () => boolean) => {
      setError("");
      const meResult = await fetchAuthMeSafe();
      if (!isActive()) return;
      if (!meResult.ok) {
        handleSessionFailure(meResult.kind, meResult.status);
        setBooting(false);
        return;
      }
      const userId = meResult.data.user?.id;
      if (userId) {
        onAuthenticated?.(userId);
        if (registrationAgentJoin && registrationJoinKind) {
          discardStalePreAuthSnapshotOnSessionResume(registrationJoinKind);
          clearPreAuthSnapshotForDifferentUser(registrationJoinKind, userId);
        }
      }
      const blocked = mapPostLoginBlocked(meResult.data.user ?? null);
      if (!isActive()) return;
      if (blocked) {
        setError(blocked);
        setStep("blocked");
        setBooting(false);
        return;
      }

      setStep("loading_readiness");
      const readinessResult = await fetchReadinessSafe();
      if (!isActive()) return;
      if (!readinessResult.ok) {
        handleSessionFailure(readinessResult.kind, readinessResult.status);
        setBooting(false);
        return;
      }
      let readinessData = readinessResult.data;
      if (
        userId &&
        registrationAgentJoin &&
        registrationJoinKind &&
        isPreAuthHandoffPendingForUser(registrationJoinKind, userId)
      ) {
        const handoff = await maybeApplyPreAuthHandoff(userId, readinessData);
        if (handoff.action === "stop") {
          setBooting(false);
          return;
        }
        readinessData = handoff.readiness;
      }
      applyReadiness(readinessData);
      setBooting(false);
    },
    [
      applyReadiness,
      handleSessionFailure,
      maybeApplyPreAuthHandoff,
      onAuthenticated,
      registrationAgentJoin,
      registrationJoinKind,
    ],
  );

  const runSessionCheckRef = useRef(runSessionCheck);
  runSessionCheckRef.current = runSessionCheck;

  const consumeLoginKeyRef = useRef(consumeLoginKey);
  consumeLoginKeyRef.current = consumeLoginKey;

  useEffect(() => {
    flowActiveRef.current = true;
    let active = true;
    const isActive = () => active && flowActiveRef.current;
    const key = sanitizeLoginKey(loginKeyProp);
    if (key) {
      void consumeLoginKeyRef.current(key, isActive);
      return () => {
        active = false;
        flowActiveRef.current = false;
      };
    }
    if (checkSessionOnMount) {
      setBooting(true);
      void runSessionCheckRef.current(isActive);
    } else if (!restorePendingCodeStep()) {
      setStep("provider");
      setBooting(false);
    } else {
      setBooting(false);
    }
    return () => {
      active = false;
      flowActiveRef.current = false;
    };
  }, [checkSessionOnMount, loginKeyProp, restorePendingCodeStep]);

  const retrySessionCheck = useCallback(async () => {
    if (submitLock.current || loading || booting) return;
    submitLock.current = true;
    setLoading(true);
    setError("");
    try {
      await runSessionCheck(() => true);
    } finally {
      setLoading(false);
      submitLock.current = false;
    }
  }, [booting, loading, runSessionCheck]);

  const chooseProvider = useCallback(
    (next: AuthLoginProvider) => {
      if (registrationAgentJoin && !registrationMessengerGateReady) {
        setError("Сначала примите обязательные соглашения на предыдущем шаге.");
        return;
      }
      showCodeStep(next, messengerCodeWaitHint(next), { openMessenger: true });
    },
    [registrationAgentJoin, registrationMessengerGateReady, showCodeStep],
  );

  const alreadyHaveCode = useCallback(() => {
    if (registrationAgentJoin && !registrationMessengerGateReady) {
      setError("Сначала примите обязательные соглашения на предыдущем шаге.");
      return;
    }
    const pending = loadAuthLoginPending();
    const next = pending?.provider ?? provider;
    showCodeStep(next, messengerCodeWaitHint(next));
  }, [provider, registrationAgentJoin, registrationMessengerGateReady, showCodeStep]);

  const resendCode = useCallback(() => {
    if (registrationAgentJoin && !registrationMessengerGateReady) {
      setError("Сначала примите обязательные соглашения на предыдущем шаге.");
      return;
    }
    setError("");
    saveAuthLoginPending(provider);
    openMessengerForLogin(messengerLoginUrl(provider, maxBotUrl, telegramBotUrl));
    setResendStatus(messengerCodeResendHint(provider));
  }, [maxBotUrl, provider, registrationAgentJoin, registrationMessengerGateReady, telegramBotUrl]);

  const submitCode = useCallback(
    async (event: React.FormEvent) => {
      event.preventDefault();
      if (submitLock.current || loading) return;
      if (code.length !== 6) {
        setError("Введите 6-значный код из бота.");
        return;
      }

      submitLock.current = true;
      setLoading(true);
      setError("");

      try {
        await remcardFetch("/api/auth/verify-code", {
          method: "POST",
          body: buildVerifyCodeBody(code),
        });
        codeConsumedRef.current = true;
        setCode("");
        await completeAfterVerify(undefined);
      } catch (caught) {
        if (caught instanceof RemcardApiError) {
          setError(mapVerifyCodeError(caught.status, caught.body));
        } else {
          setError("Не удалось выполнить вход.");
        }
      } finally {
        setLoading(false);
        submitLock.current = false;
      }
    },
    [code, completeAfterVerify, loading],
  );

  const submitConsents = useCallback(
    async (acceptedKeys: Set<string>) => {
      if (submitLock.current || loading) return;
      submitLock.current = true;
      setLoading(true);
      setError("");

      try {
        const r = readiness ?? (await reloadReadiness());
        if (!r) {
          return;
        }
        const pending = registrationAgentJoin
          ? registrationConsentRequirements(r)
          : loginConsentRequirements(r);
        if (pending.length === 0) {
          applyReadiness(r);
          return;
        }

        const submittable = pending.filter((req) => req.legalDocumentId);
        if (submittable.length < pending.length) {
          setError("Документ временно недоступен. Повторите проверку.");
          return;
        }

        await recordConsentRequirements(submittable, acceptedKeys);
        const refreshed = await reloadReadiness();
        if (!refreshed) {
          return;
        }

        const stillPending = registrationAgentJoin
          ? registrationConsentRequirements(refreshed)
          : loginConsentRequirements(refreshed);
        if (stillPending.length > 0) {
          setConsentResetToken((value) => value + 1);
          setStep("consents");
          return;
        }

        applyReadiness(refreshed);
        return true;
      } catch (caught) {
        if (isDocumentVersionMismatch(caught)) {
          setError(
            caught instanceof RemcardApiError
              ? caught.message
              : "Документ обновился. Ознакомьтесь с новой версией и примите снова.",
          );
          setConsentResetToken((value) => value + 1);
          void reloadReadiness();
          return;
        }
        if (caught instanceof RemcardApiError && caught.status === 401) {
          setRetryKind("session_lost");
          setError(sessionRetryMessage("session_lost"));
          setStep("session_retry");
          return;
        }
        if (caught instanceof RemcardApiError) {
          setError(caught.message);
        } else if (caught instanceof Error) {
          setError(caught.message);
        } else {
          setError("Не удалось сохранить согласия.");
        }
        void reloadReadiness();
      } finally {
        setLoading(false);
        submitLock.current = false;
      }
    },
    [applyReadiness, loading, readiness, registrationAgentJoin, reloadReadiness],
  );

  const reasonMessage = reason ? REASON_MESSAGES[reason] : null;
  const pendingConsents = readiness
    ? registrationAgentJoin
      ? registrationConsentRequirements(readiness)
      : loginConsentRequirements(readiness)
    : [];

  if (
    booting ||
    step === "checking_session" ||
    step === "loading_readiness" ||
    step === "login_key"
  ) {
    return (
      <main className={styles.centerPage}>
        <section className={styles.card}>
          <p className={styles.lead}>
            {step === "login_key"
              ? "Выполняем вход по ссылке…"
              : step === "checking_session"
                ? "Проверяем сессию…"
                : "Проверяем статус…"}
          </p>
        </section>
      </main>
    );
  }

  if (step === "login_key_invalid") {
    return (
      <main className={styles.centerPage}>
        <section className={styles.card}>
          <BrandMark />
          <span className={styles.eyebrow}>RemCard PROF</span>
          <h1 className={styles.title}>Ссылка больше не действует</h1>
          <p className={styles.error} role="alert">
            {error || "Ссылка для входа недействительна или уже использована."}
          </p>
          <p className={styles.lead}>
            Запросите новый код через MAX или Telegram и вернитесь на этот экран.
          </p>
          <div className={styles.actions}>
            <Button
              type="button"
              onClick={() => {
                clearAuthLoginPending();
                loginKeyConsumedRef.current = false;
                showProviderStep();
              }}
              disabled={loading}
            >
              Получить новый код
            </Button>
          </div>
        </section>
      </main>
    );
  }

  if (step === "blocked") {
    return (
      <main className={styles.centerPage}>
        <section className={styles.card}>
          <p className={styles.error} role="alert">
            {error || "Аккаунт заблокирован."}
          </p>
        </section>
      </main>
    );
  }

  if (step === "session_retry") {
    return (
      <main className={styles.centerPage}>
        <section className={styles.card}>
          <p className={styles.error} role="alert">
            {error}
          </p>
          {retryKind === "session_lost" ? (
            <Button type="button" onClick={() => showProviderStep()} disabled={loading}>
              Войти снова
            </Button>
          ) : (
            <Button type="button" onClick={() => void retrySessionCheck()} disabled={loading}>
              {loading ? "Проверяем…" : "Повторить проверку"}
            </Button>
          )}
        </section>
      </main>
    );
  }

  if (step === "consents") {
    return (
      <ConsentStep
        key={consentResetToken}
        requirements={pendingConsents}
        error={error}
        loading={loading}
        onSubmit={submitConsents}
        onRetryReadiness={() => void retrySessionCheck()}
      />
    );
  }

  if (step === "access_denied") {
    return (
      <main className={styles.centerPage}>
        <section className={styles.card}>
          <BrandMark />
          <span className={styles.eyebrow}>RemCard PROF</span>
          <h1 className={styles.title}>Доступ ограничен</h1>
          <p className={styles.error} role="alert">
            {error ||
              mapAccessDeniedMessage(
                readiness ?? {
                  nextStep: "ready",
                  missingConsents: [],
                  needsProfileOnboarding: false,
                  canAccessCabinet: false,
                  isEmployee: false,
                  isAdmin: false,
                },
              )}
          </p>
          <div className={styles.actions}>
            <Button type="button" onClick={() => void retrySessionCheck()} disabled={loading}>
              {loading ? "Проверяем…" : "Повторить проверку"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={async () => {
                try {
                  await remcardFetch("/api/auth/logout", { method: "POST" });
                } catch {
                  // ignore logout errors; user can still re-enter code
                }
                codeConsumedRef.current = false;
                clearAuthLoginPending();
                setReadiness(null);
                showProviderStep();
              }}
              disabled={loading}
            >
              Выйти
            </Button>
          </div>
        </section>
      </main>
    );
  }

  const providerStep = (
    <>
      {reasonMessage ? <p className={styles.error}>{reasonMessage}</p> : null}
      {error ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : null}
      <span className={styles.eyebrow}>Вход в кабинет</span>
      <h1 className={styles.title}>
        {registrationAgentJoin ? "Осталось подтвердить вход" : "С возвращением"}
      </h1>
      <p className={styles.lead}>
        {registrationAgentJoin
          ? "Подтвердите вход через MAX или Telegram, затем примите условия."
          : "Выберите способ, уже привязанный к вашему аккаунту. Повторно проходить регистрацию не нужно."}
      </p>
      <div className={styles.entryNav}>
        {registrationAgentJoin && onRegistrationBackToData ? (
          <button
            type="button"
            className={styles.entryBackButton}
            onClick={onRegistrationBackToData}
          >
            Вернуться к данным
          </button>
        ) : (
          <Link href="/" className={styles.entryBackButton}>
            Назад
          </Link>
        )}
      </div>
      <div className={styles.entryProviders}>
        <Button
          type="button"
          className={`${styles.providerButton} ${styles.providerButtonMax}`}
          disabled={registrationAgentJoin && !registrationMessengerGateReady}
          onClick={() => chooseProvider("MAX")}
        >
          <span className={styles.providerMark} aria-hidden="true">
            M
          </span>
          Продолжить с MAX
          <span className={styles.providerArrow} aria-hidden="true">
            ↗
          </span>
        </Button>
        <Button
          type="button"
          variant="secondary"
          className={`${styles.providerButton} ${styles.providerButtonTelegram}`}
          disabled={registrationAgentJoin && !registrationMessengerGateReady}
          onClick={() => chooseProvider("TELEGRAM")}
        >
          <span className={styles.providerMark} aria-hidden="true">
            T
          </span>
          Продолжить с Telegram
          <span className={styles.providerArrow} aria-hidden="true">
            ↗
          </span>
        </Button>
      </div>
      <Button
        type="button"
        variant="text"
        className={styles.alreadyHaveCode}
        disabled={registrationAgentJoin && !registrationMessengerGateReady}
        onClick={alreadyHaveCode}
      >
        У меня уже есть код
      </Button>
      {!registrationAgentJoin ? (
        <Link href="/join" className={styles.entryRegistrationCta}>
          Нет аккаунта? Регистрация
        </Link>
      ) : null}
    </>
  );

  const codeStep = (
    <>
      {reasonMessage ? <p className={styles.error}>{reasonMessage}</p> : null}
      {error ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : null}
      <span className={styles.eyebrow}>
        {registrationAgentJoin ? "Подтверждение входа" : "Повторный вход"} · {provider}
      </span>
      <h1 className={styles.title}>Введите одноразовый код</h1>
      <p className={styles.lead}>
        Одноразовый код приходит от бота RemCard в {provider === "MAX" ? "MAX" : "Telegram"} после
        входа через кнопку на этом сайте. Код пришёл в чат {provider === "MAX" ? "MAX" : "Telegram"}{" "}
        — откройте его там и вернитесь сюда.
      </p>
      {registrationAgentJoin ? (
        <p className={styles.codeHint} data-testid="registration-cross-browser-code-hint">
          {REGISTRATION_CROSS_BROWSER_CODE_HINT}
        </p>
      ) : null}
      <form onSubmit={(event) => void submitCode(event)}>
        <OtpInput
          value={code}
          onChange={setCode}
          disabled={loading}
          fieldLabel="Код из 6 цифр"
          aria-label="Код из сообщения"
        />
        <Button type="submit" disabled={loading || code.length !== 6}>
          {loading ? "Проверяем…" : "Подтвердить и продолжить"}
        </Button>
      </form>
      <div className={styles.codeActions}>
        <Button
          type="button"
          variant="text"
          onClick={() => {
            clearAuthLoginPending();
            showProviderStep();
          }}
          disabled={loading}
        >
          Другой способ входа
        </Button>
        <Button type="button" variant="text" onClick={resendCode} disabled={loading}>
          Получить код повторно
        </Button>
      </div>
      <p className={styles.codeHint} role="status">
        {resendStatus || messengerCodeWaitHint(provider)}
      </p>
    </>
  );

  const stepBody = step === "provider" ? providerStep : codeStep;

  if (layout === "embedded") {
    return (
      <section className={styles.embeddedAuth} aria-labelledby="embedded-auth-title">
        <h2 id="embedded-auth-title" className={styles.embeddedAuthTitle}>
          {step === "provider" ? "Подтвердите вход" : "Введите одноразовый код"}
        </h2>
        {stepBody}
      </section>
    );
  }

  return (
    <main className={styles.entryFlowPage}>
      <header className={styles.entryHeader}>
        <BrandMark />
        <ThemeToggle />
      </header>
      <div className={styles.entryFlowBody}>
        <section className={styles.entrySingleCard} aria-labelledby="login-entry-title">
          <div id="login-entry-title" className={styles.srOnly}>
            {step === "provider" ? "Выбор способа входа" : "Ввод кода"}
          </div>
          {stepBody}
        </section>
      </div>
    </main>
  );
}
