"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { RemcardApiError } from "@/lib/api-client";
import type { ProProfileUser } from "@/lib/types";
import { dispatchCabinetVariantChanged } from "./events";
import {
  normalizeCabinetVariantOverride,
  resolveEffectiveCabinetVariant,
  resolveEffectiveCabinetVariantId,
} from "./effective";
import { persistCabinetVariantOverride } from "./persist";
import { cabinetVariantsForPartnerType } from "./role-filter";
import type { CabinetVariant, CabinetVariantId } from "./types";

export type CabinetVariantProfileSlice = Pick<
  ProProfileUser,
  "partnerType" | "specializations" | "cabinetVariantOverride"
>;

type CabinetVariantContextValue = {
  override: CabinetVariantId | null;
  effectiveVariantId: CabinetVariantId | null;
  effectiveVariant: CabinetVariant | null;
  availableVariants: CabinetVariant[];
  saving: boolean;
  error: string;
  syncFromProfile: (slice: CabinetVariantProfileSlice) => void;
  saveOverride: (next: CabinetVariantId | null) => Promise<CabinetVariantId | null | false>;
  clearError: () => void;
};

const CabinetVariantContext = createContext<CabinetVariantContextValue | null>(null);

type CabinetVariantProviderProps = {
  initialPartnerType?: string | null;
  initialSpecializations?: readonly string[];
  initialOverride?: CabinetVariantId | null;
  children: ReactNode;
};

export function CabinetVariantProvider({
  initialPartnerType = null,
  initialSpecializations = [],
  initialOverride = null,
  children,
}: CabinetVariantProviderProps) {
  const [partnerType, setPartnerType] = useState(initialPartnerType ?? null);
  const [specializations, setSpecializations] = useState<readonly string[]>(initialSpecializations);
  const [override, setOverride] = useState<CabinetVariantId | null>(
    normalizeCabinetVariantOverride(initialPartnerType, initialOverride),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const availableVariants = useMemo(
    () => cabinetVariantsForPartnerType(partnerType),
    [partnerType],
  );

  const effectiveVariant = useMemo(
    () => resolveEffectiveCabinetVariant({ partnerType, specializations, override }),
    [partnerType, specializations, override],
  );

  const effectiveVariantId = useMemo(
    () => resolveEffectiveCabinetVariantId({ partnerType, specializations, override }),
    [partnerType, specializations, override],
  );

  const syncFromProfile = useCallback((slice: CabinetVariantProfileSlice) => {
    setPartnerType(slice.partnerType ?? null);
    setSpecializations(slice.specializations ?? []);
    setOverride(
      normalizeCabinetVariantOverride(slice.partnerType, slice.cabinetVariantOverride ?? null),
    );
  }, []);

  const clearError = useCallback(() => setError(""), []);

  const saveOverride = useCallback(
    async (next: CabinetVariantId | null): Promise<CabinetVariantId | null | false> => {
      const normalized = normalizeCabinetVariantOverride(partnerType, next);
      if (next !== null && normalized === null) {
        setError("Этот вариант недоступен для вашего типа партнёра");
        return false;
      }
      setSaving(true);
      setError("");
      try {
        const res = await persistCabinetVariantOverride(normalized);
        const saved = normalizeCabinetVariantOverride(partnerType, res.cabinetVariantOverride);
        setOverride(saved);
        dispatchCabinetVariantChanged();
        return saved;
      } catch (caught) {
        setError(caught instanceof RemcardApiError ? caught.message : "Не удалось сохранить");
        return false;
      } finally {
        setSaving(false);
      }
    },
    [partnerType],
  );

  const value = useMemo(
    (): CabinetVariantContextValue => ({
      override,
      effectiveVariantId,
      effectiveVariant,
      availableVariants,
      saving,
      error,
      syncFromProfile,
      saveOverride,
      clearError,
    }),
    [
      override,
      effectiveVariantId,
      effectiveVariant,
      availableVariants,
      saving,
      error,
      syncFromProfile,
      saveOverride,
      clearError,
    ],
  );

  return (
    <CabinetVariantContext.Provider value={value}>{children}</CabinetVariantContext.Provider>
  );
}

export function useCabinetVariant(): CabinetVariantContextValue {
  const ctx = useContext(CabinetVariantContext);
  if (!ctx) {
    throw new Error("useCabinetVariant must be used within CabinetVariantProvider");
  }
  return ctx;
}

export function useCabinetVariantOptional(): CabinetVariantContextValue | null {
  return useContext(CabinetVariantContext);
}