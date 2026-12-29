"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RemcardApiError, remcardFetch } from "@/lib/api-client";
import {
  BUSINESS_HOME_FILL_PROFILE_HREF,
  businessHomeCopy,
  businessHomeNoOrganizationCopy,
  type BusinessHomePartnerType,
} from "@/lib/business-home/copy";
import { ProfileBranchContextSwitcher } from "@/components/profile/ProfileBranchContextSwitcher";
import {
  initialBusinessHomeMetricSlices,
  type BusinessHomeMetricsResponse,
  type BusinessHomeMetricSlice,
} from "@/lib/business-home/metrics-types";
import {
  COMPANY_DESKTOP_NAV,
  STORE_DESKTOP_NAV,
} from "@/lib/business-nav/sections";
import { filterBusinessDesktopNav } from "@/lib/door-calculator/access";
import { filterNavForRepairProjects } from "@/lib/repair-projects/access";
import {
  buildLeadHomeSections,
  businessNavItemsForLeadHome,
  type LeadHomeTileMetrics,
} from "@/lib/business-home/lead-home-model";
import {
  fetchReceivingAppealsWorkspace,
  receivingListHasMore,
} from "@/lib/clients-parity/receiving-appeals-api";
import { fetchOrganizationMaterialRequestsNewCount } from "@/lib/organization-material-requests/api";
import { fetchSiteClientLeads } from "@/lib/site-client-leads/api";
import { countFreshSiteClientLeads } from "@/lib/site-client-leads/status";
import { fetchPartnerCatalogListClient } from "@/lib/partner-1c-catalog/api";
import { defaultPartnerCatalogListQuery } from "@/lib/partner-1c-catalog/list-query";
import { fetchRepairProjects } from "@/lib/repair-projects/api";
import { Button } from "@/components/ui/Button";
import { IconArrowUpRight } from "@/components/layout/ThemeIcons";
import { BusinessHomeBranchPicker } from "./BusinessHomeBranchPicker";
import {
  businessHomeMetricsPath,
  readBusinessHomeBranchId,
  writeBusinessHomeBranchId,
} from "@/lib/business-home/home-branch-preference";
import {
  businessOwnerHomeMetricsEligibleForEmptyCheck,
  businessOwnerHomePendingSupplementalProbe,
  shouldShowBusinessOwnerHomeEmpty,
  shouldShowOrgStaffBusinessHomeEmpty,
} from "@/lib/home-empty/gate";
import { isHomeMetricsPresentationPending } from "@/lib/welcome-first-paint/welcomeFirstPaintPending";
import {
  initialCompanyLifetimeProbe,
  initialStoreLifetimeProbe,
  parsePartnershipCollectionProbe,
  parseStoreOrdersLifetimeProbe,
  type CompanyLifetimeActivityProbe,
  type StoreLifetimeActivityProbe,
} from "@/lib/home-empty/activity-probes";
import type { StoreOrdersResponse } from "@/lib/history-types";
import type { PartnershipListResponse } from "@/lib/types";
import { HomeSupplementalProbeSkeleton } from "./HomeSupplementalProbeSkeleton";
import { PartnerHomeEmptyState } from "./PartnerHomeEmptyState";
import { BusinessLeadHomeSection } from "./BusinessLeadHomeSection";
import { BusinessCompanyHomeProjectsToday } from "./BusinessCompanyHomeProjectsToday";
import { useCabinetVariantOptional } from "@/lib/cabinet-variants";
import { useCabinetPresentation } from "@/components/layout/CabinetPresentationContext";
import { CabinetVariantHomeHero } from "./CabinetVariantHomeHero";
import { CabinetVariantHomeOrders } from "./CabinetVariantHomeOrders";
import { isPartnerOrderVariantId } from "@/lib/partner-orders/types";
import type { PartnerOrderVariantId } from "@/lib/partner-orders/types";
import styles from "./SpecialistHomeDashboard.module.css";

export type BusinessHomeAccessMode = "owner-operating" | "org-staff-view";

