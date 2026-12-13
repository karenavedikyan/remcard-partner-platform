"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AuthFlow } from "@/components/auth/AuthFlow";
import { ProfileDirectionsPicker } from "@/components/profile/ProfileDirectionsPicker";
import { DirectionsRepairPathField } from "@/components/repair-path/DirectionsRepairPathField";
import { repairPathExtraFromProfile, repairPathPersistedIdsFromChange } from "@/lib/repair-path/extra-from-profile";
import type { RepairPathChange } from "@/lib/repair-path/selection";
import type { OwnDirection, PartnerTaxonomyResponse } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/FormField";
import { useScrollToStepTop } from "@/hooks/useScrollToStepTop";
import { fetchPublicPartnerTaxonomy } from "@/lib/partner-taxonomy";
import { fetchRegistrationCapabilitiesClient } from "@/lib/registration/capabilities";
import {
  bindRegistrationDraftOwner,
  buildJoinHref,
  buildLegacyOnboardingLoginHref,
  clearAllRegistrationDrafts,
  clearDraftOnOwnerMismatch,
  clearRegistrationInviteContext,
  getRegistrationDraftOwner,
  loadRegistrationDraft,
  loadRegistrationWizardState,
  maybeStorageRecoveryNotice,
  mergeRegistrationDraftFields,
  resolveRegistrationInviteContext,
  saveRegistrationInviteContext,
  saveRegistrationWizardState,
} from "@/lib/registration/draft";
import {
  REGISTRATION_DIRECTIONS_SAVE_FAILED_MESSAGE,
  persistRegistrationWorkingDirections,
  registrationDirectionsSelected,
  registrationDirectionsValidationError,
  registrationKindHasDirectionsStep,
} from "@/lib/registration/join-directions";
import {
  buildEmployeeLegacyJoinHref,
  buildEmployeeLoginHref,
  buildJoinAuthReturnTo,
  buildJoinFinishHref,
  resolveAgentRegistrationCompleteHref,
  buildWelcomeHref,
} from "@/lib/registration/routing";
import { fetchAuthMeSafe } from "@/lib/auth-session";
import {
  isJoinRegistrationKind,
  mapJoinFinishError,
  postRegistrationJoinFinish,
  waitForRegistrationReady,
} from "@/lib/registration/join-finish";
import type { RegistrationCapabilities, RegistrationKind } from "@/lib/registration/types";
import { REGISTRATION_KIND_LABELS } from "@/lib/registration/types";
import {
  clearPreAuthConsentAck,
  isPreAuthMessengerGateReady,
} from "@/lib/registration/pre-auth-consent";
import {
  finishJoinContextErrorMessage,
  isJoinKindRegistrationEnabled,
  readFinishJoinKindResolution,
} from "@/lib/registration/join-kind-capability";
import { JoinProgress } from "./JoinProgress";
import { RegistrationKindIcon } from "./RegistrationKindIcons";
import { RegistrationPreAuthConsent } from "./RegistrationPreAuthConsent";
import { RegistrationPublicShell } from "./RegistrationPublicShell";
import styles from "./registration-join.module.css";

const ALL_KINDS: RegistrationKind[] = [
  "agent",
  "specialist",
  "store",
  "company",
  "employee",
];

type WizardStep = "types" | "name" | "city" | "directions" | "auth" | "finish";

function parseRoleLanding(searchParams: URLSearchParams): RegistrationKind | null {
  const role = searchParams.get("role")?.trim().toLowerCase();
  if (role === "agent" || role === "specialist" || role === "store" || role === "company") {
    return role;
  }
  if (role === "employee" || role === "staff") return "employee";
  return null;
}

