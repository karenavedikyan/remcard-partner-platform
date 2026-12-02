import { sanitizeReturnTo } from "@/lib/auth-flow";
import type { RegistrationDraft, RegistrationDraftFields, RegistrationKind } from "./types";
import {
  readPersisted,
  registrationBrowserStorageDegraded,
  removePersisted,
  writePersisted,
} from "./browser-persistence";
import { clearAllPreAuthConsentAcks } from "./pre-auth-consent";

const STORAGE_PREFIX = "remcard.registration.draft.v1";
const OWNER_PREFIX = "remcard.registration.owner.v1";
const WIZARD_PREFIX = "remcard.registration.wizard.v1";
const INVITE_PREFIX = "remcard.registration.invite.v1";
const TTL_MS = 7 * 24 * 60 * 60 * 1000;

const INVITE_TOKEN_RE = /^[\w-]+$/;

export type RegistrationInviteContext = {
  invite: string;
  returnTo: string;
  updatedAt: number;
};

/** Extract invite token from a safe /invite/<token> returnTo. Never log the token. */
export function parseInviteTokenFromReturnTo(returnTo: string | null | undefined): string | null {
  const safe = sanitizeReturnTo(returnTo);
  if (!safe) return null;
  const path = safe.split("?")[0]?.split("#")[0] ?? safe;
  const match = /^\/invite\/([\w-]+)\/?$/.exec(path);
  const token = match?.[1]?.trim() ?? "";
  return token && INVITE_TOKEN_RE.test(token) ? token : null;
}

function normalizeInviteToken(raw: string | null | undefined): string | null {
  const token = raw?.trim() ?? "";
  return token && INVITE_TOKEN_RE.test(token) ? token : null;
}

/**
 * Persist invite token (+ safe returnTo) with the registration draft so a bot
 * «Войти в кабинет» new tab can finish onto /invite/<token>.
 */
export function saveRegistrationInviteContext(input: {
  invite?: string | null;
  returnTo?: string | null;
}): RegistrationInviteContext | null {
  const invite =
    normalizeInviteToken(input.invite) ?? parseInviteTokenFromReturnTo(input.returnTo);
  if (!invite) return null;
  const invitePath = `/invite/${invite}`;
  const rawReturn = sanitizeReturnTo(input.returnTo);
  const safeReturn =
    rawReturn && !rawReturn.startsWith("/join")
      ? rawReturn
      : sanitizeReturnTo(invitePath) ?? invitePath;
  const payload: RegistrationInviteContext = {
    invite,
    returnTo: safeReturn,
    updatedAt: Date.now(),
  };
  writePersisted(INVITE_PREFIX, JSON.stringify(payload));
  return payload;
}

export function loadRegistrationInviteContext(
  expectedOwnerId?: string | null,
): RegistrationInviteContext | null {
  const owner = getRegistrationDraftOwner();
  if (expectedOwnerId && owner && owner !== expectedOwnerId) {
    return null;
  }
  const raw = readPersisted(INVITE_PREFIX);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as RegistrationInviteContext;
    if (!parsed?.invite || typeof parsed.updatedAt !== "number") {
      removePersisted(INVITE_PREFIX);
      return null;
    }
    if (Date.now() - parsed.updatedAt > TTL_MS) {
      removePersisted(INVITE_PREFIX);
      return null;
    }
    const invite = normalizeInviteToken(parsed.invite);
    if (!invite) {
      removePersisted(INVITE_PREFIX);
      return null;
    }
    const returnTo =
      sanitizeReturnTo(parsed.returnTo) ??
      (sanitizeReturnTo(`/invite/${invite}`) ? `/invite/${invite}` : null);
    if (!returnTo) {
      removePersisted(INVITE_PREFIX);
      return null;
    }
    return { invite, returnTo, updatedAt: parsed.updatedAt };
  } catch {
    removePersisted(INVITE_PREFIX);
    return null;
  }
}

export function clearRegistrationInviteContext(): void {
  removePersisted(INVITE_PREFIX);
}

/** Merge query invite/returnTo with persisted context (query wins). */
export function resolveRegistrationInviteContext(input?: {
  invite?: string | null;
  returnTo?: string | null;
  expectedOwnerId?: string | null;
}): { invite: string | null; returnTo: string | null } {
  const stored = loadRegistrationInviteContext(input?.expectedOwnerId);
  const invite =
    normalizeInviteToken(input?.invite) ??
    parseInviteTokenFromReturnTo(input?.returnTo) ??
    stored?.invite ??
    null;
  const rawReturn = sanitizeReturnTo(input?.returnTo);
  const returnTo =
    (rawReturn && !rawReturn.startsWith("/join") ? rawReturn : null) ??
    stored?.returnTo ??
    (invite && sanitizeReturnTo(`/invite/${invite}`) ? `/invite/${invite}` : null);
  return { invite, returnTo };
}

let storageWarningShown = false;

export function registrationStorageDegraded(): boolean {
  return registrationBrowserStorageDegraded();
}

export function maybeStorageRecoveryNotice(): string | null {
  if (!registrationStorageDegraded()) return null;
  if (storageWarningShown) return null;
  storageWarningShown = true;
  return "Браузер ограничил сохранение черновика. Не закрывайте вкладку до завершения регистрации.";
}

