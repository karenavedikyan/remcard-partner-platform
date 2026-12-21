"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { RemcardApiError, remcardFetch } from "@/lib/api-client";
import type { CertificateListResponse } from "@/lib/certificate-types";
import type { WalletBalanceResponse } from "@/lib/history-types";
import { formatMoneyRub } from "@/lib/history-format";
import {
  initialSpecialistHomeMetrics,
  specialistHomeCertificateMetric,
  specialistHomeMetricsFromWallet,
  type SpecialistHomeMetrics,
  type SpecialistHomeMetricSlice,
  type SpecialistHomeMoneySlice,
} from "@/lib/specialist-home/metrics";
import { parsePartnershipCollectionProbe } from "@/lib/home-empty/activity-probes";
import {
  shouldShowSpecialistHomeEmpty,
  specialistHomeMetricsEligibleForEmptyCheck,
  specialistHomePendingSupplementalProbe,
} from "@/lib/home-empty/gate";
import { isHomeMetricsPresentationPending } from "@/lib/welcome-first-paint/welcomeFirstPaintPending";
import {
  specialistWalletEmptyProof,
  type WalletEmptyProof,
} from "@/lib/home-empty/wallet-empty-proof";
import type { PartnershipListResponse } from "@/lib/types";
import { HomeSupplementalProbeSkeleton } from "./HomeSupplementalProbeSkeleton";
import { PartnerHomeEmptyState } from "./PartnerHomeEmptyState";
import { Button } from "@/components/ui/Button";
import { IconArrowRight, IconArrowUpRight } from "@/components/layout/ThemeIcons";
import { useCabinetVariantOptional } from "@/lib/cabinet-variants";
import { useCabinetPresentation } from "@/components/layout/CabinetPresentationContext";
import { CabinetVariantHomeHero } from "./CabinetVariantHomeHero";
import { CabinetVariantHomeVariantList } from "./CabinetVariantHomeVariantList";
import { CabinetVariantHomeOrders } from "./CabinetVariantHomeOrders";
import { isPartnerOrderVariantId } from "@/lib/partner-orders/types";
import type { PartnerOrderVariantId } from "@/lib/partner-orders/types";
import styles from "./SpecialistHomeDashboard.module.css";

type SpecialistHomeDashboardProps = {
  needsProfileCompletion?: boolean;
  catalogStatus?: string | null;
  /** Employee of a specialist: no owner profile settings on the home screen. */
  employeeView?: boolean;
};

const QUICK_LINKS = [
  {
    href: "/partners",
    title: "Партнёры",
    subtitle: "Условия сотрудничества",
  },
  {
    href: "/recommendations",
    title: "Сертификаты",
    subtitle: "Только относящиеся к вам данные",
  },
  {
    href: "/settlements",
    title: "Мои бонусы",
    subtitle: "Только относящиеся к вам данные",
  },
] as const;

function metricCountLabel(slice: SpecialistHomeMetricSlice): string {
  if (slice.state === "loading") return "…";
  if (slice.state === "error") return "—";
  if (slice.state === "empty") return "0";
  return String(slice.value);
}

function moneyLabel(slice: SpecialistHomeMoneySlice): string {
  if (slice.state === "loading") return "…";
  if (slice.state === "error") return "—";
  if (slice.state === "empty") return formatMoneyRub(0);
  return formatMoneyRub(slice.rub);
}

function StatMoneyValue({ label }: { label: string }) {
  return (
    <strong className={`${styles.statValue} ${styles.statValueMoney}`}>{label}</strong>
  );
}

