"use client";

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useScrollActiveTabIntoView, useScrollMessageIntoView, useScrollToStepTop } from "@/hooks/useScrollToStepTop";
import { RemcardApiError } from "@/lib/api-client";
import { workingProfileSaveErrorMessage } from "@/lib/working-profile-save-error";
import { CATALOG_STATUS_LABELS } from "@/lib/partnership-labels";
import {
  effectiveCatalogStatus,
  catalogPublicationEditable,
  profileBasicsEditable,
  showRevisionBanner,
  catalogLineStatusText,
} from "@/lib/profile-catalog-state";
import { resolveEmployerWorkplaceKind } from "@/lib/cabinet-presentation/workplace-kind";
import { partnerPublicFieldsFromProfile } from "@/lib/partner-public-profile/from-profile";
import { type ProfileDraft } from "@/lib/profile-save";
import {
  effectiveWorkingProductIds,
  effectiveWorkingServiceIds,
  effectiveWorkingStageIds,
  isWorkingProfileDirty,
  partnerSearchCheckboxValue,
  profileDraftFromProfile,
} from "@/lib/profile-draft-sync";
import { formatAreasForTextField, parseAreasFromText } from "@/lib/profile-working-areas";
import {
  catalogDraftFromProfile,
  isCatalogDraftDirty,
} from "@/lib/profile-catalog-draft-sync";
import { catalogNavigatorStageIdsFromUser } from "@/lib/profile-catalog-stages-hydration";
import { orgCatalogNavigatorStageIdsFromProfile } from "@/lib/profile-org-catalog-stages-hydration";
import { catalogTouchedFromProfile } from "@/lib/profile-catalog-touched";
import {
  persistWorkingProfileDraft,
  validateWorkingProfileDraft,
  workingProfileCabinetReady,
  workingProfileMissingFields,
} from "@/lib/profile-working-save";
import type { EmployeesOverviewResponse } from "@/lib/employees-overview-types";
import { DEV_FIXTURE_EMPLOYEES_OVERVIEW } from "@/lib/dev-profile-fixture-overview";
import { devFixtureOrganizationBranches } from "@/lib/dev-profile-fixture-branches";
import { ProfileBranchesSection } from "./ProfileBranchesSection";
import { additionalAddressesSummary } from "@/lib/profile-primary-point";
import { ProfileCatalogSection } from "./ProfileCatalogSection";
import { ProfileTeamSection } from "./ProfileTeamSection";
import type { ProProfileResponse } from "@/lib/types";
import { ProfileSessionActions } from "@/components/account-session/ProfileSessionActions";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { SelectField, TextAreaField, TextField } from "@/components/ui/FormField";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { NotificationSettingsPanel } from "./NotificationSettingsPanel";
import { ProfAnalyticsConsentProfileSetting } from "@/components/consent/ProfAnalyticsConsentUi";
import { ProfileOverviewSection } from "./ProfileOverviewSection";
import { isWorkingProfileFilled } from "@/lib/profile-overview-display";
import { PartnerTypeSettings } from "./PartnerTypeSettings";
import { ProfileCabinetVariantSection } from "./ProfileCabinetVariantSection";
import { resolvePartnerKindUi } from "@/lib/partner-kind-ui";
import { CabinetVariantProvider } from "@/lib/cabinet-variants/useCabinetVariant";
import { ProfileBranchContextSwitcher } from "./ProfileBranchContextSwitcher";
import {
  ProfileCabinetAccessProvider,
  useProfileCabinetAccess,
} from "./ProfileCabinetAccessContext";
import type { ProfileCabinetAccess } from "@/lib/profile-cabinet-access";
import { ProfileDirectionsPicker } from "./ProfileDirectionsPicker";
import {
  repairPathSelectionFromDraft,
  repairPathSelectionTotal,
} from "@/lib/repair-path/selection";
import { fetchPartnerTaxonomy } from "@/lib/partner-taxonomy";
import type { OwnDirection, PartnerTaxonomyResponse } from "@/lib/types";
import { AgentProfileSection } from "./agent/AgentProfileSection";
import { SpecialistProfileSection } from "./specialist/SpecialistProfileSection";
import { BusinessProfileSection } from "./business/BusinessProfileSection";
import { SpecialistOverviewEmptyGate } from "./empty-state/SpecialistOverviewEmptyGate";
import { BusinessCatalogPrerequisite } from "./business/BusinessCatalogPrerequisite";
import { OrganizationCatalogSection } from "./business/OrganizationCatalogSection";
import {
  businessProfilePartnerType,
  businessProfileWizardEligible,
} from "@/lib/business-profile/eligibility";
import { fetchSpecialistR06Status } from "@/lib/specialist-r06/api";
import { SpecialistCatalogSection } from "./specialist/SpecialistCatalogSection";
import {
  catalogPrefillSourceKey,
  markCatalogFieldTouched,
  mergeCatalogPrefill,
  parseCatalogTouched,
  workingProfileCatalogSeed,
  type CatalogPrefillField,
  type CatalogTouchedMap,
} from "@/lib/specialist-r06/catalog-prefill";
import { isPureAgentActivities } from "@/lib/agent-profile/mode";
import { fetchAgentProfileStatus } from "@/lib/agent-profile/api";
import type { WorkingPrimaryDirection } from "@/lib/types";
import {
  buildProfileSectionHref,
  isPureAgentProfileSection,
  PROFILE_FILL_PARAM,
  profileSectionNav,
  resolveProfileSectionFromQuery,
  withPartnerSectionLabels,
  withoutBranchesSection,
  type ProfileSectionId,
} from "@/lib/profile-sections";
import {
  businessOrgProfileSectionNav,
  orgStaffWorkplaceSectionAllowed,
} from "@/lib/profile-section-access";
import type { BusinessProfilePartnerType } from "@/lib/business-profile/eligibility";
import { ProfileSectionAccessGate } from "./ProfileSectionAccessGate";
import styles from "./ProfileEditor.module.css";
import {
  PROFILE_LOGO_WIZARD_STEP,
  profileReturnLabelForPath,
  resolveFocusableElement,
} from "@/lib/recommendation-profile-focus";
import { PROFILE_FOCUS_READY_EVENT } from "@/lib/profile-focus-ready";
import { CertificatePolicyProfileEntry } from "@/components/certificate-policy/CertificatePolicyProfileEntry";
import { resolveCertificateReceivingPolicyUiGate } from "@/lib/certificate-receiving-policy/access";

export type { ProfileSectionId };

const UNSAVED_BASICS_LEAVE_MESSAGE =
  "Есть несохранённые изменения в основных данных. Уйти без сохранения?";
const UNSAVED_CATALOG_LEAVE_MESSAGE =
  "Есть несохранённые изменения в каталоге. Уйти без сохранения?";

const PARTNER_TYPES = [
  { value: "MASTER", label: "Специалист" },
  { value: "COMPANY", label: "Компания" },
  { value: "STORE", label: "Магазин" },
] as const;

const PARTNER_WORK_MODES = [
  { value: "", label: "Не указано" },
  { value: "ON_SITE", label: "По адресу" },
  { value: "MOBILE", label: "На выезде" },
  { value: "BOTH", label: "По адресу и на выезде" },
  { value: "ONLINE", label: "Онлайн" },
] as const;

type ModerationNote = {
  id: string;
  comment: string;
  createdAt: string;
  attachments: string[];
  resolvedAt: string | null;
};

type ProfileEditorProps = {
  initial: ProProfileResponse;
  cabinetAccess: ProfileCabinetAccess;
  moderationSection?: boolean;
  returnTo?: string | null;
  section?: ProfileSectionId;
  focusBranchId?: string;
  focusField?: string;
  initialAgentR02Gate?: {
    featureEnabled: boolean;
    eligible: boolean;
    profileComplete: boolean;
  } | null;
  initialSpecialistR06Gate?: {
    featureEnabled: boolean;
    eligible: boolean;
    profileComplete?: boolean;
    ineligibleReason?: string | null;
  } | null;
  initialPureAgentCompact?: boolean;
  /** Org workplace staff: same tab chrome as STORE/COMPANY owner; section access from context. */
  orgStaffWorkplacePartnerType?: BusinessProfilePartnerType | null;
};

type ExtendedUser = ProProfileResponse["user"] & {
  telegramLinked?: boolean;
  maxLinked?: boolean;
  notificationSettings?: unknown;
};

export function ProfileEditor(props: ProfileEditorProps) {
  const { user } = props.initial;
  return (
    <ProfileCabinetAccessProvider value={props.cabinetAccess}>
      <CabinetVariantProvider
        initialPartnerType={user.partnerType}
        initialSpecializations={user.specializations}
        initialOverride={user.cabinetVariantOverride ?? null}
      >
        <ProfileEditorInner {...props} />
      </CabinetVariantProvider>
    </ProfileCabinetAccessProvider>
  );
}

