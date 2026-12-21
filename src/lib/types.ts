import type { CabinetVariantId } from "@/lib/cabinet-variants/types";

export type AuthUser = {
  id: string;
  publicId?: string;
  displayName?: string | null;
  role?: string;
  city?: string | null;
  partnerType?: string | null;
  partnerActivities?: string[];
  catalogStatus?: string | null;
  isBlocked?: boolean;
  staffRole?: string | null;
  isProfTestUser?: boolean;
};

export type ProfTestSessionInfo = {
  active: boolean;
  displayName: string;
  partnerType?: string | null;
  partnerActivities?: string[];
};

export type AuthMeResponse = {
  user: AuthUser | null;
  profTestSession?: ProfTestSessionInfo | null;
};

export type ProProfileUser = {
  id: string;
  publicId: string;
  displayName: string | null;
  city: string | null;
  partnerActivities?: string[];
  catalogDisplayName?: string | null;
  catalogDisplayNameSource?: "staged_draft" | "live_public" | "working_profile";
  catalogCity?: string | null;
  specializations: string[];
  role: string;
  partnerType: string | null;
  description: string | null;
  catalogStatus: string;
  isPublic: boolean;
  rejectionReason: string | null;
  badges: string[];
  photoUrl: string | null;
  storeCategories: string[];
  areas: string[];
  website: string | null;
  telegram: string | null;
  whatsapp: string | null;
  instagram: string | null;
  vk: string | null;
  max: string | null;
  yandex: string | null;
  publicEmail: string | null;
  publicPhone: string | null;
  showFullName: boolean;
  catalogDraftPending?: boolean;
  catalogDraft?: unknown;
  telegramLinked?: boolean;
  maxLinked?: boolean;
  notificationSettings?: unknown;
  /** Manual cabinet shell variant; null = automatic (GET /api/pro/profile). */
  cabinetVariantOverride?: CabinetVariantId | null;
};

export type WorkingPrimaryDirection = { kind: "product" | "service"; id: string } | null;

export type PartnerProfilePublicTerms = {
  termAvail?: string | null;
  termDelivery?: string | null;
  termReturn?: string | null;
  termPay?: string | null;
  termStart?: string | null;
  termMeasure?: string | null;
  termWarranty?: string | null;
};

export type OwnDirectionKind = "SERVICE" | "PRODUCT";

/** Custom direction pending admin taxonomy review (profile `ownDirections`). */
export type OwnDirection = {
  /** Server id (`own-…`) when assigned; omitted for new rows until save. */
  id?: string;
  kind: OwnDirectionKind;
  name: string;
  status: string;
  stageId: string | null;
};

/** PATCH `/api/pro/profile` body item for `ownDirections` (full replacement list). */
export type PatchOwnDirection = {
  id?: string;
  kind: OwnDirectionKind;
  name?: string;
  stageId?: string | null;
};

/** Item when save matched a custom label to catalog (`ownMatched` array on PATCH/GET). */
export type OwnMatchedItem = {
  name: string;
  kind: OwnDirectionKind;
  id: string;
  label: string;
};

export type WorkingProfileDto = {
  productCategoryIds: string[];
  serviceSpecializationIds: string[];
  navigatorStageIds: string[];
  primaryDirection: WorkingPrimaryDirection;
  effectiveProductCategoryIds: string[];
  effectiveServiceSpecializationIds: string[];
  effectiveNavigatorStageIds?: string[];
  partnerSearchVisible: boolean;
  partnerSearchOptIn: boolean;
  partnerSearchOptInExplicit: boolean;
  workingDirectionsTouched: boolean;
  partnerWorkMode: string | null;
  areas: string[];
  partnershipContactName: string | null;
  partnershipContactPhone: string | null;
  partnershipContactEmail: string | null;
  tagline?: string | null;
  about?: string | null;
  experience?: string | null;
  team?: string | null;
  segment?: string | null;
  brands?: string[];
  hours?: string | null;
  terms?: PartnerProfilePublicTerms | null;
};

export type PartnerTaxonomyPathBlock = {
  id: string;
  label: string;
  icon: string;
  itemIds: string[];
};

export type PartnerTaxonomyPathStage = {
  id: string;
  n: number;
  title: string;
  hint: string;
};

export type PartnerTaxonomyPath = {
  stages: PartnerTaxonomyPathStage[];
  serviceBlocks: PartnerTaxonomyPathBlock[];
  productBlocks: PartnerTaxonomyPathBlock[];
};

export type PartnerTaxonomyItem = {
  kind: "product" | "service" | "stage";
  id: string;
  label: string;
  /** Navigator stages where this product/service applies (ignored when `allStages`). */
  stageIds?: string[];
  /** Item is relevant on every navigator stage (универсальные роли). */
  allStages?: boolean;
  /** Legacy wire hint when item is absent from block `itemIds`; not primary layout source. */
  blockId?: string;
  /** Extra search tokens (space-separated words in API; plain string here). */
  keywords?: string;
  /** Store/company: item can be toggled as offered goods (catalog taxonomy enrichment). */
  offered?: boolean;
};