type Props = {
  partnerType: BusinessHomePartnerType;
  needsProfileCompletion?: boolean;
  catalogStatus?: string | null;
  homeAccessMode?: BusinessHomeAccessMode;
  /** When false in org-staff-view, company hero CTA stays visible but inactive. */
  teamActionsEnabled?: boolean;
  /** @deprecated Door calculator lives in lead-home rest row; kept for page props compatibility. */
  showDoorCalculatorEntry?: boolean;
};

const EMPTY_TILE_METRICS: LeadHomeTileMetrics = {
  siteClientLeadsNewCount: null,
  activeProjects: null,
  catalogPositions: null,
  appeals: null,
  appealsListComplete: false,
  appealsFreshCount: null,
  materialRequestsNewCount: null,
};

export function BusinessOwnerHomeDashboard({
  partnerType,
  needsProfileCompletion,
  catalogStatus,
  homeAccessMode = "owner-operating",
  teamActionsEnabled = true,
  showDoorCalculatorEntry: _showDoorCalculatorEntry = false,
}: Props) {
  const variantCtx = useCabinetVariantOptional();
  const presentation = useCabinetPresentation();
  const cabinetVariant =
    variantCtx?.effectiveVariant ?? presentation?.cabinetVariant ?? null;
  const partnerOrderHomeVariantId: PartnerOrderVariantId | null =
    cabinetVariant && isPartnerOrderVariantId(cabinetVariant.id) ? cabinetVariant.id : null;
  const showPartnerOrderHome = partnerOrderHomeVariantId != null;
  const isStaffView = homeAccessMode === "org-staff-view";
  const copy = businessHomeCopy(partnerType);
  const [slices, setSlices] = useState(initialBusinessHomeMetricSlices);
  const [activeBranchLabel, setActiveBranchLabel] = useState<string | null>(null);
  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(null);
  const [loadState, setLoadState] = useState<"loading" | "loaded">("loading");
  const [contextEpoch, setContextEpoch] = useState(0);
  const [homeBranchId, setHomeBranchId] = useState<string | null>(() =>
    isStaffView ? readBusinessHomeBranchId() : null,
  );
  const loadGenerationRef = useRef(0);
  const supplementalGenerationRef = useRef(0);
  const [storeProbe, setStoreProbe] = useState<StoreLifetimeActivityProbe>(() =>
    initialStoreLifetimeProbe(),
  );
  const [companyProbe, setCompanyProbe] = useState<CompanyLifetimeActivityProbe>(() =>
    initialCompanyLifetimeProbe(),
  );
  const [tileMetrics, setTileMetrics] = useState<LeadHomeTileMetrics>(EMPTY_TILE_METRICS);
  const tileMetricsGenerationRef = useRef(0);

  const desktopNavRaw = partnerType === "COMPANY" ? COMPANY_DESKTOP_NAV : STORE_DESKTOP_NAV;
  const visibleNav = useMemo(() => {
    if (!presentation) return businessNavItemsForLeadHome(desktopNavRaw);
    return businessNavItemsForLeadHome(
      filterNavForRepairProjects(
        filterBusinessDesktopNav(desktopNavRaw, presentation),
        presentation,
      ),
    );
  }, [desktopNavRaw, presentation]);

  const loadMetrics = useCallback(async () => {
    const generation = ++loadGenerationRef.current;
    supplementalGenerationRef.current += 1;
    setLoadState("loading");
    setTileMetrics(EMPTY_TILE_METRICS);
    tileMetricsGenerationRef.current += 1;
    setSlices(initialBusinessHomeMetricSlices);
    setActiveBranchLabel(null);
    setStoreProbe(initialStoreLifetimeProbe());
    setCompanyProbe(initialCompanyLifetimeProbe());

    try {
      const branchQueryId = isStaffView
        ? readBusinessHomeBranchId() ?? homeBranchId
        : homeBranchId;
      const data = await remcardFetch<BusinessHomeMetricsResponse>(
        businessHomeMetricsPath(branchQueryId),
      );
      if (generation !== loadGenerationRef.current) return;
      setActiveBranchLabel(data.activeBranchLabel);
      const resolvedId = data.selectedBranchId ?? branchQueryId ?? null;
      setSelectedBranchId(resolvedId);
      if (isStaffView && resolvedId && data.metrics.primary.state !== "invalid_branch") {
        writeBusinessHomeBranchId(resolvedId);
        setHomeBranchId(resolvedId);
      }
      setSlices([
        data.metrics.primary,
        data.metrics.secondary,
        data.metrics.tertiary,
      ]);
      setLoadState("loaded");
    } catch (caught) {
      if (generation !== loadGenerationRef.current) return;
      if (caught instanceof RemcardApiError && caught.status === 404) {
        const err = { state: "unavailable" as const, message: caught.message };
        setSlices([err, err, err]);
        setLoadState("loaded");
        return;
      }
      const message =
        caught instanceof RemcardApiError
          ? caught.message
          : "Не удалось загрузить показатели";
      const err = { state: "error" as const, message };
      setSlices([err, { state: "error", message }, { state: "error", message }]);
      setLoadState("loaded");
    }
  }, [contextEpoch, homeBranchId, isStaffView]);

  const branchSelectionRequired =
    loadState === "loaded" &&
    partnerType === "STORE" &&
    (slices[0]?.state === "needs_branch" || slices[0]?.state === "invalid_branch");

  const handleBranchSelected = useCallback((branchId: string) => {
    if (isStaffView) writeBusinessHomeBranchId(branchId);
    setHomeBranchId(branchId || null);
    setTileMetrics(EMPTY_TILE_METRICS);
    tileMetricsGenerationRef.current += 1;
    setContextEpoch((n) => n + 1);
  }, [isStaffView]);

  useEffect(() => {
    void loadMetrics();
    return () => {
      loadGenerationRef.current += 1;
    };
  }, [loadMetrics]);

  useEffect(() => {
    if (!isStaffView) return;
    const generation = ++supplementalGenerationRef.current;
    let cancelled = false;
    void remcardFetch<PartnershipListResponse>("/api/partnership/list")
      .then((list) => {
        if (cancelled || generation !== supplementalGenerationRef.current) return;
        const parsed = parsePartnershipCollectionProbe(list);
        if (!parsed.ok) {
          if (partnerType === "STORE") {
            setStoreProbe({ ...initialStoreLifetimeProbe(), state: "error" });
          } else {
            setCompanyProbe({ ...initialCompanyLifetimeProbe(), state: "error" });
          }
          return;
        }
        if (partnerType === "STORE") {
          setStoreProbe({
            state: "ok",
            ordersOk: true,
            hasLifetimeOrders: null,
            partnershipsOk: true,
            partnershipCount: parsed.count,
          });
        } else {
          setCompanyProbe({
            state: "ok",
            partnershipsOk: true,
            partnershipCount: parsed.count,
          });
        }
      })
      .catch(() => {
        if (cancelled || generation !== supplementalGenerationRef.current) return;
        if (partnerType === "STORE") {
          setStoreProbe({ ...initialStoreLifetimeProbe(), state: "error" });
        } else {
          setCompanyProbe({ ...initialCompanyLifetimeProbe(), state: "error" });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [isStaffView, partnerType]);

  useEffect(() => {
    if (isStaffView) return;
    if (loadState !== "loaded") return;
    if (branchSelectionRequired) {
      setStoreProbe(initialStoreLifetimeProbe());
      setCompanyProbe(initialCompanyLifetimeProbe());
      return;
    }
    if (
      slices.some(
        (s) =>
          s.state === "error" ||
          s.state === "unavailable" ||
          s.state === "needs_branch" ||
          s.state === "invalid_branch",
      )
    ) {
      setStoreProbe(initialStoreLifetimeProbe());
      setCompanyProbe(initialCompanyLifetimeProbe());
      return;
    }

    if (
      !businessOwnerHomeMetricsEligibleForEmptyCheck({
        partnerType,
        branchSelectionRequired,
        slices,
      })
    ) {
      setStoreProbe(initialStoreLifetimeProbe());
      setCompanyProbe(initialCompanyLifetimeProbe());
      return;
    }

    const generation = ++supplementalGenerationRef.current;
    let cancelled = false;

    if (partnerType === "STORE") {
      setStoreProbe({ ...initialStoreLifetimeProbe(), state: "loading" });
      void (async () => {
        let ordersOk = false;
        let hasLifetimeOrders: boolean | null = null;
        try {
          const orders = await remcardFetch<StoreOrdersResponse>("/api/store/orders?limit=1");
          if (cancelled || generation !== supplementalGenerationRef.current) return;
          const parsedOrders = parseStoreOrdersLifetimeProbe(orders);
          ordersOk = parsedOrders.ok;
          hasLifetimeOrders = parsedOrders.hasOrders;
        } catch {
          if (cancelled || generation !== supplementalGenerationRef.current) return;
          setStoreProbe({ ...initialStoreLifetimeProbe(), state: "error" });
          return;
        }
        try {
          const list = await remcardFetch<PartnershipListResponse>("/api/partnership/list");
          if (cancelled || generation !== supplementalGenerationRef.current) return;
          const parsedPartners = parsePartnershipCollectionProbe(list);
          if (!parsedPartners.ok) {
            setStoreProbe({ ...initialStoreLifetimeProbe(), state: "error" });
            return;
          }
          setStoreProbe({
            state: "ok",
            ordersOk,
            hasLifetimeOrders,
            partnershipsOk: true,
            partnershipCount: parsedPartners.count,
          });
        } catch {
          if (cancelled || generation !== supplementalGenerationRef.current) return;
          setStoreProbe({ ...initialStoreLifetimeProbe(), state: "error" });
        }
      })();
    } else {
      setCompanyProbe({ ...initialCompanyLifetimeProbe(), state: "loading" });
      void remcardFetch<PartnershipListResponse>("/api/partnership/list")
        .then((list) => {
          if (cancelled || generation !== supplementalGenerationRef.current) return;
          const parsed = parsePartnershipCollectionProbe(list);
          if (!parsed.ok) {
            setCompanyProbe({ ...initialCompanyLifetimeProbe(), state: "error" });
            return;
          }
          setCompanyProbe({
            state: "ok",
            partnershipsOk: true,
            partnershipCount: parsed.count,
          });
        })
        .catch(() => {
          if (cancelled || generation !== supplementalGenerationRef.current) return;
          setCompanyProbe({ ...initialCompanyLifetimeProbe(), state: "error" });
        });
    }

    return () => {
      cancelled = true;
    };
  }, [isStaffView, loadState, partnerType, branchSelectionRequired, slices]);

  const showEmptyState =
    !showPartnerOrderHome &&
    (isStaffView
      ? shouldShowOrgStaffBusinessHomeEmpty({
          loadState,
          partnerType,
          branchSelectionRequired,
          slices,
          storeProbe,
          companyProbe,
        })
      : shouldShowBusinessOwnerHomeEmpty({
          loadState,
          partnerType,
          branchSelectionRequired,
          slices,
          storeProbe,
          companyProbe,
        }));

  const pendingSupplementalProbe = isStaffView
    ? storeProbe.state === "loading" || companyProbe.state === "loading"
    : businessOwnerHomePendingSupplementalProbe({
    loadState,
    partnerType,
    branchSelectionRequired,
    slices,
    storeProbe,
    companyProbe,
        });

  const metricsPresentationPending = isStaffView
    ? false
    : isHomeMetricsPresentationPending(loadState);

  const leadDeskHome = !showPartnerOrderHome && !cabinetVariant;

  useEffect(() => {
    if (!leadDeskHome) {
      setTileMetrics(EMPTY_TILE_METRICS);
      return;
    }
    if (showEmptyState || metricsPresentationPending || pendingSupplementalProbe) {
      return;
    }
    const generation = ++tileMetricsGenerationRef.current;
    const navKeys = new Set(visibleNav.map((i) => i.leadKey));
    let cancelled = false;
    void (async () => {
      const next: LeadHomeTileMetrics = { ...EMPTY_TILE_METRICS };
      try {
        if (partnerType === "COMPANY" && navKeys.has("routes")) {
          const list = await fetchRepairProjects("active");
          if (!cancelled && generation === tileMetricsGenerationRef.current) {
            next.activeProjects = list.projects?.length ?? 0;
          }
        }
      } catch {
        /* tile stays without number */
      }
      try {
        if (navKeys.has("clients")) {
          const appeals = await fetchReceivingAppealsWorkspace({ bucket: "active" });
          if (!cancelled && generation === tileMetricsGenerationRef.current && appeals.ok) {
            next.appealsListComplete = !receivingListHasMore(appeals.data);
            if (next.appealsListComplete) {
              next.appeals = appeals.data.appeals ?? [];
              next.appealsFreshCount =
                typeof appeals.data.freshCount === "number" ? appeals.data.freshCount : null;
            }
          }
        }
      } catch {
        /* tile stays without number */
      }
      try {
        if (navKeys.has("goods")) {
          const catalog = await fetchPartnerCatalogListClient(defaultPartnerCatalogListQuery(), {
            manage: Boolean(presentation?.proContext?.role === "ORG_OWNER"),
          });
          const live = catalog.listMeta?.counts?.live;
          if (!cancelled && generation === tileMetricsGenerationRef.current) {
            next.catalogPositions = typeof live === "number" ? live : null;
          }
        }
      } catch {
        /* tile stays without number */
      }
      try {
        if (
          (partnerType === "STORE" || partnerType === "COMPANY") &&
          navKeys.has("clients")
        ) {
          const leads = await fetchSiteClientLeads();
          if (!cancelled && generation === tileMetricsGenerationRef.current) {
            next.siteClientLeadsNewCount = countFreshSiteClientLeads(leads.assignments);
          }
        }
      } catch {
        /* tile stays without deep-link */
      }
      try {
        if (partnerType === "STORE" && navKeys.has("clients")) {
          const mr = await fetchOrganizationMaterialRequestsNewCount();
          if (!cancelled && generation === tileMetricsGenerationRef.current) {
            next.materialRequestsNewCount = mr.newCount;
          }
        }
      } catch {
        /* tile stays without deep-link */
      }
      if (!cancelled && generation === tileMetricsGenerationRef.current) {
        setTileMetrics(next);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [
    leadDeskHome,
    showEmptyState,
    metricsPresentationPending,
    pendingSupplementalProbe,
    partnerType,
    visibleNav,
    presentation?.proContext?.role,
    loadState,
    contextEpoch,
  ]);

  const leadHome = useMemo(() => {
    if (!leadDeskHome) return null;
    const primary = slices[0] ?? { state: "loading" as const };
    return buildLeadHomeSections({
      partnerType,
      visibleNav,
      metricsPrimary: primary,
      tileMetrics,
    });
  }, [leadDeskHome, partnerType, slices, tileMetrics, visibleNav]);

  const metricsFailed =
    !isStaffView &&
    loadState === "loaded" &&
    !pendingSupplementalProbe &&
    slices.some(
      (s) =>
        s.state === "error" ||
        s.state === "unavailable" ||
        s.state === "needs_branch" ||
        s.state === "invalid_branch",
    );

  const emptyRole = partnerType === "STORE" ? "store" : "company";

  // Metrics 404 = this owner has no organization record yet (profile wizard not completed).
  const noOrganization =
    !isStaffView &&
    loadState === "loaded" &&
    slices.length > 0 &&
    slices.every((s) => s.state === "unavailable");
  const noOrgCopy = businessHomeNoOrganizationCopy(partnerType);

  return (
    <div className={styles.grid}>
      {!isStaffView && catalogStatus === "NEEDS_REVISION" ? (
        <section className={styles.alertBanner} role="status">
          <strong>Нужно исправить профиль</strong>
          <p>Есть замечания модератора — откройте профиль, внесите правки и отправьте повторно.</p>
          <Link href="/profile?section=moderation">Исправить профиль →</Link>
        </section>
      ) : !isStaffView && needsProfileCompletion ? (
        <section className={styles.alertBanner} role="status">
          <strong>Дополните профиль</strong>
          <p>Укажите имя представителя, город и направления работы, чтобы отправить карточку на проверку.</p>
          <Link href="/profile?section=basics&fill=1">Заполнить профиль →</Link>
        </section>
      ) : null}

      {partnerType === "STORE" &&
      !showEmptyState &&
      !metricsPresentationPending &&
      !pendingSupplementalProbe ? (
        isStaffView ? (
          <ProfileBranchContextSwitcher />
        ) : (
          <BusinessHomeBranchPicker
            selectedBranchId={selectedBranchId}
            branchSelectionRequired={branchSelectionRequired}
            onBranchSelected={handleBranchSelected}
          />
        )
      ) : null}

      {showEmptyState ? (
        <PartnerHomeEmptyState role={emptyRole} />
      ) : (metricsPresentationPending || pendingSupplementalProbe) && !showPartnerOrderHome ? (
        <HomeSupplementalProbeSkeleton statLabels={copy.stats} />
      ) : (
        <>
      {cabinetVariant ? (
        <CabinetVariantHomeHero variant={cabinetVariant} />
      ) : (
      <section className={styles.heroTask} aria-labelledby="business-home-hero">
        <div>
          <h2 id="business-home-hero">{copy.heroTitle}</h2>
          <p className={styles.heroLead}>{copy.heroLead}</p>
        </div>
        {noOrganization ? (
          <Link
            href={BUSINESS_HOME_FILL_PROFILE_HREF}
            className={styles.primaryCtaLink}
            data-testid="business-home-fill-profile-cta"
          >
            {noOrgCopy.heroCta}
            <IconArrowUpRight width={20} height={20} />
          </Link>
        ) : isStaffView && partnerType === "COMPANY" && !teamActionsEnabled ? (
          <span
            className={styles.primaryCtaLink}
            aria-disabled="true"
            style={{ opacity: 0.55, pointerEvents: "none" }}
          >
            {copy.heroCta}
            <IconArrowUpRight width={20} height={20} />
          </span>
        ) : (
          <Link href={copy.heroHref} className={styles.primaryCtaLink}>
            {copy.heroCta}
            <IconArrowUpRight width={20} height={20} />
          </Link>
        )}
      </section>
      )}

      {showPartnerOrderHome && cabinetVariant ? (
        <CabinetVariantHomeOrders
          variant={cabinetVariant}
          variantId={partnerOrderHomeVariantId}
        />
      ) : null}

      {leadDeskHome && leadHome ? (
        <>
          <BusinessLeadHomeSection tiles={leadHome.tiles} rest={leadHome.rest} />
          {partnerType === "COMPANY" ? <BusinessCompanyHomeProjectsToday /> : null}
          {noOrganization ? (
            <p className={styles.statHint} data-testid="business-home-no-org-hint" role="status">
              {noOrgCopy.hint}.{" "}
              <Link href={BUSINESS_HOME_FILL_PROFILE_HREF}>{noOrgCopy.hintLink}</Link>
            </p>
          ) : null}
          {metricsFailed && !noOrganization ? (
            <div className={styles.retryRow}>
              <Button variant="secondary" onClick={() => void loadMetrics()}>
                Обновить показатели
              </Button>
            </div>
          ) : null}
        </>
      ) : !showPartnerOrderHome ? (
        <>
          {noOrganization ? (
            <p className={styles.statHint} data-testid="business-home-no-org-hint" role="status">
              {noOrgCopy.hint}.{" "}
              <Link href={BUSINESS_HOME_FILL_PROFILE_HREF}>{noOrgCopy.hintLink}</Link>
            </p>
          ) : null}
          {metricsFailed && !noOrganization ? (
            <div className={styles.retryRow}>
              <Button variant="secondary" onClick={() => void loadMetrics()}>
                Обновить показатели
              </Button>
            </div>
          ) : null}
        </>
      ) : null}
        </>
      )}
    </div>
  );
}
