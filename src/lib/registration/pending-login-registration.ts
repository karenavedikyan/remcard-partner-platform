import { loadAuthLoginPending } from "@/lib/auth-login-pending";
import { sanitizeLoginKey } from "@/lib/auth-login-key";
import {
  buildJoinHref,
  loadRegistrationDraft,
  loadRegistrationWizardState,
  resolveRegistrationInviteContext,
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

/** No complete draft: continue in the same /join wizard. */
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
 * Continue registration from local storage:
 * - complete draft (name+city) → join finish;
 * - otherwise → same /join wizard steps.
 * Used from /login (loginKey) and legacy /onboarding redirect.
 */
export function resolvePendingLoginRegistrationFromStorage(): PendingLoginRegistrationResolution {
  const kind = resolveJoinKindFromLocalRegistrationState();
  const inviteContext = resolveRegistrationInviteContext();
  if (kind && draftHasNameAndCity(kind)) {
    return {
      mode: "finish",
      kind,
      returnTo: buildJoinFinishHref({
        kind,
        invite: inviteContext.invite,
        returnTo: inviteContext.returnTo,
      }),
    };
  }
  const joinKind = kind && isJoinRegistrationKind(kind) ? kind : null;
  return {
    mode: "join",
    kind: joinKind,
    returnTo: buildJoinHref({
      role: joinKind,
      invite: inviteContext.invite,
      returnTo: inviteContext.returnTo,
    }),
  };
}
