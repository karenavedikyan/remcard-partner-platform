import { loadAuthLoginPending } from "@/lib/auth-login-pending";
import { sanitizeLoginKey } from "@/lib/auth-login-key";
import {
  loadRegistrationDraft,
  loadRegistrationWizardState,
} from "./draft";
import { isJoinRegistrationKind } from "./join-finish";
import { loadPreAuthConsentSnapshot } from "./pre-auth-consent";
import { buildJoinFinishHref } from "./routing";
import {
  REGISTRATION_KIND_TO_PARTNER_TYPE,
  type RegistrationKind,
} from "./types";

const JOIN_KINDS: RegistrationKind[] = ["agent", "specialist", "store", "company"];

export type PendingLoginRegistrationFinish = {
  mode: "finish";
  kind: RegistrationKind;
  returnTo: string;
};

export type PendingLoginRegistrationOnboardingHint = {
  mode: "onboarding";
  kind: RegistrationKind;
  partnerType?: "MASTER" | "STORE" | "COMPANY";
  city?: string;
  returnTo: string;
};

export type PendingLoginRegistrationResolution =
  | PendingLoginRegistrationFinish
  | PendingLoginRegistrationOnboardingHint
  | null;

function draftHasNameAndCity(kind: RegistrationKind): boolean {
  const draft = loadRegistrationDraft(kind);
  const name = draft?.fields.displayName?.trim();
  const city = draft?.fields.city?.trim();
  return Boolean(name && city);
}

/** Prefer wizard kind, then a draft with name+city, then a pre-auth consent snapshot. */
export function resolveJoinKindFromLocalRegistrationState(): RegistrationKind | null {
  const wizard = loadRegistrationWizardState();
  if (wizard?.kind && isJoinRegistrationKind(wizard.kind)) {
    return wizard.kind;
  }
  for (const kind of JOIN_KINDS) {
    if (draftHasNameAndCity(kind)) return kind;
  }
  for (const kind of JOIN_KINDS) {
    if (loadPreAuthConsentSnapshot(kind)) return kind;
  }
  return null;
}

/**
 * Inspect local registration when arriving via bot loginKey or the messenger
 * code wait screen during an in-progress join registration.
 */
export function shouldInspectLocalRegistrationOnLogin(input: {
  loginKey?: string | null;
  registrationFromUrl?: boolean;
}): boolean {
  if (input.registrationFromUrl) return false;
  if (sanitizeLoginKey(input.loginKey)) return true;
  if (!loadAuthLoginPending()) return false;
  const wizard = loadRegistrationWizardState();
  return Boolean(wizard?.step === "auth" && isJoinRegistrationKind(wizard.kind));
}

/**
 * When loginKey / code wait lands on /login without registration query params,
 * continue join finish if a draft has name+city; otherwise keep onboarding and
 * prefill type/city from whatever local state is still available.
 */
export function resolvePendingLoginRegistrationFromStorage(): PendingLoginRegistrationResolution {
  const kind = resolveJoinKindFromLocalRegistrationState();
  if (!kind) return null;

  if (draftHasNameAndCity(kind)) {
    return {
      mode: "finish",
      kind,
      returnTo: buildJoinFinishHref({ kind }),
    };
  }

  const draft = loadRegistrationDraft(kind);
  const partnerType = REGISTRATION_KIND_TO_PARTNER_TYPE[kind];
  const city = draft?.fields.city?.trim() || undefined;
  if (!partnerType && !city) {
    return null;
  }

  const params = new URLSearchParams();
  if (partnerType) params.set("partnerType", partnerType);
  return {
    mode: "onboarding",
    kind,
    partnerType,
    city,
    returnTo: params.size > 0 ? `/onboarding?${params.toString()}` : "/onboarding",
  };
}

/** Client-side soft prefill for legacy onboarding when join draft is incomplete. */
export function readOnboardingPrefillFromRegistrationStorage(): {
  partnerType?: "MASTER" | "STORE" | "COMPANY";
  city?: string;
  displayName?: string;
} {
  const kind = resolveJoinKindFromLocalRegistrationState();
  if (!kind) return {};
  const draft = loadRegistrationDraft(kind);
  return {
    partnerType: REGISTRATION_KIND_TO_PARTNER_TYPE[kind],
    city: draft?.fields.city?.trim() || undefined,
    displayName: draft?.fields.displayName?.trim() || undefined,
  };
}