export function RegistrationJoinFlow() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const phase = searchParams.get("phase");
  const roleLanding = parseRoleLanding(searchParams);
  const inviteToken = searchParams.get("invite");
  const contextReturnTo = searchParams.get("returnTo");

  useEffect(() => {
    if (inviteToken || contextReturnTo) {
      saveRegistrationInviteContext({ invite: inviteToken, returnTo: contextReturnTo });
    }
  }, [inviteToken, contextReturnTo]);

  const joinContext = useMemo(() => {
    const resolved = resolveRegistrationInviteContext({
      invite: inviteToken,
      returnTo: contextReturnTo,
    });
    return { invite: resolved.invite, returnTo: resolved.returnTo };
  }, [inviteToken, contextReturnTo]);

  const [caps, setCaps] = useState<RegistrationCapabilities | null>(null);
  const [storageNotice] = useState(() => maybeStorageRecoveryNotice());
  const [capsLoaded, setCapsLoaded] = useState(false);
  const [kind, setKind] = useState<RegistrationKind | "">(roleLanding ?? "");
  const [step, setStep] = useState<WizardStep>(phase === "finish" ? "finish" : "types");
  const [displayName, setDisplayName] = useState("");
  const [city, setCity] = useState("");
  const [productCategoryIds, setProductCategoryIds] = useState<string[]>([]);
  const [serviceSpecializationIds, setServiceSpecializationIds] = useState<string[]>([]);
  const [directionLabelById, setDirectionLabelById] = useState<Record<string, string>>({});
  const [registrationTaxonomy, setRegistrationTaxonomy] =
    useState<PartnerTaxonomyResponse | null>(null);
  const [directionsShowValidation, setDirectionsShowValidation] = useState(false);
  const [ownDirections, setOwnDirections] = useState<OwnDirection[]>([]);
  const [error, setError] = useState("");
  const [directionsSaveError, setDirectionsSaveError] = useState("");
  const [busy, setBusy] = useState(false);
  const flowRef = useRef<HTMLDivElement>(null);
  useScrollToStepTop(flowRef, step);
  const finishLock = useRef(false);
  const phaseFinishAppliedKeyRef = useRef<string | null>(null);
  const postFinishHrefRef = useRef<string | null>(null);
  const idempotencyKey = useRef(`join-reg-${Date.now()}-${Math.random().toString(36).slice(2)}`);

  const finishHref = useMemo(
    () => buildJoinFinishHref({ ...joinContext, kind: isJoinRegistrationKind(kind) ? kind : "" }),
    [joinContext, kind],
  );
  const authReturnTo = useMemo(
    () => buildJoinAuthReturnTo({ ...joinContext, kind: isJoinRegistrationKind(kind) ? kind : "" }),
    [joinContext, kind],
  );

  useEffect(() => {
    const hash = typeof window !== "undefined" ? window.location.hash : "";
    const match = hash.match(/^#register\/(agent|specialist|store|company|employee)$/);
    if (match) setKind(match[1] as RegistrationKind);
  }, []);

  useEffect(() => {
    let cancelled = false;
    void fetchRegistrationCapabilitiesClient().then((c) => {
      if (cancelled) return;
      setCaps(c);
      setCapsLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const onFinishPhase = phase === "finish" || step === "finish";

  const finishJoinResolution = useMemo(() => {
    if (!onFinishPhase) return null;
    return readFinishJoinKindResolution(roleLanding);
  }, [onFinishPhase, roleLanding]);

  const finishContextBlocked =
    finishJoinResolution !== null && finishJoinResolution.status !== "ok";

  const finishContextError = useMemo(() => {
    if (!finishJoinResolution || finishJoinResolution.status === "ok") return "";
    return finishJoinContextErrorMessage(finishJoinResolution);
  }, [finishJoinResolution]);

  useEffect(() => {
    if (phase !== "finish") {
      phaseFinishAppliedKeyRef.current = null;
      const saved = loadRegistrationWizardState();
      if (saved?.kind) {
        setKind(saved.kind);
        setStep(saved.step);
      }
      return;
    }
    const restoreKey = `finish:${roleLanding ?? ""}`;
    if (phaseFinishAppliedKeyRef.current === restoreKey) {
      return;
    }
    phaseFinishAppliedKeyRef.current = restoreKey;
    setStep("finish");
    const resolution = readFinishJoinKindResolution(roleLanding);
    if (resolution.status === "ok") {
      setKind(resolution.kind);
    } else if (resolution.status === "mismatch") {
      setKind(resolution.wizardKind);
    }
  }, [phase, roleLanding]);

  useEffect(() => {
    if (!kind) return;
    const draft = loadRegistrationDraft(kind);
    if (draft?.fields.displayName) setDisplayName(draft.fields.displayName);
    if (draft?.fields.city) setCity(draft.fields.city);
    setProductCategoryIds(draft?.fields.productCategoryIds ?? []);
    setServiceSpecializationIds(draft?.fields.serviceSpecializationIds ?? []);
    setOwnDirections(draft?.fields.ownDirections ?? []);
  }, [kind]);

  const includeDirections = registrationKindHasDirectionsStep(kind);

  useEffect(() => {
    if (!includeDirections) {
      setDirectionLabelById({});
      setRegistrationTaxonomy(null);
      return;
    }
    let cancelled = false;
    void fetchPublicPartnerTaxonomy()
      .then((data) => {
        if (cancelled) return;
        const map: Record<string, string> = {};
        for (const item of data.products ?? []) map[item.id] = item.label;
        for (const item of data.services ?? []) map[item.id] = item.label;
        for (const item of data.stages ?? []) map[item.id] = item.label;
        setDirectionLabelById(map);
        setRegistrationTaxonomy(data);
      })
      .catch(() => {
        if (!cancelled) {
          setDirectionLabelById({});
          setRegistrationTaxonomy(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [includeDirections]);

  const agentPathActive = Boolean(caps?.agentRegistrationPathEnabled);
  const joinPathActive = Boolean(caps?.joinRegistrationPathEnabled ?? caps?.agentRegistrationPathEnabled);
  const welcomeActive = Boolean(caps?.welcomeEnabled);

  const activeJoinKind: RegistrationKind | "" = useMemo(() => {
    if (!onFinishPhase) {
      return isJoinRegistrationKind(kind) ? kind : "";
    }
    if (finishJoinResolution?.status === "ok") return finishJoinResolution.kind;
    return "";
  }, [finishJoinResolution, kind, onFinishPhase]);

  const joinKindPathEnabled = useMemo(
    () =>
      isJoinRegistrationKind(activeJoinKind) &&
      isJoinKindRegistrationEnabled(caps, activeJoinKind),
    [activeJoinKind, caps],
  );

  const isJoinNewPath =
    isJoinRegistrationKind(activeJoinKind) &&
    isJoinKindRegistrationEnabled(caps, activeJoinKind);

  const leaveFinishForProfileRestart = useCallback(
    (nextStep: Exclude<WizardStep, "finish">, message?: string) => {
      setDisplayName("");
      setCity("");
      setProductCategoryIds([]);
      setServiceSpecializationIds([]);
      setOwnDirections([]);
      setDirectionsShowValidation(false);
      setDirectionsSaveError("");
      setPreAuthReady(false);
      const restartKind = isJoinRegistrationKind(kind)
        ? kind
        : isJoinRegistrationKind(activeJoinKind)
          ? activeJoinKind
          : null;
      if (restartKind) {
        clearPreAuthConsentAck(restartKind);
        saveRegistrationWizardState({
          step: nextStep,
          kind: restartKind,
          updatedAt: Date.now(),
        });
      }
      if (phase === "finish") {
        phaseFinishAppliedKeyRef.current = null;
        if (restartKind) {
          router.replace(
            buildJoinHref({
              role: restartKind,
              invite: joinContext.invite,
              returnTo: joinContext.returnTo,
            }),
          );
        }
      }
      if (message) setError(message);
      setStep(nextStep);
      finishLock.current = false;
      setBusy(false);
    },
    [activeJoinKind, joinContext, kind, phase, router],
  );

  const [preAuthReady, setPreAuthReady] = useState(false);

  useEffect(() => {
    if (!isJoinRegistrationKind(kind)) {
      setPreAuthReady(false);
      return;
    }
    setPreAuthReady(isPreAuthMessengerGateReady(kind, caps?.preAuthConsents));
  }, [caps?.preAuthConsents, kind, step]);

  useEffect(() => {
    if (phase === "finish" || step === "finish") return;
    const persistStep =
      step === "directions" && !registrationKindHasDirectionsStep(kind) ? "city" : step;
    if (persistStep === "types" || persistStep === "name" || persistStep === "city" || persistStep === "directions" || persistStep === "auth") {
      saveRegistrationWizardState({ step: persistStep, kind, updatedAt: Date.now() });
    }
  }, [step, kind, phase]);

  useEffect(() => {
    if (step === "directions" && !registrationKindHasDirectionsStep(kind)) {
      setStep("city");
    }
  }, [kind, step]);

  const onContinueFromTypes = () => {
    if (!kind) return;
    setError("");
    if (kind === "employee") {
      router.push(buildEmployeeLegacyJoinHref(joinContext));
      return;
    }
    if (isJoinRegistrationKind(kind)) {
      if (isJoinKindRegistrationEnabled(caps, kind)) {
        clearPreAuthConsentAck(kind);
        setPreAuthReady(false);
        setStep("name");
        return;
      }
      if (kind === "agent") {
        setError(
          "Регистрация агента временно недоступна. Повторите позже или войдите в существующий кабинет.",
        );
        return;
      }
    }
    if (kind === "specialist" || kind === "store" || kind === "company") {
      router.push(buildLegacyOnboardingLoginHref(kind));
      return;
    }
    setError("Выберите тип партнёрства для продолжения.");
  };

  const onContinueName = () => {
    const trimmed = displayName.trim();
    if (trimmed.length < 2) {
      setError("Укажите имя (минимум 2 символа)");
      return;
    }
    setError("");
    if (!isJoinRegistrationKind(kind)) return;
    mergeRegistrationDraftFields(kind, { displayName: trimmed });
    setStep("city");
  };

  const onContinueCity = () => {
    const trimmedCity = city.trim();
    if (trimmedCity.length < 2) {
      setError("Укажите город (минимум 2 символа)");
      return;
    }
    setError("");
    if (!isJoinRegistrationKind(kind)) return;
    mergeRegistrationDraftFields(kind, { city: trimmedCity });
    setStep(registrationKindHasDirectionsStep(kind) ? "directions" : "auth");
  };

  const onContinueDirections = () => {
    if (!isJoinRegistrationKind(kind) || !registrationKindHasDirectionsStep(kind)) return;
    const products = kind === "specialist" ? [] : productCategoryIds;
    const services = serviceSpecializationIds;
    if (kind === "specialist") {
      const directionFields = {
        productCategoryIds: products,
        serviceSpecializationIds: services,
        ownDirections,
      };
      if (!registrationDirectionsSelected(kind, directionFields)) {
        setDirectionsShowValidation(true);
        setError(registrationDirectionsValidationError(kind, directionFields));
        return;
      }
      setDirectionsShowValidation(false);
      setError("");
      mergeRegistrationDraftFields(kind, {
        productCategoryIds: products,
        serviceSpecializationIds: services,
        ownDirections,
      });
      setStep("auth");
      return;
    }
    const directionFields = { productCategoryIds: products, serviceSpecializationIds: services };
    if (!registrationDirectionsSelected(kind, directionFields)) {
      setError(registrationDirectionsValidationError(kind, directionFields));
      return;
    }
    setError("");
    mergeRegistrationDraftFields(kind, {
      productCategoryIds: products,
      serviceSpecializationIds: services,
    });
    setStep("auth");
  };

  const selectedDirectionLabels = useMemo(() => {
    const products = kind === "specialist" ? [] : productCategoryIds;
    const ids = [...products, ...serviceSpecializationIds];
    return ids.map((id) => directionLabelById[id] ?? id);
  }, [directionLabelById, kind, productCategoryIds, serviceSpecializationIds]);

  const goBackFromAuth = useCallback(() => {
    setError("");
    setStep(registrationKindHasDirectionsStep(kind) ? "directions" : "city");
  }, [kind]);

  const runJoinFinish = useCallback(async () => {
    if (finishLock.current) return;
    if (onFinishPhase) {
      const resolution = readFinishJoinKindResolution(roleLanding);
      if (resolution.status !== "ok") {
        return;
      }
    }
    finishLock.current = true;
    setBusy(true);
    setError("");
    try {
      const me = await fetchAuthMeSafe();
      if (!me.ok || !me.data.user?.id) {
        setError("Сессия не подтверждена. Войдите снова.");
        finishLock.current = false;
        setBusy(false);
        return;
      }
      const userId = me.data.user.id;
      if (clearDraftOnOwnerMismatch(userId)) {
        leaveFinishForProfileRestart(
          "name",
          "Черновик принадлежал другому входу. Заполните имя и город заново для текущего аккаунта.",
        );
        return;
      }
      const owner = getRegistrationDraftOwner();
      if (owner && owner !== userId) {
        clearAllRegistrationDrafts();
        leaveFinishForProfileRestart(
          "types",
          "Черновик привязан к другому аккаунту. Начните регистрацию заново.",
        );
        return;
      }
      if (!owner) {
        bindRegistrationDraftOwner(userId);
      }

      if (!isJoinRegistrationKind(activeJoinKind) || !joinKindPathEnabled) {
        setError(
          activeJoinKind === "agent"
            ? "Регистрация агента временно недоступна. Повторите позже."
            : "Не удалось определить тип регистрации. Вернитесь и выберите тип снова.",
        );
        setStep(isJoinRegistrationKind(activeJoinKind) ? "auth" : "types");
        finishLock.current = false;
        setBusy(false);
        return;
      }
      const finishKind = activeJoinKind;
      const draft = loadRegistrationDraft(finishKind, userId);
      const name = draft?.fields.displayName?.trim() ?? displayName.trim();
      const cityValue = draft?.fields.city?.trim() ?? city.trim();
      if (!name || !cityValue) {
        leaveFinishForProfileRestart(
          "name",
          "Не хватает данных регистрации. Вернитесь и заполните имя и город.",
        );
        return;
      }

      await postRegistrationJoinFinish({
        kind: finishKind,
        displayName: name,
        city: cityValue,
        idempotencyKey: idempotencyKey.current,
      });
      const readiness = await waitForRegistrationReady();
      if (!readiness || readiness.needsProfileOnboarding || !readiness.canAccessCabinet) {
        setError("Сохранение ещё обрабатывается. Повторите через несколько секунд.");
        finishLock.current = false;
        setBusy(false);
        return;
      }

      let directionsPersistFailed = false;
      if (registrationKindHasDirectionsStep(finishKind)) {
        const products =
          finishKind === "specialist"
            ? []
            : (draft?.fields.productCategoryIds ?? productCategoryIds);
        const services = draft?.fields.serviceSpecializationIds ?? serviceSpecializationIds;
        const finishOwnDirections = draft?.fields.ownDirections ?? ownDirections;
        if (
          registrationDirectionsSelected(finishKind, {
            productCategoryIds: products,
            serviceSpecializationIds: services,
            ownDirections: finishOwnDirections,
          })
        ) {
          try {
            await persistRegistrationWorkingDirections({
              productCategoryIds: products,
              serviceSpecializationIds: services,
              ownDirections: finishOwnDirections,
            });
          } catch {
            directionsPersistFailed = true;
          }
        }
      }

      const completeHref = resolveAgentRegistrationCompleteHref(joinContext);
      postFinishHrefRef.current = completeHref;
      clearAllRegistrationDrafts();
      if (directionsPersistFailed) {
        // Keep finishLock so the finish effect does not retry and wipe the soft error.
        // Re-stash invite so «В кабинет» still reaches /invite after draft wipe.
        if (joinContext.invite) {
          saveRegistrationInviteContext({
            invite: joinContext.invite,
            returnTo: joinContext.returnTo,
          });
        }
        setDirectionsSaveError(REGISTRATION_DIRECTIONS_SAVE_FAILED_MESSAGE);
        setBusy(false);
        return;
      }
      router.replace(completeHref);
      clearRegistrationInviteContext();
      router.refresh();
    } catch (e) {
      setError(mapJoinFinishError(e));
      finishLock.current = false;
    } finally {
      setBusy(false);
    }
  }, [
    activeJoinKind,
    city,
    displayName,
    joinContext,
    joinKindPathEnabled,
    leaveFinishForProfileRestart,
    onFinishPhase,
    productCategoryIds,
    roleLanding,
    router,
    serviceSpecializationIds,
  ]);

  useEffect(() => {
    if (step !== "finish" || finishContextBlocked || !isJoinNewPath || !capsLoaded || !joinKindPathEnabled) {
      return;
    }
    void runJoinFinish();
  }, [step, finishContextBlocked, isJoinNewPath, capsLoaded, joinKindPathEnabled, runJoinFinish]);

  const handleAuthenticated = useCallback(
    (userId: string) => {
      const owner = getRegistrationDraftOwner();
      if (owner && owner !== userId) {
        clearAllRegistrationDrafts();
        leaveFinishForProfileRestart(
          "name",
          "Вход выполнен под другим аккаунтом. Черновик очищен — заполните данные заново.",
        );
        return;
      }
      if (!owner) {
        bindRegistrationDraftOwner(userId);
      }
    },
    [leaveFinishForProfileRestart],
  );

  const typeHint = useMemo(() => {
    if (!roleLanding || !kind) return null;
    if (kind === roleLanding) {
      return `Тип «${REGISTRATION_KIND_LABELS[kind].title}» предвыбран — можно изменить до продолжения.`;
    }
    return null;
  }, [kind, roleLanding]);

  const loginRecovery = `/login?${new URLSearchParams({
    returnTo: authReturnTo,
  }).toString()}`;

  if (!capsLoaded) {
    return (
      <RegistrationPublicShell loginHref={loginRecovery}>
        <p className={styles.status}>Загружаем…</p>
      </RegistrationPublicShell>
    );
  }

  if (!welcomeActive && !agentPathActive) {
    return (
      <RegistrationPublicShell>
        <div className={styles.fallback}>
          <h1>Регистрация партнёров</h1>
          <p>Новый сценарий регистрации пока недоступен. Используйте существующий вход.</p>
          <Link href="/login" className={styles.primaryLink}>
            Войти
          </Link>
        </div>
      </RegistrationPublicShell>
    );
  }

  if (
    step === "auth" &&
    capsLoaded &&
    isJoinRegistrationKind(kind) &&
    !isJoinKindRegistrationEnabled(caps, kind)
  ) {
    return (
      <RegistrationPublicShell loginHref={loginRecovery}>
        <div className={styles.fallback} data-testid="registration-auth-unavailable">
          <h1>Регистрация недоступна</h1>
          <p className={styles.error}>
            {kind === "agent"
              ? "Регистрация агента временно недоступна. Повторите позже."
              : "Этот тип регистрации временно недоступен."}
          </p>
          <Link href={buildJoinHref(joinContext)} className={styles.primaryLink}>
            К выбору типа
          </Link>
          <Link href="/login" className={styles.secondaryLink}>
            Войти
          </Link>
        </div>
      </RegistrationPublicShell>
    );
  }

  if (step === "auth" && isJoinNewPath && isJoinRegistrationKind(kind)) {
    return (
      <RegistrationPublicShell loginHref={loginRecovery}>
        <div className={styles.joinPage} ref={flowRef} data-step-scroll-root>
          <JoinProgress current="auth" includeDirections={includeDirections} />
          {storageNotice ? <p className={styles.notice}>{storageNotice}</p> : null}
          {includeDirections ? (
            <dl className={styles.dataSummary} data-testid="registration-auth-summary">
              {displayName.trim() ? (
                <div>
                  <dt>Имя</dt>
                  <dd>{displayName.trim()}</dd>
                </div>
              ) : null}
              {city.trim() ? (
                <div>
                  <dt>Город</dt>
                  <dd>{city.trim()}</dd>
                </div>
              ) : null}
              {selectedDirectionLabels.length > 0 ? (
                <div>
                  <dt>Категории</dt>
                  <dd>{selectedDirectionLabels.join(", ")}</dd>
                </div>
              ) : null}
            </dl>
          ) : null}
          {!preAuthReady ? (
            <RegistrationPreAuthConsent
              kind={kind}
              preAuthConsents={caps?.preAuthConsents}
              onContinue={() => {
                setPreAuthReady(isPreAuthMessengerGateReady(kind, caps?.preAuthConsents));
              }}
            />
          ) : (
            <AuthFlow
              returnTo={authReturnTo}
              registrationAgentJoin
              registrationJoinKind={kind}
              registrationMessengerGateReady={preAuthReady}
              layout="embedded"
              onAuthenticated={handleAuthenticated}
              onRegistrationBackToData={goBackFromAuth}
            />
          )}
          {!preAuthReady ? (
            <div className={styles.footerActions}>
              <Button type="button" variant="secondary" onClick={goBackFromAuth}>
                {includeDirections ? "Вернуться к данным" : "Назад"}
              </Button>
            </div>
          ) : (
            <div className={styles.footerActions}>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  clearPreAuthConsentAck(kind);
                  setPreAuthReady(false);
                }}
              >
                Изменить согласия
              </Button>
            </div>
          )}
        </div>
      </RegistrationPublicShell>
    );
  }

  if (phase === "finish" && finishContextError) {
    return (
      <RegistrationPublicShell loginHref={loginRecovery}>
        <div className={styles.fallback} data-testid="registration-finish-recovery">
          <h1>Не удалось продолжить регистрацию</h1>
          <p className={styles.error}>{finishContextError}</p>
          <Link href={buildJoinHref(joinContext)} className={styles.primaryLink}>
            К выбору типа
          </Link>
          <Link href="/login" className={styles.secondaryLink}>
            Войти
          </Link>
        </div>
      </RegistrationPublicShell>
    );
  }

  if (step === "finish" && isJoinNewPath && joinKindPathEnabled) {
    return (
      <RegistrationPublicShell loginHref={loginRecovery}>
        <div className={styles.finishWrap} ref={flowRef} data-step-scroll-root>
          <JoinProgress
            current="done"
            includeDirections={registrationKindHasDirectionsStep(activeJoinKind || kind)}
          />
          <h1 data-step-heading tabIndex={-1}>Завершение регистрации</h1>
          {error ? <p className={styles.error}>{error}</p> : null}
          {directionsSaveError ? (
            <p className={styles.error} data-testid="registration-directions-save-error">
              {directionsSaveError}
            </p>
          ) : null}
          {busy && !error && !directionsSaveError ? (
            <p className={styles.status}>Сохраняем профиль…</p>
          ) : null}
          {!busy && directionsSaveError ? (
            <div className={styles.footerActions}>
              <Link href="/profile" className={styles.primaryLink}>
                Открыть профиль
              </Link>
              <Button
                type="button"
                onClick={() => {
                  const href =
                    postFinishHrefRef.current ??
                    resolveAgentRegistrationCompleteHref(joinContext);
                  router.replace(href);
                  clearRegistrationInviteContext();
                  router.refresh();
                }}
              >
                В кабинет
              </Button>
            </div>
          ) : null}
          {!busy && error ? (
            <div className={styles.footerActions}>
              <Link href={loginRecovery} className={styles.secondaryLink}>
                Войти снова
              </Link>
              <Button type="button" onClick={() => void runJoinFinish()}>
                Повторить
              </Button>
            </div>
          ) : null}
        </div>
      </RegistrationPublicShell>
    );
  }

  if (step === "finish" && isJoinRegistrationKind(activeJoinKind) && !joinKindPathEnabled) {
    return (
      <RegistrationPublicShell loginHref={loginRecovery}>
        <div className={styles.fallback}>
          <h1>Регистрация недоступна</h1>
          <p className={styles.error}>
            {activeJoinKind === "agent"
              ? "Регистрация агента временно недоступна. Повторите позже."
              : "Этот тип регистрации временно недоступен."}
          </p>
          <Link href={buildJoinHref(joinContext)} className={styles.primaryLink}>
            К выбору типа
          </Link>
          <Link href="/login" className={styles.secondaryLink}>
            Войти
          </Link>
        </div>
      </RegistrationPublicShell>
    );
  }

  if (searchParams.get("legacy") === "1" && (kind === "employee" || roleLanding === "employee")) {
    return (
      <RegistrationPublicShell loginHref={buildEmployeeLoginHref(joinContext)}>
        <div className={styles.fallback}>
          <h1>Сотрудник организации</h1>
          <p className={styles.workspaceNote}>
            Рабочее пространство организации открывается только после принятого приглашения. Без
            приглашения доступ к данным организации не выдаётся.
          </p>
          {inviteToken ? (
            <p className={styles.hint}>Приглашение сохранено в контексте входа. Автоматически не принимаем.</p>
          ) : null}
          <Link href={buildEmployeeLoginHref(joinContext)} className={styles.primaryLink}>
            Войти
          </Link>
          <Link href={buildJoinHref(joinContext)} className={styles.secondaryLink}>
            Выбрать другой тип
          </Link>
        </div>
      </RegistrationPublicShell>
    );
  }

  return (
    <RegistrationPublicShell loginHref={loginRecovery}>
      {storageNotice ? <p className={styles.notice}>{storageNotice}</p> : null}
      {step === "types" ? (
        <div className={styles.typesRegistration} ref={flowRef} data-step-scroll-root>
          <JoinProgress
            current="types"
            layout="typesRegistration"
            includeDirections={includeDirections}
          />
          <div className={styles.typesIntro}>
            <p className={styles.typesEyebrow}>
              Регистрация · шаг 1 из {includeDirections ? 5 : 4}
            </p>
            <h1 data-step-heading tabIndex={-1}>Какой тип партнёрства вам подходит?</h1>
            <p className={styles.workspaceNote}>
              Сравните варианты и выберите, как планируете работать. Затем начнём заполнять данные
              по шагам.
            </p>
            {typeHint ? <p className={styles.hint}>{typeHint}</p> : null}
          </div>
          <ul className={styles.typeList} data-testid="registration-types-grid">
            {ALL_KINDS.map((k) => (
              <li key={k}>
                <label className={kind === k ? styles.typeCardActive : styles.typeCard}>
                  <input
                    type="radio"
                    name="registrationKind"
                    value={k}
                    checked={kind === k}
                    onChange={() => {
                      if (isJoinRegistrationKind(kind) && kind !== k) {
                        clearPreAuthConsentAck(kind);
                      }
                      setKind(k);
                      setPreAuthReady(false);
                      setError("");
                    }}
                  />
                  <span className={styles.typeCardIcon}>
                    <RegistrationKindIcon kind={k} />
                  </span>
                  <span className={styles.typeTitle}>{REGISTRATION_KIND_LABELS[k].title}</span>
                  <span className={styles.typeDesc}>
                    {REGISTRATION_KIND_LABELS[k].lead}
                    <br />
                    {REGISTRATION_KIND_LABELS[k].detail}
                  </span>
                </label>
              </li>
            ))}
          </ul>
          {error ? <p className={styles.error}>{error}</p> : null}
          <div className={styles.typeChoiceFooter}>
            <p className={styles.typeTeamNote}>
              Один аккаунт может совмещать личную деятельность и работу в команде.
              <br />
              Рабочие пространства и данные при этом разделены.
            </p>
            <div className={styles.typeFooterActions}>
              <Button
                type="button"
                className={styles.typeContinueBtn}
                disabled={!kind}
                onClick={onContinueFromTypes}
              >
                Продолжить →
              </Button>
              <Link href={loginRecovery} className={styles.typeLoginSecondary}>
                Уже есть аккаунт? Войти
              </Link>
              <Link href={buildWelcomeHref(joinContext)} className={styles.backToWelcome}>
                К приветствию
              </Link>
            </div>
          </div>
        </div>
      ) : null}

      {step !== "types" ? (
      <div className={styles.joinPage} ref={flowRef} data-step-scroll-root>
        {step === "name" && isJoinNewPath ? (
          <>
            <JoinProgress current="data" includeDirections={includeDirections} />
            <h1 data-step-heading tabIndex={-1}>Ваши данные</h1>
            <p className={styles.muted}>Как к вам обращаться?</p>
            <TextField
              label="Имя"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              autoComplete="name"
              maxLength={120}
            />
            {error ? <p className={styles.error}>{error}</p> : null}
            <div className={styles.footerActions}>
              <Button type="button" variant="secondary" onClick={() => setStep("types")}>
                Назад
              </Button>
              <Button type="button" onClick={onContinueName}>
                Продолжить
              </Button>
            </div>
          </>
        ) : null}

        {step === "city" && isJoinNewPath ? (
          <>
            <JoinProgress current="data" includeDirections={includeDirections} />
            <h1 data-step-heading tabIndex={-1}>Ваши данные</h1>
            <p className={styles.muted}>В каком городе вы работаете?</p>
            <TextField
              label="Город"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              autoComplete="address-level2"
              maxLength={120}
            />
            {error ? <p className={styles.error}>{error}</p> : null}
            <div className={styles.footerActions}>
              <Button type="button" variant="secondary" onClick={() => setStep("name")}>
                Назад
              </Button>
              <Button type="button" onClick={onContinueCity}>
                Продолжить
              </Button>
            </div>
          </>
        ) : null}

        {step === "directions" && isJoinNewPath && includeDirections ? (
          <>
            <JoinProgress current="directions" includeDirections />
            <h1 data-step-heading tabIndex={-1}>
              Чем вы занимаетесь?
            </h1>
            <p className={styles.muted}>
              {kind === "specialist"
                ? "Один ответ настраивает всё сразу: как вас видят в каталоге клиенты и партнёры, по каким работам создаются сертификаты и приглашения и что будет на главной. Можно выбрать оба варианта."
                : "Отметьте товары и услуги, которые предлагаете. Можно несколько. По ним создаются сертификаты и приглашения, поэтому после входа заходить в профиль не придётся."}
            </p>
            <div data-testid="registration-directions-picker">
              {kind === "specialist" ? (
                registrationTaxonomy ? (
                  <RegistrationSpecialistRepairPath
                    taxonomy={registrationTaxonomy}
                    serviceSpecializationIds={serviceSpecializationIds}
                    ownDirections={ownDirections}
                    onChange={(change) => {
                      const persisted = repairPathPersistedIdsFromChange(change);
                      setServiceSpecializationIds(persisted.serviceSpecializationIds);
                      setOwnDirections(change.ownDirections);
                      if (isJoinRegistrationKind(kind)) {
                        mergeRegistrationDraftFields(kind, {
                          serviceSpecializationIds: persisted.serviceSpecializationIds,
                          productCategoryIds: [],
                          ownDirections: change.ownDirections,
                          navigatorStageIds: change.navigatorStageIds,
                        });
                      }
                      if (registrationDirectionsSelected(kind, {
                        productCategoryIds: [],
                        serviceSpecializationIds: persisted.serviceSpecializationIds,
                        ownDirections: change.ownDirections,
                      })) {
                        setDirectionsShowValidation(false);
                        setError("");
                      }
                    }}
                  />
                ) : (
                  <p className={styles.muted}>Загружаем справочник работ…</p>
                )
              ) : (
                <ProfileDirectionsPicker
                  loadTaxonomy={fetchPublicPartnerTaxonomy}
                  omitLead
                  omitNavigatorStagesAndPrimary
                  tileLayout
                  partnerType={kind === "company" ? "COMPANY" : "STORE"}
                  productCategoryIds={productCategoryIds}
                  serviceSpecializationIds={serviceSpecializationIds}
                  navigatorStageIds={[]}
                  primaryDirection={null}
                  onChangeProducts={(ids) => {
                    setProductCategoryIds(ids);
                    if (isJoinRegistrationKind(kind)) {
                      mergeRegistrationDraftFields(kind, { productCategoryIds: ids });
                    }
                  }}
                  onChangeServices={(ids) => {
                    setServiceSpecializationIds(ids);
                    if (isJoinRegistrationKind(kind)) {
                      mergeRegistrationDraftFields(kind, {
                        serviceSpecializationIds: ids,
                        productCategoryIds,
                      });
                    }
                  }}
                  onChangeStages={() => {}}
                  onChangePrimary={() => {}}
                />
              )}
            </div>
            {error ? <p className={styles.error}>{error}</p> : null}
            <div className={styles.footerActions}>
              <Button type="button" variant="secondary" onClick={() => setStep("city")}>
                Назад
              </Button>
              <Button type="button" onClick={onContinueDirections}>
                Продолжить
              </Button>
            </div>
          </>
        ) : null}
      </div>
      ) : null}
    </RegistrationPublicShell>
  );
}

function RegistrationSpecialistRepairPath({
  taxonomy,
  serviceSpecializationIds,
  ownDirections,
  onChange,
}: {
  taxonomy: PartnerTaxonomyResponse;
  serviceSpecializationIds: string[];
  ownDirections: OwnDirection[];
  onChange: (change: RepairPathChange) => void;
}) {
  const split = useMemo(
    () =>
      repairPathExtraFromProfile(taxonomy, {
        productCategoryIds: [],
        serviceSpecializationIds,
      }),
  [serviceSpecializationIds, taxonomy]);

  return (
    <>
      <DirectionsRepairPathField
        taxonomy={taxonomy}
        partnerType="MASTER"
        productCategoryIds={split.productCategoryIds}
        serviceSpecializationIds={split.serviceSpecializationIds}
        navigatorStageIds={[]}
        ownDirections={ownDirections}
        extra={split.extra}
        testIdPrefix="wm-path"
        onChange={onChange}
      />
    </>
  );
}
