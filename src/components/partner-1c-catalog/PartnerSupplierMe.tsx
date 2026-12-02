"use client";

import { useCallback, useEffect, useState } from "react";
import { RemcardApiError, remcardFetch } from "@/lib/api-client";
import type { ProProfileResponse } from "@/lib/types";
import {
  fetchSupplierStatus,
  parseSupplierCardApiError,
  patchSupplierApplication,
  patchSupplierCard,
  submitSupplierApplication,
} from "@/lib/partner-supplier-card/api";
import {
  applicationFormFromProfile,
  blankApplicationForm,
} from "@/lib/partner-supplier-card/form";
import type {
  PartnerProfileSeed,
  SupplierApplicationFormState,
  SupplierCategoryDecisionWire,
  SupplierProfileWire,
} from "@/lib/partner-supplier-card/types";
import { PartnerSupplierApplicationForm } from "./PartnerSupplierApplicationForm";
import { PartnerSupplierStatusBlock } from "./PartnerSupplierStatusBlock";

function seedFromProfile(profile: ProProfileResponse | null): PartnerProfileSeed {
  if (!profile) return {};
  const org = profile.organization;
  return {
    name: org?.name ?? null,
    city: org?.publicCatalogCity ?? null,
    phone: org?.publicPhone ?? null,
    email: org?.publicEmail ?? null,
    about: org?.description ?? null,
    website: org?.website ?? null,
  };
}

type Props = {
  onFormOpenChange?: (open: boolean) => void;
};

export function PartnerSupplierMe({ onFormOpenChange }: Props = {}) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [profile, setProfile] = useState<SupplierProfileWire | null>(null);
  const [categories, setCategories] = useState<SupplierCategoryDecisionWire[]>([]);
  const [pageOpen, setPageOpen] = useState(false);
  const [formInitial, setFormInitial] = useState<SupplierApplicationFormState>(blankApplicationForm());
  const [formKey, setFormKey] = useState(0);
  const [profileSeed, setProfileSeed] = useState<PartnerProfileSeed>({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [cardSavedNotice, setCardSavedNotice] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    setUnavailable(false);
    try {
      const [status, pro] = await Promise.all([
        fetchSupplierStatus(),
        remcardFetch<ProProfileResponse>("/api/pro/profile").catch(() => null),
      ]);
      setProfile(status.profile);
      setCategories(status.categories);
      setProfileSeed(seedFromProfile(pro));
      const selected =
        status.profile?.status === "APPROVED" || status.profile?.status === "REVOKED"
          ? status.categories.filter((c) => c.approved).map((c) => c.category)
          : status.categories.map((c) => c.category);
      setFormInitial(applicationFormFromProfile(status.profile, selected));
    } catch (e) {
      if (e instanceof RemcardApiError && (e.status === 403 || e.status === 404)) {
        setUnavailable(true);
      } else {
        setError(parseSupplierCardApiError(e));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openForm = () => {
    setFormError(null);
    setCardSavedNotice(false);
    setPageOpen(true);
    onFormOpenChange?.(true);
    if (typeof window !== "undefined") window.scrollTo({ top: 0 });
  };

  const closeForm = () => {
    setPageOpen(false);
    onFormOpenChange?.(false);
    setFormError(null);
  };

  const afterApplicationSave = async () => {
    await load();
    closeForm();
  };

  if (unavailable) return null;

  if (pageOpen) {
    return (
      <PartnerSupplierApplicationForm
        key={formKey}
        initial={formInitial}
        status={profile?.status ?? null}
        profileSeed={profileSeed}
        question={profile?.moderationReason}
        saving={saving}
        error={formError}
        saveSuccess={cardSavedNotice}
        onCancel={closeForm}
        onSaveDraft={async (body) => {
          setSaving(true);
          setFormError(null);
          setCardSavedNotice(false);
          try {
            await submitSupplierApplication(body);
            await afterApplicationSave();
          } catch (e) {
            setFormError(parseSupplierCardApiError(e));
          } finally {
            setSaving(false);
          }
        }}
        onSubmit={async (body) => {
          setSaving(true);
          setFormError(null);
          setCardSavedNotice(false);
          try {
            if (profile?.status === "REVISED") {
              await patchSupplierApplication(body);
            } else {
              await submitSupplierApplication(body);
            }
            await afterApplicationSave();
          } catch (e) {
            setFormError(parseSupplierCardApiError(e));
          } finally {
            setSaving(false);
          }
        }}
        onSaveCard={async (body) => {
          setSaving(true);
          setFormError(null);
          setCardSavedNotice(false);
          try {
            await patchSupplierCard(body);
            // Свежий GET status → initial; форму не закрываем молча.
            await load();
            setFormKey((k) => k + 1);
            setCardSavedNotice(true);
          } catch (e) {
            setFormError(parseSupplierCardApiError(e));
          } finally {
            setSaving(false);
          }
        }}
      />
    );
  }

  return (
    <div className="stack" data-testid="pc-supplier-me">
      {loading ? <p className="muted">Загрузка статуса поставщика…</p> : null}
      {error ? (
        <p className="notice accent" role="alert">
          {error}{" "}
          <button type="button" className="btn pc-btn-sm" onClick={() => void load()}>
            Повторить
          </button>
        </p>
      ) : null}
      {cardSavedNotice ? (
        <p className="notice pc-sup-ok" role="status" data-testid="pc-me-card-saved">
          Карточка сохранена
        </p>
      ) : null}
      {!loading && !error ? (
        <PartnerSupplierStatusBlock
          profile={profile}
          categories={categories}
          onOpenForm={openForm}
        />
      ) : null}
    </div>
  );
}