export type PartnerTaxonomyResponse = {
  products: PartnerTaxonomyItem[];
  services: PartnerTaxonomyItem[];
  stages: PartnerTaxonomyItem[];
  /** Repair-path layout: ordered stages and picker blocks (GET /api/pro/partner-taxonomy). */
  path?: PartnerTaxonomyPath;
};

export type ProProfileResponse = {
  workingProfile?: WorkingProfileDto;
  /** Effective custom directions (GET /api/pro/profile). */
  ownDirections?: OwnDirection[];
  /** Set when save matched a pending custom label to catalog (PATCH additive). */
  ownMatched?: OwnMatchedItem[];
  catalogPublication?: {
    catalogEntity?: "user" | "organization";
    organizationId?: string;
    isLivePublic: boolean;
    draftPending: boolean;
    published: {
      description: string | null;
      specializations: string[];
      storeCategories: string[];
      website: string | null;
      telegram: string | null;
      publicEmail: string | null;
      publicPhone: string | null;
      showFullName?: boolean;
    };
  };
  organization: {
    id: string;
    name: string;
    logoUrl?: string | null;
    catalogStatus: string;
    catalogPublished?: boolean;
    catalogDraft?: unknown;
    catalogDraftPending?: boolean;
    description?: string | null;
    website?: string | null;
    storeCategories?: string[];
    specializations?: string[];
    telegram?: string | null;
    publicEmail?: string | null;
    publicPhone?: string | null;
    partnerType: string | null;
    branchCount: number;
    /** Primary branch for public catalog geography (GET /api/pro/profile). */
    publicCatalogBranchId?: string | null;
    publicCatalogCity?: string | null;
    /** Org catalog renovation stages (effective draft overlay on GET). */
    publicNavigatorStageIds?: string[];
    /** Live approved stages (GET /api/pro/profile); absent on older API builds. */
    catalogNavigatorStageIdsLive?: string[];
  } | null;
  user: ProProfileUser;
  programs: Array<{ code: string; enabled: boolean }>;
};

export type PartnershipTerm = {
  id: string;
  category: string;
  categoryLabel: string;
  storePercent: number;
  isExcluded: boolean;
  minMargin: number | null;
};

export type PartnershipCooperationContact = {
  name: string | null;
  phone: string | null;
  email: string | null;
};

export type PartnershipUserBranch = {
  address: string;
  city: string;
};

export type PartnershipUser = {
  id: string;
  displayName: string | null;
  photoUrl?: string | null;
  city: string | null;
  /** Existing list read: branch geography (separate from additive `areas`). */
  branches?: PartnershipUserBranch[] | null;
  specializations: string[];
  storeCategories: string[];
  partnerType: string | null;
  partnerActivities?: string[];
  workingProductCategoryIds?: string[];
  workingServiceSpecializationIds?: string[];
  workingNavigatorStageIds?: string[];
  organizationName?: string | null;
  organizationLogoUrl?: string | null;
  /**
   * Additive GET /api/partnership/list enrichment (authorized counterparty only).
   * Never synthesize `publicId` from `id`; never fall back to registration contacts.
   */
  publicId?: string | null;
  description?: string | null;
  partnershipContact?: PartnershipCooperationContact | null;
  areas?: string[] | null;
};

export type PartnershipDirection = "incoming" | "outgoing";

/** Additive GET /api/partnership/list: this row seen from the viewer. */
export type PartnershipDirectionInfo = {
  direction: PartnershipDirection;
  issuerUserId: string;
  receiverUserId: string;
  legacyInverted: boolean;
  counterpartyUserId: string;
  reversePartnershipId: string | null;
  reverseStatus: string | null;
};

export type PartnershipPendingOffer = {
  proposalId: string;
  proposerUserId: string;
  restrictions: {
    validityDays: number;
    purchaseLimit: number;
    minimumPurchaseAmount: number | null;
    promotionsCompatible: boolean;
    exclusionsText: string | null;
  };
  categoryRates: Array<{ category: string; categoryLabel?: string; poolPercent: number }>;
};

/** Additive GET /api/partnership/list: initiator reminder state for INVITED rows. */
export type PartnershipReminder = {
  /** When the request/invite was sent (or last recorded send time). */
  sentAt: string;
  canRemind: boolean;
  /** ISO timestamp when the next remind is allowed; null when limited out. */
  nextRemindAt?: string | null;
  /** How many reminders already sent (limit is 3). */
  remindCount?: number | null;
};

