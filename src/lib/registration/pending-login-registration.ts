import { loadAuthLoginPending } from "@/lib/auth-login-pending";
import { sanitizeLoginKey } from "@/lib/auth-login-key";
import {
  buildJoinHref,
  loadRegistrationDraft,
  loadRegistrationWizardState,
} from "./draft";
import { isJoinRegistrationKind } from "./join-finish";
import { loadPreAuthConsentSnapshot } from "./pre-auth-consent";
import { buildJoinFinishHref } from "./routing";
import type { RegistrationKind } from "./types";

const JOIN_KINDS: RegistrationKind[] = ["agent", "specialist", "store", "company"];

export type PendingLoginRegistrationFinish = {
  mode: "finish";
  kind: RegistrationKind;
  returnTo: string;
};

/** No complete draft: continue in the same /join wizard (not OnboardingForm). */
export type PendingLoginRegistrationJoinRestart = {
  mode: "join";
  kind: RegistrationKind | null;
  returnTo: string;
};

export type PendingLoginRegistrationResolution =
  | PendingLoginRegistrationFinish
  | PendingLoginRegistrationJoinRestart;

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
 * or when the bot sets a session and the root sends the user to /onboarding:
 * - complete draft (name+city) → join finish;
 * - otherwise → same /join wizard steps (type, name, city, categories, consents),
 *   never legacy OnboardingForm.
 */
export function resolvePendingLoginRegistrationFromStorage(): PendingLoginRegistrationResolution {
  const kind = resolveJoinKindFromLocalRegistrationState();
  if (kind && draftHasNameAndCity(kind)) {
    return {
      mode: "finish",
      kind,
      returnTo: buildJoinFinishHref({ kind }),
    };
  }
  const joinKind = kind && isJoinRegistrationKind(kind) ? kind : null;
  return {
    mode: "join",
    kind: joinKind,
    returnTo: buildJoinHref({ role: joinKind }),
  };
}

/** Invite / admin returnTo keep the legacy onboarding surface. */
export function shouldKeepLegacyOnboardingForm(returnTo: string | null | undefined): boolean {
  const raw = returnTo?.trim() ?? "";
  if (raw.startsWith("/invite/")) return true;
  if (raw === "/admin" || raw.startsWith("/admin/")) return true;
  return false;
}

/**
 * Client redirect for /onboarding when the bot already created a session and the
 * root sent a new partner here. Returns null only for invite/admin returnTo.
 */
export function resolveOnboardingClientRedirect(
  returnTo: string | null | undefined,
): string | null {
  if (shouldKeepLegacyOnboardingForm(returnTo)) return null;
  return resolvePendingLoginRegistrationFromStorage().returnTo;
}