function ProfileEditorInner({
  initial,
  moderationSection,
  returnTo,
  section: sectionProp = "overview",
  focusBranchId,
  focusField,
  initialAgentR02Gate = null,
  initialSpecialistR06Gate = null,
  initialPureAgentCompact = false,
  orgStaffWorkplacePartnerType = null,
}: ProfileEditorProps) {
  const cabinetAccess = useProfileCabinetAccess();
  const isOrgStaffWorkplaceUi = Boolean(orgStaffWorkplacePartnerType);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const inviteAcceptedContext =
    searchParams.get("inviteAcceptedContext") === "discussion"
      ? "discussion"
      : searchParams.get("inviteAcceptedContext") === "partnership"
        ? "partnership"
        : undefined;
  const isProfileDevFixture = pathname.startsWith("/profile/dev-fixture");
  const profileBasePath = isProfileDevFixture
    ? "/profile/dev-fixture"
    : "/profile";
  const [profile, setProfile] = useState(initial);
  const user = profile.user as ExtendedUser;
  const initialCatalogForm = profileDraftFromProfile(initial);

  const [displayName, setDisplayName] = useState(user.displayName ?? "");
  const [city, setCity] = useState(user.city ?? "");
  const [description, setDescription] = useState(initialCatalogForm.description);
  const [partnerType, setPartnerType] = useState(user.partnerType ?? "MASTER");
  const [specializations, setSpecializations] = useState<string[]>(initialCatalogForm.specializations);
  const [storeCategories, setStoreCategories] = useState<string[]>(initialCatalogForm.storeCategories);
  const [organizationName, setOrganizationName] = useState(initialCatalogForm.organizationName);
  const [branchAddress, setBranchAddress] = useState(initialCatalogForm.branchAddress);
  const [website, setWebsite] = useState(initialCatalogForm.website);
  const [telegram, setTelegram] = useState(initialCatalogForm.telegram);
  const [publicEmail, setPublicEmail] = useState(initialCatalogForm.publicEmail);
  const [publicPhone, setPublicPhone] = useState(initialCatalogForm.publicPhone);
  const [catalogPublicName, setCatalogPublicName] = useState(initialCatalogForm.catalogPublicName);
  const [catalogCity, setCatalogCity] = useState(initialCatalogForm.catalogCity);
  const [showFullName, setShowFullName] = useState(initialCatalogForm.showFullName);
  const catalogOnOrg = profile.catalogPublication?.catalogEntity === "organization";
  const [catalogImageUrl, setCatalogImageUrl] = useState(initialCatalogForm.catalogImageUrl);
  const initialWorking = initial.workingProfile;
  const [productCategoryIds, setProductCategoryIds] = useState<string[]>(
    effectiveWorkingProductIds(initialWorking),
  );
  const [serviceSpecializationIds, setServiceSpecializationIds] = useState<string[]>(
    effectiveWorkingServiceIds(initialWorking),
  );
  const [navigatorStageIds, setNavigatorStageIds] = useState<string[]>(
    effectiveWorkingStageIds(initialWorking),
  );
  const [primaryDirection, setPrimaryDirection] = useState<WorkingPrimaryDirection>(
    initialWorking?.primaryDirection ?? null,
  );
  const [partnerSearchOptIn, setPartnerSearchOptIn] = useState(
    partnerSearchCheckboxValue(initialWorking),
  );
  const partnerSearchTouchedRef = useRef(false);
  const [partnerWorkMode, setPartnerWorkMode] = useState(initialWorking?.partnerWorkMode ?? "");
  const [areasText, setAreasText] = useState(() =>
    formatAreasForTextField(initialWorking?.areas ?? user.areas),
  );
  const [partnershipContactName, setPartnershipContactName] = useState(
    initialWorking?.partnershipContactName ?? "",
  );
  const [partnershipContactPhone, setPartnershipContactPhone] = useState(
    initialWorking?.partnershipContactPhone ?? "",
  );
  const [partnershipContactEmail, setPartnershipContactEmail] = useState(
    initialWorking?.partnershipContactEmail ?? "",
  );
  const [partnerActivities, setPartnerActivities] = useState<string[]>(
    user.partnerActivities ?? [],
  );
  const [masterWorkModeTaxonomy, setMasterWorkModeTaxonomy] =
    useState<PartnerTaxonomyResponse | null>(null);
  const [directionsShowValidation, setDirectionsShowValidation] = useState(false);
  const [ownDirections, setOwnDirections] = useState<OwnDirection[]>(
    () => profileDraftFromProfile(initial).ownDirections ?? [],
  );
  const [specialistR06Gate, setSpecialistR06Gate] = useState<{
    featureEnabled: boolean;
    eligible: boolean;
  } | null>(
    initialSpecialistR06Gate
      ? {
          featureEnabled: initialSpecialistR06Gate.featureEnabled,
          eligible: initialSpecialistR06Gate.eligible,
        }
      : null,
  );
  const specialistR06Ui = Boolean(
    !isOrgStaffWorkplaceUi &&
      specialistR06Gate?.featureEnabled &&
      specialistR06Gate?.eligible &&
      profile.user.partnerType === "MASTER",
  );
  const businessPartnerType = businessProfilePartnerType(profile);
  const effectiveBusinessPartnerType = isOrgStaffWorkplaceUi
    ? orgStaffWorkplacePartnerType
    : businessPartnerType;
  const businessProfileWizardUi = Boolean(
    !isOrgStaffWorkplaceUi &&
      businessPartnerType &&
      businessProfileWizardEligible(profile, cabinetAccess.proContext),
  );
  const orgStaffSectionOpen = useCallback(
    (sectionId: ProfileSectionId) =>
      !isOrgStaffWorkplaceUi ||
      orgStaffWorkplaceSectionAllowed(sectionId, cabinetAccess),
    [cabinetAccess, isOrgStaffWorkplaceUi],
  );
  const [catalogNavigatorStageIds, setCatalogNavigatorStageIds] = useState<string[]>(() =>
    catalogNavigatorStageIdsFromUser(initial.user),
  );
  const [orgCatalogNavigatorStageIds, setOrgCatalogNavigatorStageIds] = useState<string[]>(() =>
    orgCatalogNavigatorStageIdsFromProfile(initial),
  );
  const [catalogTouched, setCatalogTouched] = useState<CatalogTouchedMap>(() =>
    parseCatalogTouched(catalogTouchedFromProfile(initial)),
  );
  const [businessWizardDirty, setBusinessWizardDirty] = useState(false);
  const [specialistWizardDirty, setSpecialistWizardDirty] = useState(false);
  const [specialistBasicsWizardRevealed, setSpecialistBasicsWizardRevealed] = useState(false);
  const catalogPrefillAppliedKeyRef = useRef<string | null>(null);

  const touchCatalogField = useCallback((field: CatalogPrefillField) => {
    setCatalogTouched((t) => markCatalogFieldTouched(t, field));
  }, []);

  const [saving, setSaving] = useState(false);
  const specialistWorkplaceUi =
    profile.user.partnerType === "MASTER" ||
    resolveEmployerWorkplaceKind(cabinetAccess.proContext, true) === "MASTER";
  const [activeSection, setActiveSection] = useState<ProfileSectionId>(() => {
    if (focusBranchId && !specialistWorkplaceUi) return "branches";
    if (moderationSection) return "catalog";
    return specialistWorkplaceUi && sectionProp === "branches" ? "overview" : sectionProp;
  });
  const sectionContentRef = useRef<HTMLDivElement>(null);
  const tabStripRef = useRef<HTMLUListElement>(null);
  useScrollToStepTop(sectionContentRef, activeSection);
  useScrollActiveTabIntoView(tabStripRef, activeSection);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const saveMessageRef = useRef<HTMLParagraphElement>(null);
  useScrollMessageIntoView(saveMessageRef, error || success);
  const [notes, setNotes] = useState<ModerationNote[]>([]);
  const [notesLoading, setNotesLoading] = useState(false);
  const [notesError, setNotesError] = useState("");

  useEffect(() => {
    if (!focusField || activeSection !== "basics") return;

    let pulseTimer: number | undefined;

    const applyProfileFocus = () => {
      const el = document.querySelector(`[data-profile-focus="${focusField}"]`);
      if (!el) return;
      el.classList.add(styles.profileFocusPulse);
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      const focusable = resolveFocusableElement(el);
      focusable?.focus({ preventScroll: true });
      if (pulseTimer) window.clearTimeout(pulseTimer);
      pulseTimer = window.setTimeout(() => {
        el.classList.remove(styles.profileFocusPulse);
      }, 4000);
    };

    applyProfileFocus();

    const onReady = (event: Event) => {
      const detail = (event as CustomEvent<{ target?: string }>).detail;
      if (detail?.target === focusField) applyProfileFocus();
    };
    window.addEventListener(PROFILE_FOCUS_READY_EVENT, onReady);

    return () => {
      window.removeEventListener(PROFILE_FOCUS_READY_EVENT, onReady);
      if (pulseTimer) window.clearTimeout(pulseTimer);
    };
  }, [focusField, activeSection]);

  const catalogStatus = effectiveCatalogStatus(profile);
  const basicsEditable = isOrgStaffWorkplaceUi ? false : profileBasicsEditable(profile);

  const [agentR02Gate, setAgentR02Gate] = useState<{
    featureEnabled: boolean;
    eligible: boolean;
  } | null>(
    initialAgentR02Gate
      ? {
          featureEnabled: initialAgentR02Gate.featureEnabled,
          eligible: initialAgentR02Gate.eligible,
        }
      : null,
  );

  useEffect(() => {
    if (isOrgStaffWorkplaceUi) return;
    let cancelled = false;
    void fetchSpecialistR06Status()
      .then((status) => {
        if (cancelled) return;
        setSpecialistR06Gate({
          featureEnabled: status.featureEnabled,
          eligible: status.eligible,
        });
      })
      .catch(() => {
        if (!cancelled) {
          setSpecialistR06Gate({ featureEnabled: false, eligible: false });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [isOrgStaffWorkplaceUi, profile.user.partnerType]);

  useEffect(() => {
    if (isOrgStaffWorkplaceUi) return;
    let cancelled = false;
    void fetchAgentProfileStatus()
      .then((status) => {
        if (!cancelled) {
          setAgentR02Gate({
            featureEnabled: status.featureEnabled,
            eligible: status.eligible,
          });
        }
      })
      .catch(() => {
        if (!cancelled && !initialAgentR02Gate) {
          setAgentR02Gate({ featureEnabled: false, eligible: false });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [isOrgStaffWorkplaceUi, partnerActivities.join(","), initialAgentR02Gate]);

  useEffect(() => {
    if (partnerType !== "MASTER") {
      setMasterWorkModeTaxonomy(null);
      return;
    }
    let cancelled = false;
    let pending: ReturnType<typeof fetchPartnerTaxonomy>;
    try {
      pending = fetchPartnerTaxonomy();
    } catch {
      return;
    }
    if (!pending || typeof pending.then !== "function") return;
    void pending
      .then((data) => {
        if (!cancelled && data) setMasterWorkModeTaxonomy(data);
      })
      .catch(() => {
        if (!cancelled) setMasterWorkModeTaxonomy(null);
      });
    return () => {
      cancelled = true;
    };
  }, [partnerType]);

  const pureAgentActivities = isPureAgentActivities(partnerActivities);
  const pureAgentCompactUi =
    !isOrgStaffWorkplaceUi &&
    pureAgentActivities &&
    (initialPureAgentCompact ||
      Boolean(agentR02Gate?.featureEnabled && agentR02Gate?.eligible));
  const certificatePolicyGate = resolveCertificateReceivingPolicyUiGate({
    profile,
    proContext: cabinetAccess.proContext,
    isOrgStaffWorkplaceUi,
  });
  const certificatePolicyReceiverUi = certificatePolicyGate.showEntry;
  const certificatePolicyCanEdit = certificatePolicyGate.canEditSettings;
  const agentNavPending =
    !isOrgStaffWorkplaceUi &&
    pureAgentActivities &&
    !initialPureAgentCompact &&
    agentR02Gate === null;
  const showAnalyticsConsentInset =
    !isOrgStaffWorkplaceUi &&
    !agentNavPending &&
    (activeSection === "overview" || activeSection === "basics");
  const collapseSecondarySettings =
    !isOrgStaffWorkplaceUi &&
    (activeSection === "overview" || activeSection === "basics") &&
    !isWorkingProfileFilled(profile, cabinetAccess.proContext);
  const analyticsConsentContent = showAnalyticsConsentInset ? (
    <ProfAnalyticsConsentProfileSetting />
  ) : null;
  const analyticsConsentInset = collapseSecondarySettings ? null : analyticsConsentContent;
  const sectionNavItems = useMemo(() => {
    const base = isOrgStaffWorkplaceUi
      ? businessOrgProfileSectionNav()
      : profileSectionNav({ pureAgentCompact: pureAgentCompactUi });
    const labeled = withPartnerSectionLabels(base, effectiveBusinessPartnerType);
    return specialistWorkplaceUi ? withoutBranchesSection(labeled) : labeled;
  }, [isOrgStaffWorkplaceUi, pureAgentCompactUi, effectiveBusinessPartnerType, specialistWorkplaceUi]);
  const catalogEditable = isOrgStaffWorkplaceUi ? false : catalogPublicationEditable(profile);
  const revisionBanner = isOrgStaffWorkplaceUi ? false : showRevisionBanner(profile);

  const needsBranchFields =
    (partnerType === "STORE" || partnerType === "COMPANY") &&
    (!profile.organization || (profile.organization.branchCount ?? 0) === 0);

  const parseAreas = useCallback((): string[] => parseAreasFromText(areasText), [areasText]);

  const buildDraft = useCallback((): ProfileDraft => {
  const publicFields = partnerPublicFieldsFromProfile(profile);
    return {
      displayName,
      catalogCity,
      city,
      description,
      partnerType,
      specializations,
      storeCategories,
      organizationName,
      branchAddress,
      website,
      telegram,
      publicEmail,
      publicPhone,
      catalogPublicName: catalogOnOrg ? organizationName : catalogPublicName,
      showFullName,
      catalogImageUrl,
      productCategoryIds,
      serviceSpecializationIds,
      navigatorStageIds,
      ownDirections,
      primaryDirection,
      partnerSearchOptIn,
      partnerWorkMode,
      areas: parseAreas(),
      partnershipContactName,
      partnershipContactPhone,
      partnershipContactEmail,
      partnerActivities,
      tagline: publicFields.tagline,
      experience: publicFields.experience,
      team: publicFields.team,
      segment: publicFields.segment,
      brands: publicFields.brands,
      partnerWorkingHours: publicFields.partnerWorkingHours,
      partnerPublicTerms: publicFields.partnerPublicTerms,
    };
  }, [
    branchAddress,
    catalogCity,
    city,
    description,
    displayName,
    navigatorStageIds,
    ownDirections,
    organizationName,
    parseAreas,
    partnerSearchOptIn,
    partnerWorkMode,
    partnerType,
    partnershipContactEmail,
    partnershipContactName,
    partnershipContactPhone,
    partnerActivities,
    profile,
    primaryDirection,
    productCategoryIds,
    publicEmail,
    publicPhone,
    catalogPublicName,
    catalogOnOrg,
    showFullName,
    catalogImageUrl,
    serviceSpecializationIds,
    specializations,
    storeCategories,
    telegram,
    website,
  ]);

  const buildCatalogDraft = useCallback((): ProfileDraft => {
    const stages = catalogOnOrg ? orgCatalogNavigatorStageIds : catalogNavigatorStageIds;
    return {
      ...buildDraft(),
      catalogNavigatorStageIds: stages,
      navigatorStageIds: stages,
      catalogTouched,
    };
  }, [buildDraft, catalogNavigatorStageIds, catalogOnOrg, catalogTouched, orgCatalogNavigatorStageIds]);

  const savedSnapshotRef = useRef(profileDraftFromProfile(initial));
  const savedCatalogSnapshotRef = useRef(catalogDraftFromProfile(initial));
  const syncedUserIdRef = useRef(initial.user.id);
  const draftRef = useRef<ProfileDraft | null>(null);
  const profileRef = useRef(profile);
  profileRef.current = profile;
  const catalogTouchedRef = useRef(catalogTouched);
  catalogTouchedRef.current = catalogTouched;

  const revertCatalogLocalEdits = useCallback(() => {
    const snap = savedCatalogSnapshotRef.current;
    setDescription(snap.description);
    setSpecializations(snap.specializations);
    setWebsite(snap.website);
    setTelegram(snap.telegram);
    setPublicEmail(snap.publicEmail);
    setPublicPhone(snap.publicPhone);
    setCatalogPublicName(snap.catalogPublicName);
    setCatalogCity(snap.catalogCity);
    setShowFullName(snap.showFullName);
    setCatalogImageUrl(snap.catalogImageUrl);
    setCatalogNavigatorStageIds(snap.navigatorStageIds ?? []);
    setOrgCatalogNavigatorStageIds(
      snap.catalogNavigatorStageIds ?? snap.navigatorStageIds ?? [],
    );
    setCatalogTouched({});
  }, []);

  const applyProfile = useCallback((next: ProProfileResponse) => {
    setProfile(next);
    savedSnapshotRef.current = profileDraftFromProfile(next);
    savedCatalogSnapshotRef.current = catalogDraftFromProfile(next);
    const u = next.user as ExtendedUser;
    const catalogForm = profileDraftFromProfile(next);
    setDisplayName(u.displayName ?? "");
    setCity(u.city ?? "");
    setPartnerType(u.partnerType ?? "MASTER");
    setDescription(catalogForm.description);
    setSpecializations(catalogForm.specializations);
    setStoreCategories(catalogForm.storeCategories);
    setOrganizationName(catalogForm.organizationName);
    setBranchAddress(catalogForm.branchAddress);
    setWebsite(catalogForm.website);
    setTelegram(catalogForm.telegram);
    setPublicEmail(catalogForm.publicEmail);
    setPublicPhone(catalogForm.publicPhone);
    setCatalogPublicName(catalogForm.catalogPublicName);
    setCatalogCity(catalogForm.catalogCity);
    setShowFullName(catalogForm.showFullName);
    setCatalogImageUrl(catalogForm.catalogImageUrl);
    const w = next.workingProfile;
    setProductCategoryIds(effectiveWorkingProductIds(w));
    setServiceSpecializationIds(effectiveWorkingServiceIds(w));
    setNavigatorStageIds(effectiveWorkingStageIds(w));
    setOwnDirections(catalogForm.ownDirections ?? []);
    setPrimaryDirection(w?.primaryDirection ?? null);
    setPartnerSearchOptIn(partnerSearchCheckboxValue(w));
    partnerSearchTouchedRef.current = false;
    setPartnerWorkMode(w?.partnerWorkMode ?? "");
    setAreasText(formatAreasForTextField(w?.areas ?? u.areas));
    setPartnershipContactName(w?.partnershipContactName ?? "");
    setPartnershipContactPhone(w?.partnershipContactPhone ?? "");
    setPartnershipContactEmail(w?.partnershipContactEmail ?? "");
    setPartnerActivities(u.partnerActivities ?? catalogForm.partnerActivities ?? []);
    setCatalogNavigatorStageIds(catalogNavigatorStageIdsFromUser(u));
    setOrgCatalogNavigatorStageIds(orgCatalogNavigatorStageIdsFromProfile(next));
    setCatalogTouched(parseCatalogTouched(catalogTouchedFromProfile(next)));
    catalogPrefillAppliedKeyRef.current = null;
  }, []);

  const applyOrganizationCatalogBranchPin = useCallback(
    (next: ProProfileResponse) => {
      const prev = profileRef.current;
      const sameOwner = prev.user.id === next.user.id;
      const sameOrg =
        Boolean(prev.organization?.id) &&
        prev.organization?.id === next.organization?.id &&
        Boolean(next.organization);
      if (!sameOwner || !sameOrg || !next.organization) {
        applyProfile(next);
        return;
      }
      setProfile({
        ...prev,
        organization: {
          ...prev.organization!,
          publicCatalogBranchId: next.organization.publicCatalogBranchId,
          publicCatalogCity: next.organization.publicCatalogCity,
          branchCount: next.organization.branchCount ?? prev.organization!.branchCount,
        },
      });
      if (!catalogTouchedRef.current.catalogCity) {
        setCatalogCity(next.organization.publicCatalogCity ?? "");
      }
    },
    [applyProfile],
  );

  const loadNotes = useCallback(async () => {
    if (!cabinetAccess.canFetchModerationNotes) return;
    if (catalogStatus === "APPROVED" && !moderationSection) return;
    setNotesLoading(true);
    setNotesError("");
    try {
      const data = await remcardFetchNotes();
      setNotes(Array.isArray(data.notes) ? data.notes : []);
    } catch {
      setNotesError("Не удалось загрузить замечания модератора.");
    } finally {
      setNotesLoading(false);
    }
  }, [cabinetAccess.canFetchModerationNotes, catalogStatus, moderationSection]);

  useEffect(() => {
    if (!cabinetAccess.canFetchModerationNotes) {
      setNotes([]);
      setNotesError("");
      setNotesLoading(false);
      return;
    }
    void loadNotes();
  }, [cabinetAccess.canFetchModerationNotes, loadNotes]);

  useEffect(() => {
    if (!specialistR06Ui && !businessProfileWizardUi) return;
    const sourceKey = catalogPrefillSourceKey(profile);
    if (catalogPrefillAppliedKeyRef.current === sourceKey) return;
    catalogPrefillAppliedKeyRef.current = sourceKey;
    const seed = workingProfileCatalogSeed(profile);
    const merged = mergeCatalogPrefill(buildCatalogDraft(), seed, catalogTouched);
    if (merged.catalogPublicName !== catalogPublicName) setCatalogPublicName(merged.catalogPublicName);
    if (merged.catalogCity !== catalogCity) setCatalogCity(merged.catalogCity);
    if (merged.description !== description) setDescription(merged.description);
    if (merged.website !== website) setWebsite(merged.website);
    if (merged.telegram !== telegram) setTelegram(merged.telegram);
    if (merged.publicEmail !== publicEmail) setPublicEmail(merged.publicEmail);
    if (merged.publicPhone !== publicPhone) setPublicPhone(merged.publicPhone);
    if (merged.catalogImageUrl !== catalogImageUrl) setCatalogImageUrl(merged.catalogImageUrl);
    const mergedSpecs = merged.specializations ?? [];
    const mergedStages = merged.navigatorStageIds ?? [];
    if (
      mergedSpecs.length !== specializations.length ||
      mergedSpecs.some((id, i) => id !== specializations[i])
    ) {
      setSpecializations(mergedSpecs);
    }
    if (catalogOnOrg) {
      if (
        mergedStages.length !== orgCatalogNavigatorStageIds.length ||
        mergedStages.some((id, i) => id !== orgCatalogNavigatorStageIds[i])
      ) {
        setOrgCatalogNavigatorStageIds(mergedStages);
      }
    } else if (
      mergedStages.length !== catalogNavigatorStageIds.length ||
      mergedStages.some((id, i) => id !== catalogNavigatorStageIds[i])
    ) {
      setCatalogNavigatorStageIds(mergedStages);
    }
    const mergedStore = merged.storeCategories ?? [];
    if (
      mergedStore.length !== storeCategories.length ||
      mergedStore.some((id, i) => id !== storeCategories[i])
    ) {
      setStoreCategories(mergedStore);
    }
  }, [
    specialistR06Ui,
    businessProfileWizardUi,
    profile,
    buildCatalogDraft,
    catalogTouched,
    catalogPublicName,
    catalogCity,
    description,
    website,
    telegram,
    publicEmail,
    publicPhone,
    catalogImageUrl,
    specializations,
    catalogNavigatorStageIds,
    orgCatalogNavigatorStageIds,
    storeCategories,
    catalogOnOrg,
  ]);

  useEffect(() => {
    if (initial.user.id !== syncedUserIdRef.current) {
      syncedUserIdRef.current = initial.user.id;
      applyProfile(initial);
      setSpecialistBasicsWizardRevealed(false);
      return;
    }
    setProfile(initial);
    const currentDraft = draftRef.current ?? savedSnapshotRef.current;
    if (isWorkingProfileDirty(savedSnapshotRef.current, currentDraft)) {
      return;
    }
    applyProfile(initial);
  }, [initial, applyProfile]);

  useEffect(() => {
    const fromUrl = resolveProfileSectionFromQuery(
      {
        section: searchParams.get("section"),
        moderation: searchParams.get("moderation"),
        branchId: searchParams.get("branchId"),
      },
      { pureAgentCompact: pureAgentCompactUi, hideBranches: specialistWorkplaceUi },
    );
    setActiveSection(fromUrl);
    if (!pureAgentCompactUi) return;
    const rawSection = searchParams.get("section")?.trim();
    const forbiddenDeepLink =
      Boolean(searchParams.get("branchId")?.trim()) ||
      searchParams.get("moderation") === "1" ||
      rawSection === "moderation" ||
      (rawSection && !isPureAgentProfileSection(rawSection as ProfileSectionId));
    if (forbiddenDeepLink) {
      const href = buildProfileSectionHref(fromUrl, new URLSearchParams(searchParams.toString()));
      router.replace(href, { scroll: false });
    }
  }, [searchParams, pureAgentCompactUi, specialistWorkplaceUi, router]);

  const currentDraft = buildDraft();
  draftRef.current = currentDraft;
  const hasUnsavedBasicsChanges = businessProfileWizardUi
    ? businessWizardDirty
    : specialistR06Ui
      ? specialistWizardDirty
      : isWorkingProfileDirty(savedSnapshotRef.current, currentDraft);

  useEffect(() => {
    if (!businessProfileWizardUi) return;
    if (activeSection !== "overview" && activeSection !== "basics") {
      setBusinessWizardDirty(false);
    }
  }, [activeSection, businessProfileWizardUi]);
  const hasUnsavedCatalogChanges = isCatalogDraftDirty(
    savedCatalogSnapshotRef.current,
    currentDraft,
  );

  const confirmLeaveBasicsUnsaved = useCallback(() => {
    if (activeSection !== "basics" || !hasUnsavedBasicsChanges) return true;
    return window.confirm(UNSAVED_BASICS_LEAVE_MESSAGE);
  }, [activeSection, hasUnsavedBasicsChanges]);

  const confirmLeaveCatalogUnsaved = useCallback(() => {
    if (activeSection !== "catalog" || !hasUnsavedCatalogChanges) return true;
    return window.confirm(UNSAVED_CATALOG_LEAVE_MESSAGE);
  }, [activeSection, hasUnsavedCatalogChanges]);

  const confirmLeaveUnsaved = useCallback(() => {
    if (!confirmLeaveBasicsUnsaved()) return false;
    if (!confirmLeaveCatalogUnsaved()) return false;
    return true;
  }, [confirmLeaveBasicsUnsaved, confirmLeaveCatalogUnsaved]);

  const navigateSection = useCallback(
    (next: ProfileSectionId) => {
      if (next === activeSection) return;
      if (!confirmLeaveUnsaved()) return;
      setActiveSection(next);
      const qs = buildProfileSectionHref(next, new URLSearchParams(searchParams.toString())).split(
        "?",
      )[1];
      const href = qs ? `${profileBasePath}?${qs}` : profileBasePath;
      router.push(href, { scroll: false });
    },
    [activeSection, confirmLeaveUnsaved, profileBasePath, router, searchParams],
  );

  const fillProfileFromOverview = useCallback(() => {
    if (!confirmLeaveUnsaved()) return;
    setSpecialistBasicsWizardRevealed(true);
    setActiveSection("basics");
    const qs =
      buildProfileSectionHref("basics", new URLSearchParams(searchParams.toString())).split(
        "?",
      )[1] ?? "section=basics";
    router.push(`${profileBasePath}?${qs}&${PROFILE_FILL_PARAM}=1`, { scroll: false });
  }, [confirmLeaveUnsaved, profileBasePath, router, searchParams]);

  const startSpecialistProfileFromOverview = useCallback(() => {
    setSpecialistBasicsWizardRevealed(true);
    if (activeSection === "basics") return;
    setActiveSection("basics");
    const qs = buildProfileSectionHref(
      "basics",
      new URLSearchParams(searchParams.toString()),
    ).split("?")[1];
    const href = qs ? `${profileBasePath}?${qs}` : `${profileBasePath}?section=basics`;
    router.push(href, { scroll: false });
  }, [activeSection, profileBasePath, router, searchParams]);

  useEffect(() => {
    if (
      (activeSection !== "basics" || !hasUnsavedBasicsChanges) &&
      (activeSection !== "catalog" || !hasUnsavedCatalogChanges)
    ) {
      return;
    }
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [activeSection, hasUnsavedBasicsChanges, hasUnsavedCatalogChanges]);
  const fixtureOverview: EmployeesOverviewResponse | undefined = profileBasePath.includes(
    "dev-fixture",
  )
    ? DEV_FIXTURE_EMPLOYEES_OVERVIEW
    : undefined;
  const fixtureOrganizationBranches =
    isProfileDevFixture && businessPartnerType
      ? devFixtureOrganizationBranches(businessPartnerType)
      : undefined;

  const openNotes = useMemo(() => notes.filter((n) => !n.resolvedAt), [notes]);

  async function saveProfile(event: FormEvent) {
    event.preventDefault();
    if (!basicsEditable) return;
    if (partnerType === "MASTER") {
      const selection = repairPathSelectionFromDraft({
        productCategoryIds: [],
        serviceSpecializationIds,
        ownDirections,
      });
      if (repairPathSelectionTotal(selection) === 0) {
        setDirectionsShowValidation(true);
        setError("");
        return;
      }
      setDirectionsShowValidation(false);
    }
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const { profile: next, notice } = await persistWorkingProfileDraft(profile, buildDraft(), {
        partnerSearchTouched: partnerSearchTouchedRef.current,
        validationIntent: "activation",
        validationScope: "full",
      });
      partnerSearchTouchedRef.current = false;
      applyProfile(next);
      setSuccess(notice ?? "Данные сохранены");
      router.refresh();
    } catch (caught) {
      setError(workingProfileSaveErrorMessage(caught));
    } finally {
      setSaving(false);
    }
  }

  const statusLabel = CATALOG_STATUS_LABELS[catalogStatus] ?? catalogStatus;
  const showBack =
    returnTo && returnTo !== "/profile" && returnTo.startsWith("/") && !returnTo.startsWith("//");

  const workingMissing = workingProfileMissingFields(buildDraft());
  const workingComplete = workingProfileCabinetReady(buildDraft());
  const businessOrgCatalogUi = Boolean(businessProfileWizardUi && businessPartnerType);

  const showAside =
    activeSection !== "overview" &&
    activeSection !== "team" &&
    !(pureAgentCompactUi && activeSection === "basics") &&
    !(specialistR06Ui && (activeSection === "basics" || activeSection === "catalog")) &&
    !(businessProfileWizardUi && activeSection === "basics") &&
    !(businessOrgCatalogUi && activeSection === "catalog");

  const showBusinessProfileSurface = Boolean(
    businessProfileWizardUi &&
      businessPartnerType &&
      (activeSection === "overview" || activeSection === "basics"),
  );

  const cabinetVariantPartnerKind = resolvePartnerKindUi({
    partnerType: profile.user.partnerType,
    partnerActivities,
  });
  const showCabinetVariantSection =
    !isOrgStaffWorkplaceUi &&
    !pureAgentCompactUi &&
    (activeSection === "overview" || activeSection === "basics") &&
    (cabinetVariantPartnerKind === "specialist" ||
      cabinetVariantPartnerKind === "store" ||
      cabinetVariantPartnerKind === "company");

  const secondaryBlocks = (
    <>
      {(activeSection === "overview" || activeSection === "basics") &&
        basicsEditable &&
        !isOrgStaffWorkplaceUi ? (
          <PartnerTypeSettings
            profile={profile}
            hasUnsavedBasicsChanges={hasUnsavedBasicsChanges}
            onProfileUpdated={applyProfile}
            onRequestRefresh={() => router.refresh()}
            autoOpenSetupRecovery={focusField === "partnerType"}
            inviteAcceptedContext={inviteAcceptedContext}
          />
        ) : null}

        {certificatePolicyReceiverUi &&
        (activeSection === "overview" || activeSection === "basics") ? (
          <CertificatePolicyProfileEntry
            viewerUserId={profile.user.id}
            workingProfile={profile.workingProfile}
            ownDirections={profile.ownDirections ?? ownDirections}
            canEditSettings={certificatePolicyCanEdit}
          />
        ) : null}

        {showCabinetVariantSection ? (
          <ProfileCabinetVariantSection profile={profile} onProfileUpdated={applyProfile} />
        ) : null}

    </>
  );

  return (
    <div
      className={`${styles.shell} ${pureAgentCompactUi ? styles.pureAgentProduction : ""}`}
      id={moderationSection ? "moderation-remarks" : undefined}
      data-testid={isOrgStaffWorkplaceUi ? "profile-org-staff-editor" : undefined}
    >
      {showBack ? (
        <p className={styles.hint}>
          <Link
            href={returnTo}
            onClick={(event) => {
              if (!confirmLeaveUnsaved()) event.preventDefault();
            }}
          >
            {profileReturnLabelForPath(returnTo)}
          </Link>
        </p>
      ) : null}

      <nav
        className={styles.sectionNav}
        aria-label="Разделы профиля"
        aria-busy={agentNavPending || undefined}
      >
        {agentNavPending ? (
          <p className={styles.hint} role="status" data-testid="profile-nav-pending">
            Загрузка разделов профиля…
          </p>
        ) : null}
        <ul
          ref={tabStripRef}
          className={styles.tabStrip}
          role="tablist"
          hidden={agentNavPending}
          aria-hidden={agentNavPending}
        >
          {sectionNavItems.map((item) => {
            const tabLocked =
              isOrgStaffWorkplaceUi && !orgStaffWorkplaceSectionAllowed(item.id, cabinetAccess);
            return (
            <li key={item.id} role="presentation">
              <button
                type="button"
                role="tab"
                aria-selected={activeSection === item.id}
                aria-disabled={tabLocked || undefined}
                className={`${styles.tabButton} ${activeSection === item.id ? styles.tabButtonActive : ""} ${tabLocked ? styles.tabButtonLocked : ""}`}
                onClick={() => navigateSection(item.id)}
              >
                {item.label}
              </button>
            </li>
            );
          })}
        </ul>
      </nav>

      <div
        className={`${styles.grid} ${showAside ? "" : styles.gridSingle}`}
      >
      <div className={styles.main} ref={sectionContentRef} data-step-scroll-root>
        {!pureAgentCompactUi &&
        !(businessOrgCatalogUi && activeSection === "catalog") ? (
          <ProfileBranchContextSwitcher />
        ) : null}
        {showBusinessProfileSurface ? (
          <>
            <BusinessProfileSection
              profile={profile}
              partnerType={businessPartnerType!}
              basicsEditable={basicsEditable}
              onWorkingProfileSaved={applyProfile}
              onBasicsDirtyChange={setBusinessWizardDirty}
              forceEditing={
                focusField === "logo" ||
                (isProfileDevFixture && searchParams.get("wizard") === "1")
              }
              forceStep={
                focusField === "logo"
                  ? PROFILE_LOGO_WIZARD_STEP
                  : isProfileDevFixture && searchParams.get("wizard") === "1"
                    ? Number.parseInt(searchParams.get("wizardStep") ?? "0", 10)
                    : undefined
              }
            />
            {analyticsConsentInset}
          </>
        ) : null}
        {activeSection === "overview" && !agentNavPending && !showBusinessProfileSurface ? (
          <>
            {!isOrgStaffWorkplaceUi ? (
            <AgentProfileSection
              userId={profile.user.id}
              partnerActivities={partnerActivities}
              basicsEditable={basicsEditable}
              layout={pureAgentCompactUi ? "parity-overview" : "default"}
            />
            ) : null}
            {!pureAgentCompactUi ? (
              specialistR06Ui ? (
                <SpecialistOverviewEmptyGate onStartFill={startSpecialistProfileFromOverview}>
                  {revisionBanner ? (
                    <div className={styles.bannerWarn} role="status" data-testid="specialist-overview-revision-banner">
                      <strong>Нужно исправить публикацию в каталоге</strong>
                      <p>Откройте раздел «Каталог RemCard», внесите правки и отправьте повторно.</p>
                      <button type="button" className={styles.tabButton} onClick={() => navigateSection("catalog")}>
                        Перейти к замечанию
                      </button>
                    </div>
                  ) : null}
                  <SpecialistProfileSection
                    onWorkingProfileSaved={applyProfile}
                    onDirtyChange={setSpecialistWizardDirty}
                    initialWizardRevealed={specialistBasicsWizardRevealed}
                    forceEditing={focusField === "logo"}
                    forceStep={focusField === "logo" ? PROFILE_LOGO_WIZARD_STEP : undefined}
                    overviewCard={{
                      catalogStatusText: catalogLineStatusText(profile),
                      onOpenCatalog: () => navigateSection("catalog"),
                      publicId: profile.user.publicId?.trim() || undefined,
                    }}
                  />
                </SpecialistOverviewEmptyGate>
              ) : (
                <ProfileOverviewSection
                  profile={profile}
                  onNavigateSection={navigateSection}
                  onFillProfile={fillProfileFromOverview}
                  hasUnsavedBasicsChanges={hasUnsavedBasicsChanges}
                  fixtureOverview={fixtureOverview}
                  orgStaffWorkplacePartnerType={orgStaffWorkplacePartnerType}
                />
              )
            ) : null}
            {!showBusinessProfileSurface ? analyticsConsentInset : null}
          </>
        ) : null}
        {revisionBanner && activeSection === "catalog" && !isOrgStaffWorkplaceUi ? (
          <div className={styles.bannerWarn} role="status">
            <strong>Нужно исправить публикацию в каталоге</strong>
            <p>Внесите правки в разделе «Каталог RemCard», сохраните черновик и отправьте повторно.</p>
            {profile.user.rejectionReason ? <p>{profile.user.rejectionReason}</p> : null}
          </div>
        ) : null}

        {activeSection === "basics" && !agentNavPending ? (
        <>
        {isOrgStaffWorkplaceUi && !orgStaffSectionOpen("basics") ? (
          <ProfileSectionAccessGate sectionId="basics" />
        ) : specialistR06Ui ? (
          <>
            <SpecialistProfileSection
              onWorkingProfileSaved={applyProfile}
              onDirtyChange={setSpecialistWizardDirty}
              initialWizardRevealed={specialistBasicsWizardRevealed}
              forceEditing={focusField === "logo"}
              forceStep={focusField === "logo" ? PROFILE_LOGO_WIZARD_STEP : undefined}
            />
            {partnerActivities.includes("AGENT") ? (
              <AgentProfileSection
                userId={profile.user.id}
                partnerActivities={partnerActivities}
                basicsEditable={basicsEditable}
                layout="default"
              />
            ) : null}
            {!showBusinessProfileSurface ? analyticsConsentInset : null}
          </>
        ) : showBusinessProfileSurface ? null : (
          <>
        <AgentProfileSection
          userId={profile.user.id}
          partnerActivities={partnerActivities}
          basicsEditable={basicsEditable}
          layout={pureAgentCompactUi ? "parity-basics" : "default"}
          onExitEditMode={
            pureAgentCompactUi ? () => navigateSection("overview") : undefined
          }
        />
        {pureAgentCompactUi && !showBusinessProfileSurface ? analyticsConsentInset : null}
        {!pureAgentCompactUi ? (
        <form onSubmit={saveProfile}>
        <Panel title="Основные данные" hint="Эти данные нужны для работы с партнёрами. Их сохранение не публикует вас в каталоге RemCard и не требует модерации.">
          <div className={styles.statusRow}>
            <StatusBadge
              label={workingComplete ? "Заполнено" : "Нужно дозаполнить"}
              tone={workingComplete ? "active" : "pending"}
            />
            {!workingComplete ? (
              <ul className={styles.notesList}>
                {workingMissing.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            ) : null}
          </div>

          <fieldset className={styles.fieldset} disabled={!basicsEditable}>
            <div className={styles.fields}>
              <div data-profile-focus="displayName">
                <TextField
                  label="Имя представителя"
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  required
                  hint="Отображается в кабинете; не подменяет название организации."
                />
              </div>
              <div data-profile-focus="city">
                <TextField
                  label="Город"
                  value={city}
                  onChange={(event) => setCity(event.target.value)}
                  required
                />
              </div>
              <p className={styles.notesList}>
                Тип партнёрства меняется в блоке «Тип партнёрства» на вкладке «Обзор» (с подтверждением).
              </p>

              {partnerType === "STORE" || partnerType === "COMPANY" ? (
                <TextField
                  label="Название организации"
                  value={organizationName}
                  onChange={(event) => setOrganizationName(event.target.value)}
                  hint="Коммерческое название — отдельно от имени представителя."
                  required
                />
              ) : null}

            </div>
          </fieldset>
        </Panel>

        {!showBusinessProfileSurface ? analyticsConsentInset : null}

        <Panel title={partnerType === "MASTER" ? "Как вы работаете" : "Чем вы занимаетесь"}>
          <div data-profile-focus="directions">
            {partnerType === "MASTER" ? (
              masterWorkModeTaxonomy ? (
                <>
                  <ProfileDirectionsPicker
                    disabled={!basicsEditable}
                    specialistMode
                    tileLayout
                    omitLead
                    omitNavigatorStagesAndPrimary
                    partnerType="MASTER"
                    testIdPrefix="profile-wm"
                    loadTaxonomy={async () => masterWorkModeTaxonomy}
                    productCategoryIds={[]}
                    serviceSpecializationIds={serviceSpecializationIds}
                    navigatorStageIds={navigatorStageIds}
                    ownDirections={ownDirections}
                    primaryDirection={null}
                    onChangeProducts={() => {}}
                    onChangeServices={setServiceSpecializationIds}
                    onChangeStages={setNavigatorStageIds}
                    onChangePrimary={() => {}}
                    onChangeOwnDirections={setOwnDirections}
                  />
                  {directionsShowValidation ? (
                    <p className={styles.hint} role="alert">
                      Выберите хотя бы одну специальность.
                    </p>
                  ) : null}
                </>
              ) : (
                <p className={styles.hint}>Загружаем справочник работ…</p>
              )
            ) : (
              <ProfileDirectionsPicker
                disabled={!basicsEditable}
                partnerType={partnerType}
                productCategoryIds={productCategoryIds}
                serviceSpecializationIds={serviceSpecializationIds}
                navigatorStageIds={navigatorStageIds}
                ownDirections={ownDirections}
                primaryDirection={primaryDirection}
                onChangeProducts={setProductCategoryIds}
                onChangeServices={setServiceSpecializationIds}
                onChangeStages={setNavigatorStageIds}
                onChangePrimary={setPrimaryDirection}
                onChangeOwnDirections={setOwnDirections}
              />
            )}
          </div>
        </Panel>

        <Panel title="Где вы работаете">
          <fieldset className={styles.fieldset} disabled={!basicsEditable}>
            <div className={styles.fields}>
              <SelectField
                label="Формат работы"
                value={partnerWorkMode}
                onChange={(event) => setPartnerWorkMode(event.target.value)}
              >
                {PARTNER_WORK_MODES.map((item) => (
                  <option key={item.value || "none"} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </SelectField>
              <TextAreaField
                label="Территории обслуживания"
                value={areasText}
                onChange={(event) => setAreasText(event.target.value)}
                hint="По одной зоне в строке или через запятую. Не заменяет точный адрес филиала."
              />
            </div>
          </fieldset>
        </Panel>

        <Panel title="Контакт для сотрудничества">
          <p className={styles.hint}>
            Эти контакты предназначены для сотрудничества с партнёрами RemCard. Они не публикуются
            автоматически в открытом каталоге.
          </p>
          <fieldset className={styles.fieldset} disabled={!basicsEditable}>
            <div className={styles.fields}>
              <TextField
                label="Контактное лицо"
                value={partnershipContactName}
                onChange={(event) => setPartnershipContactName(event.target.value)}
              />
              <TextField
                label="Телефон"
                value={partnershipContactPhone}
                onChange={(event) => setPartnershipContactPhone(event.target.value)}
              />
              <TextField
                label="Email"
                value={partnershipContactEmail}
                onChange={(event) => setPartnershipContactEmail(event.target.value)}
              />
            </div>
          </fieldset>
        </Panel>

        <Panel title="Видимость">
          <label className={styles.checkRow}>
            <input
              type="checkbox"
              checked={partnerSearchOptIn}
              disabled={!basicsEditable}
              onChange={(event) => {
                partnerSearchTouchedRef.current = true;
                setPartnerSearchOptIn(event.target.checked);
              }}
            />
            <span>Показывать партнёрам в RemCard</span>
          </label>
          <p className={styles.hint}>
            Другие партнёры смогут найти вас по товарам, услугам и городу и предложить сотрудничество.
            Публикация на remcard.ru настраивается отдельно.
          </p>
          {profile.workingProfile?.partnerSearchVisible != null ? (
            <p className={styles.hint}>
              Сейчас на сервере:{" "}
              {profile.workingProfile.partnerSearchVisible
                ? "виден партнёрам"
                : "скрыт из поиска партнёров"}
              .
            </p>
          ) : null}
        </Panel>
          {error ? (
            <p ref={saveMessageRef} className={styles.error} role="alert">
              {error}
            </p>
          ) : null}
          {success ? (
            <p ref={saveMessageRef} className={styles.success} role="status">
              {success}
            </p>
          ) : null}
          <div className={styles.actions}>
            <Button type="submit" disabled={saving || !basicsEditable}>
              {saving ? "Сохранение…" : "Сохранить основные данные"}
            </Button>
          </div>
        </form>
        ) : null}
        </>
        )}
        </>
        ) : null}

        {activeSection === "catalog" && isOrgStaffWorkplaceUi && !orgStaffSectionOpen("catalog") ? (
          <ProfileSectionAccessGate sectionId="catalog" />
        ) : null}

        {activeSection === "catalog" && !isOrgStaffWorkplaceUi && !pureAgentCompactUi && specialistR06Ui && partnerType === "MASTER" && !catalogOnOrg ? (
          <SpecialistCatalogSection
            profile={profile}
            draft={buildCatalogDraft()}
            catalogEditable={catalogEditable}
            catalogTouched={catalogTouched}
            onCatalogTouchedChange={setCatalogTouched}
            onProfileUpdated={applyProfile}
            catalogPublicName={catalogPublicName}
            onCatalogPublicNameChange={setCatalogPublicName}
            catalogCity={catalogCity}
            onCatalogCityChange={setCatalogCity}
            showFullName={showFullName}
            onShowFullNameChange={setShowFullName}
            catalogImageUrl={catalogImageUrl}
            onCatalogImageUrlChange={setCatalogImageUrl}
            description={description}
            onDescriptionChange={setDescription}
            specializations={specializations}
            onSpecializationsChange={setSpecializations}
            catalogStageIds={catalogNavigatorStageIds}
            onCatalogStageIdsChange={setCatalogNavigatorStageIds}
            website={website}
            onWebsiteChange={setWebsite}
            telegram={telegram}
            onTelegramChange={setTelegram}
            publicEmail={publicEmail}
            onPublicEmailChange={setPublicEmail}
            publicPhone={publicPhone}
            onPublicPhoneChange={setPublicPhone}
            workingServiceIds={serviceSpecializationIds}
            workingStageIds={navigatorStageIds}
            onRevertLocalEdits={revertCatalogLocalEdits}
            onPullWorkingDirections={() => {
              setSpecializations([...serviceSpecializationIds]);
              setCatalogNavigatorStageIds([...navigatorStageIds]);
              setCatalogTouched((t) => ({
                ...t,
                specializations: true,
                navigatorStageIds: true,
              }));
            }}
          />
        ) : null}

        {activeSection === "catalog" &&
        !isOrgStaffWorkplaceUi &&
        !pureAgentCompactUi &&
        businessOrgCatalogUi &&
        !profile.organization ? (
          <BusinessCatalogPrerequisite
            partnerType={businessPartnerType!}
            onGoToBasics={() => navigateSection("basics")}
          />
        ) : null}

        {activeSection === "catalog" &&
        !isOrgStaffWorkplaceUi &&
        !pureAgentCompactUi &&
        businessOrgCatalogUi &&
        profile.organization ? (
          <OrganizationCatalogSection
            profile={profile}
            draft={buildCatalogDraft()}
            partnerType={businessPartnerType!}
            needsBranchFields={needsBranchFields}
            catalogEditable={catalogEditable}
            catalogTouched={catalogTouched}
            onCatalogTouchedChange={setCatalogTouched}
            onProfileUpdated={applyProfile}
            onOrganizationBranchPinUpdated={applyOrganizationCatalogBranchPin}
            fixtureOrganizationBranches={fixtureOrganizationBranches}
            organizationName={organizationName}
            onOrganizationNameChange={(value) => {
              setOrganizationName(value);
              touchCatalogField("catalogPublicName");
            }}
            catalogCity={catalogCity}
            onCatalogCityChange={(value) => {
              setCatalogCity(value);
              touchCatalogField("catalogCity");
            }}
            branchAddress={branchAddress}
            onBranchAddressChange={setBranchAddress}
            catalogImageUrl={catalogImageUrl}
            onCatalogImageUrlChange={(value) => {
              setCatalogImageUrl(value);
              touchCatalogField("catalogImageUrl");
            }}
            description={description}
            onDescriptionChange={(value) => {
              setDescription(value);
              touchCatalogField("description");
            }}
            specializations={specializations}
            onSpecializationsChange={(ids) => {
              setSpecializations(ids);
              touchCatalogField("specializations");
            }}
            storeCategories={storeCategories}
            onStoreCategoriesChange={(ids) => {
              setStoreCategories(ids);
              touchCatalogField("storeCategories");
            }}
            website={website}
            onWebsiteChange={(value) => {
              setWebsite(value);
              touchCatalogField("website");
            }}
            telegram={telegram}
            onTelegramChange={(value) => {
              setTelegram(value);
              touchCatalogField("telegram");
            }}
            publicEmail={publicEmail}
            onPublicEmailChange={(value) => {
              setPublicEmail(value);
              touchCatalogField("publicEmail");
            }}
            publicPhone={publicPhone}
            onPublicPhoneChange={(value) => {
              setPublicPhone(value);
              touchCatalogField("publicPhone");
            }}
            workingProductIds={productCategoryIds}
            workingServiceIds={serviceSpecializationIds}
            catalogStageIds={orgCatalogNavigatorStageIds}
            onCatalogStageIdsChange={(ids) => {
              setOrgCatalogNavigatorStageIds(ids);
              touchCatalogField("navigatorStageIds");
            }}
            workingStageIds={navigatorStageIds}
            onPullWorkingDirections={() => {
              setStoreCategories([...productCategoryIds]);
              setSpecializations([...serviceSpecializationIds]);
              setOrgCatalogNavigatorStageIds([...navigatorStageIds]);
              setCatalogTouched((t) => ({
                ...t,
                storeCategories: true,
                specializations: true,
                navigatorStageIds: true,
              }));
            }}
            onRevertLocalEdits={revertCatalogLocalEdits}
          />
        ) : null}

        {activeSection === "catalog" &&
        !isOrgStaffWorkplaceUi &&
        !pureAgentCompactUi &&
        !(specialistR06Ui && partnerType === "MASTER" && !catalogOnOrg) &&
        !businessOrgCatalogUi ? (
          <ProfileCatalogSection
            profile={profile}
            draft={buildDraft()}
            catalogEditable={catalogEditable}
            partnerType={partnerType}
            needsBranchFields={needsBranchFields}
            onProfileUpdated={applyProfile}
            catalogPublicName={catalogPublicName}
            onCatalogPublicNameChange={(value) => {
              setCatalogPublicName(value);
              touchCatalogField("catalogPublicName");
            }}
            onOrganizationNameChange={setOrganizationName}
            showFullName={showFullName}
            onShowFullNameChange={setShowFullName}
            catalogImageUrl={catalogImageUrl}
            onCatalogImageUrlChange={(value) => {
              setCatalogImageUrl(value);
              touchCatalogField("catalogImageUrl");
            }}
            description={description}
            onDescriptionChange={(value) => {
              setDescription(value);
              touchCatalogField("description");
            }}
            specializations={specializations}
            onSpecializationsChange={(ids) => {
              setSpecializations(ids);
              touchCatalogField("specializations");
            }}
            storeCategories={storeCategories}
            onStoreCategoriesChange={(ids) => {
              setStoreCategories(ids);
              touchCatalogField("storeCategories");
            }}
            branchAddress={branchAddress}
            onBranchAddressChange={setBranchAddress}
            website={website}
            onWebsiteChange={(value) => {
              setWebsite(value);
              touchCatalogField("website");
            }}
            telegram={telegram}
            onTelegramChange={(value) => {
              setTelegram(value);
              touchCatalogField("telegram");
            }}
            publicEmail={publicEmail}
            onPublicEmailChange={(value) => {
              setPublicEmail(value);
              touchCatalogField("publicEmail");
            }}
            publicPhone={publicPhone}
            onPublicPhoneChange={(value) => {
              setPublicPhone(value);
              touchCatalogField("publicPhone");
            }}
            workingProductIds={productCategoryIds}
            workingServiceIds={serviceSpecializationIds}
            onCopyWorkingDirections={() => {
              setStoreCategories([...productCategoryIds]);
              setSpecializations([...serviceSpecializationIds]);
              setCatalogTouched((t) => ({
                ...t,
                storeCategories: true,
                specializations: true,
              }));
            }}
          />
        ) : null}

        {activeSection === "branches" && !pureAgentCompactUi ? (
          isOrgStaffWorkplaceUi && !orgStaffSectionOpen("branches") ? (
            <ProfileSectionAccessGate sectionId="branches" />
          ) : (
          <ProfileBranchesSection
            defaultCity={city}
            hasOrganization={Boolean(profile.organization)}
            partnerType={partnerType}
            workplacePartnerType={effectiveBusinessPartnerType}
            initialBranchId={focusBranchId}
            primaryName={profile.organization?.name || displayName}
            primaryPublished={
              profile.organization ? Boolean(profile.organization.catalogPublished) : undefined
            }
          />
          )
        ) : null}

        {activeSection === "team" && !pureAgentCompactUi ? (
          isOrgStaffWorkplaceUi && !orgStaffSectionOpen("team") ? (
            <ProfileSectionAccessGate sectionId="team" />
          ) : (
          <ProfileTeamSection
            fixtureOverview={fixtureOverview}
            businessOwnerWithoutOrg={Boolean(
              businessProfileWizardUi && businessPartnerType && !profile.organization,
            )}
            businessPartnerType={effectiveBusinessPartnerType ?? undefined}
            onGoToBasics={() => navigateSection("basics")}
          />
          )
        ) : null}

        {activeSection === "notifications" ? (
          isOrgStaffWorkplaceUi && !orgStaffSectionOpen("notifications") ? (
            <ProfileSectionAccessGate sectionId="notifications" />
          ) : (
          <NotificationSettingsPanel
            telegramLinked={Boolean(user.telegramLinked)}
            maxLinked={Boolean(user.maxLinked)}
            initialSettings={user.notificationSettings ?? null}
            onLinkedChange={(state) => {
              setProfile((prev) => ({
                ...prev,
                user: {
                  ...prev.user,
                  telegramLinked: state.telegramLinked,
                  maxLinked: state.maxLinked,
                },
              }));
            }}
          />
          )
        ) : null}

        {(revisionBanner || moderationSection) && activeSection === "catalog" && !isOrgStaffWorkplaceUi && (
          <Panel title="Замечания модератора" hint="Только ваши комментарии — без внутренних записей штаба.">
            {notesLoading ? (
              <p className={styles.hint}>Загружаем…</p>
            ) : notesError ? (
              <div>
                <p className={styles.error} role="alert">
                  {notesError}
                </p>
                <Button type="button" variant="secondary" onClick={() => void loadNotes()}>
                  Повторить загрузку
                </Button>
              </div>
            ) : openNotes.length === 0 ? (
              <p className={styles.hint}>Нет открытых замечаний.</p>
            ) : (
              <>
                <p className={styles.hint}>Открытых замечаний: {openNotes.length}</p>
                <ul className={styles.notesList}>
                  {openNotes.map((note) => (
                    <li key={note.id}>
                      <p>{note.comment}</p>
                      {note.attachments.length > 0 ? (
                        <ul>
                          {note.attachments.map((url) => (
                            <li key={url}>
                              <a href={url} target="_blank" rel="noopener noreferrer">
                                Вложение
                              </a>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                      <time dateTime={note.createdAt}>
                        {new Date(note.createdAt).toLocaleString("ru-RU")}
                      </time>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Panel>
        )}

        {collapseSecondarySettings ? (
          <details className={styles.otherSettings} data-testid="profile-other-settings">
            <summary>Другие настройки</summary>
            <div className={styles.otherSettingsBody}>
              {analyticsConsentContent}
              {secondaryBlocks}
              <ProfileSessionActions />
            </div>
          </details>
        ) : (
          <>
            {secondaryBlocks}
            <ProfileSessionActions />
          </>
        )}
      </div>

      {showAside || (isOrgStaffWorkplaceUi && activeSection === "overview") ? (
        <aside className={styles.aside} data-testid="profile-editor-aside">
          {isOrgStaffWorkplaceUi ? (
            <>
              <Panel title="Подсказка" compact>
                <p>
                  Рабочий профиль организации берётся из контекста кабинета. Личный профиль
                  партнёра и публикация в каталоге здесь не редактируются.
                </p>
              </Panel>
              <Panel title="Организация" compact>
                <p className={styles.orgName} data-testid="workplace-aside-org-name">
                  {cabinetAccess.proContext?.organization?.name?.trim() || "—"}
                </p>
                <p className={styles.hint} role="status">
                  Каталог и регистрация юрлица доступны владельцу организации.
                </p>
              </Panel>
            </>
          ) : (
            <>
              <Panel title="Подсказка" compact>
                <p>
                  Рабочие данные сохраняются без модерации. Публикация в каталоге — добровольно, в
                  разделе «Каталог RemCard».
                </p>
                <p className={styles.hint}>Каталог: {statusLabel}</p>
              </Panel>
              {profile.organization ? (
                <Panel title="Организация" compact>
                  <p className={styles.orgName}>{profile.organization.name}</p>
                  <p>
                    Статус витрины:{" "}
                    {CATALOG_STATUS_LABELS[profile.organization.catalogStatus] ??
                      profile.organization.catalogStatus}
                  </p>
                  <p className={styles.hint}>
                    {profile.organization.catalogPublished
                      ? "Организация видна в каталоге (опубликованная версия)."
                      : "Организация не опубликована для посетителей."}
                    {profile.organization.catalogDraft ? " Есть черновик правок." : ""}
                  </p>
                  <p data-testid="aside-additional-addresses">
                    {additionalAddressesSummary(profile.organization.branchCount ?? 0)}
                  </p>
                </Panel>
              ) : null}
            </>
          )}
        </aside>
      ) : null}
      </div>
    </div>
  );
}

async function remcardFetchNotes(): Promise<{ notes: ModerationNote[] }> {
  const { remcardFetch } = await import("@/lib/api-client");
  return remcardFetch<{ notes: ModerationNote[] }>("/api/pro/moderation-notes");
}