export function SpecialistHomeDashboard({
  needsProfileCompletion,
  catalogStatus,
  employeeView = false,
}: SpecialistHomeDashboardProps) {
  const variantCtx = useCabinetVariantOptional();
  const presentation = useCabinetPresentation();
  const cabinetVariant =
    variantCtx?.effectiveVariant ?? presentation?.cabinetVariant ?? null;
  const partnerOrderHomeVariantId: PartnerOrderVariantId | null =
    cabinetVariant && isPartnerOrderVariantId(cabinetVariant.id) ? cabinetVariant.id : null;
  const showPartnerOrderHome = partnerOrderHomeVariantId != null;
  const [metrics, setMetrics] = useState<SpecialistHomeMetrics>(initialSpecialistHomeMetrics);
  const [loadState, setLoadState] = useState<"loading" | "loaded">("loading");
  const [walletProof, setWalletProof] = useState<WalletEmptyProof>("unknown");
  const [partnershipProbeState, setPartnershipProbeState] = useState<
    "idle" | "loading" | "ok" | "error"
  >("idle");
  const [partnershipCount, setPartnershipCount] = useState<number | null>(null);
  const loadGenerationRef = useRef(0);
  const partnershipGenerationRef = useRef(0);

  const loadMetrics = useCallback(async () => {
    const generation = ++loadGenerationRef.current;
    partnershipGenerationRef.current += 1;
    setLoadState("loading");
    setMetrics(initialSpecialistHomeMetrics);
    setWalletProof("unknown");
    setPartnershipProbeState("idle");
    setPartnershipCount(null);

    let wallet: WalletBalanceResponse | null = null;
    let walletError: string | null = null;
    let certs: CertificateListResponse | null = null;
    let certError: string | null = null;

    await Promise.all([
      remcardFetch<WalletBalanceResponse>("/api/pro/wallet/balance")
        .then((data) => {
          wallet = data;
        })
        .catch((caught) => {
          walletError =
            caught instanceof RemcardApiError
              ? caught.message
              : "Не удалось загрузить начисления";
        }),
      remcardFetch<CertificateListResponse>("/api/store/certificate")
        .then((data) => {
          certs = data;
        })
        .catch((caught) => {
          certError =
            caught instanceof RemcardApiError
              ? caught.message
              : "Не удалось загрузить сертификаты";
        }),
    ]);

    if (generation !== loadGenerationRef.current) return;

    const proof = specialistWalletEmptyProof(wallet, walletError);
    setWalletProof(proof);
    const walletMetrics = specialistHomeMetricsFromWallet(wallet, walletError);
    setMetrics({
      certificates: specialistHomeCertificateMetric(certs, certError),
      ...walletMetrics,
    });
    setLoadState("loaded");
  }, []);

  useEffect(() => {
    void loadMetrics();
    return () => {
      loadGenerationRef.current += 1;
    };
  }, [loadMetrics]);

  useEffect(() => {
    if (loadState !== "loaded") return;
    const nextMetrics = metrics;
    if (
      !specialistHomeMetricsEligibleForEmptyCheck(nextMetrics, loadState, walletProof)
    ) {
      setPartnershipProbeState("idle");
      setPartnershipCount(null);
      return;
    }
    const generation = ++partnershipGenerationRef.current;
    let cancelled = false;
    setPartnershipProbeState("loading");
    remcardFetch<PartnershipListResponse>("/api/partnership/list")
      .then((data) => {
        if (cancelled || generation !== partnershipGenerationRef.current) return;
        const parsed = parsePartnershipCollectionProbe(data);
        if (!parsed.ok) {
          setPartnershipCount(null);
          setPartnershipProbeState("error");
          return;
        }
        setPartnershipCount(parsed.count);
        setPartnershipProbeState("ok");
      })
      .catch(() => {
        if (cancelled || generation !== partnershipGenerationRef.current) return;
        setPartnershipCount(null);
        setPartnershipProbeState("error");
      });
    return () => {
      cancelled = true;
    };
  }, [loadState, metrics, walletProof]);

  const showEmptyState =
    !showPartnerOrderHome &&
    shouldShowSpecialistHomeEmpty({
      metrics,
      loadState,
      walletProof,
      partnershipProbeState,
      partnershipCount,
    });

  const pendingSupplementalProbe = specialistHomePendingSupplementalProbe({
    metrics,
    loadState,
    walletProof,
    partnershipProbeState,
  });

  const metricsPresentationPending = isHomeMetricsPresentationPending(loadState);

  const metricsFailed =
    loadState === "loaded" &&
    !pendingSupplementalProbe &&
    (metrics.certificates.state === "error" ||
      metrics.accrued.state === "error" ||
      metrics.received.state === "error");

  const displayMetrics = loadState === "loading" ? initialSpecialistHomeMetrics : metrics;

  return (
    <div className={styles.grid}>
      {catalogStatus === "NEEDS_REVISION" ? (
        <section className={styles.alertBanner} role="status">
          <strong>Нужно исправить профиль</strong>
          <p>Есть замечания модератора — откройте профиль, внесите правки и отправьте повторно.</p>
          <Link href="/profile?section=moderation">Исправить профиль →</Link>
        </section>
      ) : needsProfileCompletion ? (
        <section className={styles.alertBanner} role="status">
          <strong>Дополните профиль</strong>
          <p>Укажите имя представителя, город и направления работы, чтобы отправить карточку на проверку.</p>
          <Link href="/profile?section=basics&fill=1">Заполнить профиль →</Link>
        </section>
      ) : null}

      {showEmptyState ? (
        <PartnerHomeEmptyState role="specialist" />
      ) : (metricsPresentationPending || pendingSupplementalProbe) && !showPartnerOrderHome ? (
        <HomeSupplementalProbeSkeleton
          statLabels={["Сертификаты", "Начислено", "Получено"]}
        />
      ) : (
        <>
      {cabinetVariant?.id === "c1" ? (
        <>
          <CabinetVariantHomeVariantList variant={cabinetVariant} />
          <CabinetVariantHomeHero variant={cabinetVariant} />
        </>
      ) : cabinetVariant ? (
        <CabinetVariantHomeHero variant={cabinetVariant} />
      ) : null}

      {showPartnerOrderHome && cabinetVariant ? (
        <CabinetVariantHomeOrders variant={cabinetVariant} variantId={partnerOrderHomeVariantId} />
      ) : null}

      {!showPartnerOrderHome && !cabinetVariant ? (
      <section className={styles.heroTask} aria-labelledby="specialist-home-hero">
        <div>
          <h2 id="specialist-home-hero">Рекомендуйте проверенного партнёра</h2>
          <p className={styles.heroLead}>
            Помогите заказчику выбрать товары или услуги для его проекта.
          </p>
        </div>
        <Link href="/recommendations/new" className={styles.primaryCtaLink}>
          Создать сертификат
          <IconArrowUpRight width={20} height={20} />
        </Link>
      </section>
      ) : null}

      {!showPartnerOrderHome ? (
      <>
      <div className={styles.stats} aria-live="polite">
        <div className={styles.stat}>
          <span className={styles.statLabel}>Сертификаты</span>
          <strong className={styles.statValue}>{metricCountLabel(displayMetrics.certificates)}</strong>
          {displayMetrics.certificates.state === "error" ? (
            <p className={styles.statError} role="alert">
              {displayMetrics.certificates.message}
            </p>
          ) : null}
        </div>
        <div className={styles.stat}>
          <span className={styles.statLabel}>Начислено</span>
          <StatMoneyValue label={moneyLabel(displayMetrics.accrued)} />
          <span className={styles.statHint}>За покупки клиентов</span>
          {displayMetrics.accrued.state === "error" ? (
            <p className={styles.statError} role="alert">
              {displayMetrics.accrued.message}
            </p>
          ) : null}
        </div>
        <div className={styles.stat}>
          <span className={styles.statLabel}>Получено</span>
          <StatMoneyValue label={moneyLabel(displayMetrics.received)} />
          <span className={styles.statHint}>Подтверждённые выплаты</span>
          {displayMetrics.received.state === "error" ? (
            <p className={styles.statError} role="alert">
              {displayMetrics.received.message}
            </p>
          ) : null}
        </div>
      </div>

      {metricsFailed ? (
        <div className={styles.retryRow}>
          <Button variant="secondary" onClick={() => void loadMetrics()}>
            Обновить показатели
          </Button>
        </div>
      ) : null}

      <div className={styles.twoCol}>
        <section className={styles.panel}>
          <h2>С чего начать</h2>
          {QUICK_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={styles.actionLine}
              aria-label={`Открыть ${item.title}`}
            >
              <div>
                <h3>{item.title}</h3>
                <small>{item.subtitle}</small>
              </div>
              <span className={styles.iconBtn} aria-hidden="true">
                <IconArrowRight width={20} height={20} />
              </span>
            </Link>
          ))}
        </section>

        {employeeView ? null : (
        <section className={styles.panel}>
          <h2>Ничего лишнего на старте</h2>
          <p className={styles.deferredCopy}>
            Публикация в каталоге, дополнительные программы и подробное описание доступны позже.
            Начните с одного нужного действия.
          </p>
          <div className={styles.divider} />
          <Link href="/profile" className={styles.ghostCtaLink}>
            Настроить профиль
          </Link>
        </section>
        )}
      </div>
      </>
      ) : null}
        </>
      )}
    </div>
  );
}