function storageKey(kind: RegistrationKind): string {
  return `${STORAGE_PREFIX}:${kind}`;
}

function parseDraft(raw: string | null): RegistrationDraft | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as RegistrationDraft;
    if (!parsed?.kind || !parsed.fields || typeof parsed.updatedAt !== "number") {
      return null;
    }
    if (Date.now() - parsed.updatedAt > TTL_MS) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function bindRegistrationDraftOwner(userId: string | null): void {
  if (!userId) {
    removePersisted(OWNER_PREFIX);
    return;
  }
  writePersisted(OWNER_PREFIX, userId);
}

export function getRegistrationDraftOwner(): string | null {
  return readPersisted(OWNER_PREFIX);
}

export function clearRegistrationDraftOwner(): void {
  removePersisted(OWNER_PREFIX);
}

export function loadRegistrationDraft(
  kind: RegistrationKind,
  expectedOwnerId?: string | null,
): RegistrationDraft | null {
  const owner = getRegistrationDraftOwner();
  if (expectedOwnerId && owner && owner !== expectedOwnerId) {
    return null;
  }
  const parsed = parseDraft(readPersisted(storageKey(kind)));
  if (!parsed) {
    removePersisted(storageKey(kind));
    return null;
  }
  return parsed;
}

export function saveRegistrationDraft(
  kind: RegistrationKind,
  fields: RegistrationDraftFields,
  ownerUserId?: string | null,
): RegistrationDraft {
  if (ownerUserId) {
    bindRegistrationDraftOwner(ownerUserId);
  }
  const draft: RegistrationDraft = {
    kind,
    fields: { ...fields },
    updatedAt: Date.now(),
  };
  writePersisted(storageKey(kind), JSON.stringify(draft));
  return draft;
}

export function clearRegistrationDraft(kind: RegistrationKind): void {
  removePersisted(storageKey(kind));
}

export function clearAllRegistrationDrafts(): void {
  (["agent", "specialist", "store", "company", "employee"] as RegistrationKind[]).forEach(
    (kind) => clearRegistrationDraft(kind),
  );
  clearRegistrationDraftOwner();
  removePersisted(WIZARD_PREFIX);
  clearRegistrationInviteContext();
  clearAllPreAuthConsentAcks();
}

export function mergeRegistrationDraftFields(
  kind: RegistrationKind,
  patch: RegistrationDraftFields,
): RegistrationDraft {
  const existing = loadRegistrationDraft(kind);
  return saveRegistrationDraft(kind, { ...(existing?.fields ?? {}), ...patch });
}

/** Reject draft when bound to another authenticated subject. */
export function loadAgentDraftForUser(userId: string): RegistrationDraft | null {
  const owner = getRegistrationDraftOwner();
  if (owner && owner !== userId) {
    return null;
  }
  return loadRegistrationDraft("agent", userId);
}

export function clearDraftOnOwnerMismatch(userId: string): boolean {
  const owner = getRegistrationDraftOwner();
  if (owner && owner !== userId) {
    clearAllRegistrationDrafts();
    return true;
  }
  return false;
}

export type RegistrationWizardPersisted = {
  step: "types" | "name" | "city" | "directions" | "auth";
  kind: RegistrationKind | "";
  updatedAt: number;
};

export function saveRegistrationWizardState(state: RegistrationWizardPersisted): void {
  writePersisted(WIZARD_PREFIX, JSON.stringify({ ...state, updatedAt: Date.now() }));
}

export function loadRegistrationWizardState(): RegistrationWizardPersisted | null {
  const raw = readPersisted(WIZARD_PREFIX);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as RegistrationWizardPersisted;
    if (!parsed || typeof parsed.updatedAt !== "number") return null;
    if (Date.now() - parsed.updatedAt > TTL_MS) {
      removePersisted(WIZARD_PREFIX);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function buildJoinHref(params: {
  role?: RegistrationKind | null;
  invite?: string | null;
  returnTo?: string | null;
  /** When false, do not fill missing invite/returnTo from storage (default true). */
  useStoredInvite?: boolean;
}): string {
  const resolved =
    params.useStoredInvite === false
      ? {
          invite: normalizeInviteToken(params.invite),
          returnTo: sanitizeReturnTo(params.returnTo),
        }
      : resolveRegistrationInviteContext({
          invite: params.invite,
          returnTo: params.returnTo,
        });
  const q = new URLSearchParams();
  if (params.role) q.set("role", params.role);
  if (resolved.invite) q.set("invite", resolved.invite);
  if (resolved.returnTo) q.set("returnTo", resolved.returnTo);
  const qs = q.toString();
  return qs ? `/join?${qs}` : "/join";
}

/** When join path for a kind is disabled, continue via login → /join with role. */
export function buildLegacyOnboardingLoginHref(kind: RegistrationKind): string {
  const role =
    kind === "specialist" || kind === "store" || kind === "company" || kind === "agent"
      ? kind
      : null;
  const returnTo = buildJoinHref({ role });
  return `/login?returnTo=${encodeURIComponent(returnTo)}&registration=legacy`;
}

export { TTL_MS as REGISTRATION_DRAFT_TTL_MS };