export type Partnership = {
  id: string;
  status: string;
  initiatedBy: string;
  pendingProposedBy?: string | null;
  note: string | null;
  createdAt: string;
  updatedAt: string;
  storeUserId: string;
  proUserId: string;
  terms: PartnershipTerm[];
  storeUser: PartnershipUser;
  proUser: PartnershipUser;
  listPreference?: {
    personalAlias: string | null;
    archivedAt: string | null;
    hiddenAt?: string | null;
  } | null;
  /**
   * Short invite-link code (6 chars) for the partnership creator only; null for others / non-link rows.
   */
  linkCode?: string | null;
  directionInfo?: PartnershipDirectionInfo | null;
  pendingOffer?: PartnershipPendingOffer | null;
  /**
   * Additive: initiator-only reminder controls for unanswered INVITED requests.
   * Absent/null while the backend ships in parallel — UI still shows the block.
   */
  reminder?: PartnershipReminder | null;
  /**
   * Additive: receiver sees a banner when the initiator recently reminded them.
   */
  incomingReminderAt?: string | null;
};

export type PartnershipListResponse = {
  partnerships: Partnership[];
  listCounts?: {
    active: number;
    archive: number;
    hidden: number;
  };
  listVisibility?: "active" | "archive" | "hidden" | "all";
};

export type PartnerSearchResult = {
  id: string;
  displayName: string;
  city: string | null;
  photoUrl: string | null;
  description: string | null;
  specializations: string[];
  badges: string[];
  storeCategories: string[];
  partnerType?: string | null;
  /** Additive: canonical activities (AGENT / STORE / SERVICE); with partnerType they define the public role. */
  partnerActivities?: string[];
  partnerTypeLabel?: string | null;
  /** Подтверждённый partnerType организации владельца (если API поиска когда‑либо вернёт). */
  organizationPartnerType?: string | null;
  organizationName?: string | null;
  organizationLogoUrl?: string | null;
  branches: { address: string; city: string }[];
  rating: number | null;
  ratingCount: number;
  partnershipStatus: string | null;
  /** Additive: false when this profile is a pure agent and cannot receive certificate terms. */
  canReceiveCertificates?: boolean;
  /** Additive: one slot per directed agreement with this profile. */
  partnershipDirections?: {
    outgoing: { partnershipId: string; status: string } | null;
    incoming: { partnershipId: string; status: string } | null;
  };
  isPublic?: boolean | null;
  productCategoryIds?: string[];
  serviceSpecializationIds?: string[];
  navigatorStageIds?: string[];
  workingProductLabels?: string[];
  workingServiceLabels?: string[];
  workingStageLabels?: string[];
  partnershipContact?: {
    name: string | null;
    phone: string | null;
    email: string | null;
  };
  registeredAt?: string;
  portfolioCount?: number;
  recommendedByCount?: number;
  tagline?: string | null;
  experience?: string | null;
  team?: string | null;
  segment?: string | null;
  brands?: string[];
  workingHours?: string | null;
  terms?: PartnerProfilePublicTerms | null;
};

export type PartnerPublicProfile = {
  partner: PartnerSearchResult;
  about: string | null;
  workingHours: string | null;
  areas: string[];
  legal: {
    form: "IP" | "OOO" | "SELF_EMPLOYED" | null;
    innProvided: boolean;
  };
  portfolio: {
    count: number;
    items: {
      id: string;
      imageUrl: string;
      title: string | null;
      stage: string | null;
    }[];
  };
  reviews: {
    rating: number | null;
    count: number;
    items: {
      id: string;
      authorName: string | null;
      rating: number;
      comment: string;
      serviceName: string | null;
      createdAt: string;
    }[];
  };
  recommendedBy: {
    count: number;
    mutualCount: number;
    mutual: { id: string; name: string }[];
  };
};

export type PartnerSearchResponse = {
  partners: PartnerSearchResult[];
  nextCursor?: string | null;
  hasMore?: boolean;
  facets?: PartnerSearchFacets;
};

export type PartnerSearchFacets = {
  total: number;
  baseTotal: number;
  stageTotal: number;
  products: Record<string, number>;
  services: Record<string, number>;
  stages: Record<string, number>;
};

export type TermChangeRequest = {
  id: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | string;
  requestedBy: string;
  changes: unknown;
  rejectionReason: string | null;
  expiresAt: string;
  createdAt: string;
};

export type TermChangePayload = {
  category: string;
  newPercent: number;
};

export type InviteTermInput = {
  category: string;
  categoryLabel?: string;
  storePercent: number;
  minMargin?: number;
  isExcluded?: boolean;
};

/** POST /api/partnership/invite — cabinetUrl is added by newer backends. */
export type PartnershipInviteResponse = {
  ok?: boolean;
  success?: boolean;
  partnershipId?: string;
  cabinetUrl?: string;
};

/** POST /api/partnership/[id]/remind */
export type PartnershipRemindDelivery = {
  cabinet?: boolean;
  messenger?: boolean;
};

export type PartnershipRemindResponse = {
  ok?: boolean;
  success?: boolean;
  delivery?: PartnershipRemindDelivery | null;
  reminder?: PartnershipReminder | null;
  nextRemindAt?: string | null;
};