'use client';

import type { CSSProperties, ReactNode } from 'react';
import Link from 'next/link';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  IcCheck,
  IcChevronLeft,
  IcChevronRight,
  IcClipboardList,
  IcCopy,
  IcDoorOpen,
  IcFileText,
  IcInfo,
  IcMinus,
  IcPencil,
  IcPlus,
  IcTrash2,
  IcX,
} from '@/components/doorCalculator/DoorWizardIcons';
import { depthNote, dobEff, bladeOf, perOpeningGoodsLinesForUi } from '@/lib/doorCalculator';
import type { DoorAccessoryCatalogItem, DoorCatalogModel } from '@/lib/doorCalculator';
import { emptyDoorModelSource } from '@/lib/doorCalculator/modelSource';
import { DoorSceneSvg, bladeOptionsForOpening } from './DoorSceneSvg';
import { DoorCompareSection } from './DoorCompareSection';
import { DoorMini, DoorModelThumb } from './DoorMini';
import { filterDoorCatalogForOpenings } from '@/lib/doorCalculator/partner-door-models';
import type { PartnerDoorCatalogStatus } from './usePartnerDoorCatalogModels';
import type { PartnerDoorAccessoriesStatus } from './usePartnerDoorAccessories';
import { DoorAccessoryPicker } from './DoorAccessoryPicker';
import { DoorOpeningModelPicker } from './DoorOpeningModelPicker';
import { DoorWizardOpeningDoorRow } from './DoorWizardOpeningDoorRow';
import {
  catalogBladeUnbillable,
  openingDisplayName,
} from '@/lib/doorCalculator/door-opening-pick';
import {
  activeDoorGroups,
  doorGroupForOpening,
  doorGroupStepCount,
  doorGroupStepTitle,
  doorMainModelSubtitle,
  doorMainModelUseCount,
  doorMainUseLine,
  groupHasPick,
  openingsInDoorGroup,
  pendingDoorGroup,
  resolveCatalogModelForGroupPick,
  groupPick,
} from '@/lib/doorCalculator/door-main-picks';
import { doorGroupsWithMultipleOpenings } from '@/lib/doorCalculator/door-opening-models';
import { DoorAccessoryPriceField, DoorSpecRow } from './DoorAccessorySpecRow';
import {
  DOOR_CALC_MODE_LABELS,
  DOOR_INSTALL_WORK_LABELS,
  DOOR_INTER_KIND_LABELS,
  formatInstallMeasureSummary,
  installWorksForOpening,
  openingHeightInstallSurchargePct,
  showInstallOpening,
  type DoorCalcMode,
  type DoorInstallWork,
} from '@/lib/doorCalculator';
import { clearDoorWizardSession } from '@/lib/doorCalculator/wizardSession';
import {
  correctDoorCalcOneWindowFitHeight,
  DOOR_CALC_ONE_WINDOW_MIN_VIEWPORT_WIDTH,
  measureDoorCalcOneWindowFitHeight,
  measureDoorCalcReserveBelowHost,
  withDoorCalcHostCollapsedForMeasure,
} from '@/lib/door-calculator/one-window-fit';
import { DoorQuoteSaveDialog } from './DoorQuoteSaveDialog';
import { DoorCalculatorMineJournal } from './DoorCalculatorMineJournal';
import type { DoorCalcDeskTab } from './DoorCalculatorLkWizard';
import { useDoorCalculatorQuotes } from './useDoorCalculatorQuotes';
import { useDoorWizard } from './useDoorWizard';
import { WizardBar } from './WizardBar';
import { DoorServicesCard } from './DoorServicesCard';
import {
  buildDoorPurchaseLines,
  doorPurchaseTotals,
  formatDoorPurchaseCopyText,
} from '@/lib/doorCalculator/door-purchase';
import { buildDoorCrewLines, crewTaskCopyText, doorCrewTotals } from '@/lib/doorCalculator/door-crew';
import { doorProfitReadiness } from '@/lib/doorCalculator/door-profit';
import type { DoorResultView } from '@/lib/doorCalculator/door-result-view';
import {
  crewDraftFromQuoteState,
  purchaseDraftFromQuoteState,
} from '@/lib/doorCalculator/door-result-quote-hydrate';
import {
  doorQuoteStateCrewLinesFromCalc,
  parseDoorQuoteStateCrewLines,
  parseDoorQuoteStateCrewTask,
} from '@/lib/organization-door-quotes/quote-crew-lines';
import type { DoorQuoteStateCrewTaskRef } from '@/lib/organization-door-quotes/quote-crew-lines';
import {
  clearDoorPurchaseBuySeed,
  readDoorPurchaseBuySeed,
} from '@/lib/organization-door-purchases/buy-seed';
import { doorQuoteStatePurchaseLinesFromCalc } from '@/lib/organization-door-purchases/quote-purchase-lines';
import { parseDoorQuoteStatePurchaseLines } from '@/lib/organization-door-purchases/quote-purchase-lines';
import { DoorPurchaseResultCard } from './DoorPurchaseResultCard';
import { DoorPurchaseSellerDialog } from './DoorPurchaseSellerDialog';
import { DoorClientOfferDialog } from './DoorClientOfferDialog';
import { DoorColleagueOfferDialog } from './DoorColleagueOfferDialog';
import { DoorColleaguePreviewBanner } from './DoorColleaguePreviewBanner';
import { doorOfferPartnerFromProfile, type DoorOfferPartnerFields } from '@/lib/door-calculator/partner-offer';
import { remcardFetch } from '@/lib/api-client';
import type { ProProfileResponse } from '@/lib/types';
import { buildOfferPayload } from '@/lib/doorCalculator/offer';
import { DoorResultViewToggle } from './DoorResultViewToggle';
import { DoorCrewResultCard } from './DoorCrewResultCard';
import { DoorProfitResultCard } from './DoorProfitResultCard';
import { DoorCrewTaskDialog } from './DoorCrewTaskDialog';
import { IcHardHat } from '@/components/doorCalculator/DoorWizardIcons';
import {
  DOOR_PURCHASE_COPY_TOAST_MS,
  DOOR_PURCHASE_COPY_TOAST_TEXT,
} from './door-purchase-copy-toast';
import { useDoorPurchaseCopyToastBottom } from './useDoorPurchaseCopyToastBottom';
import {
  DOOR_QUOTE_TITLE,
  clearDoorQuoteClientsFlash,
  readDoorQuoteClientsFlash,
  resolveDoorQuoteClient,
} from '@/lib/organization-door-quotes/copy';
import { DOOR_CLIENT_OFFER_COPY_TOAST_TEXT } from '@/lib/organization-door-offers/copy-toast';
import { DOOR_COLLEAGUE_COPY_TOAST_TEXT } from '@/lib/organization-door-colleagues/copy-toast';
import { buildDoorColleagueLinkBody } from '@/lib/doorCalculator/door-colleague-offer';
import type { DoorCalcQuoteFromList } from '@/lib/door-calculator/quote-open-href';
import type { DoorCalcAttachOrder } from '@/lib/door-calculator/order-attach';
import { DoorOrderAttachBanner } from './DoorOrderAttachBanner';
import { formatPhoneForDisplay } from '@/lib/contact-phone-display';
import { DoorOrganizationRates } from './DoorOrganizationRates';
import { DoorCalculatorStep4Result } from './DoorCalculatorStep4Result';
import { DoorCalculatorStep4QuoteBar } from './DoorCalculatorStep4Bar';
import type { DoorRateItem } from '@/lib/doorCalculator/partner-door-rates';
import type { PartnerDoorRatesStatus } from './usePartnerDoorRates';
import { doorCalculatorCabinetSectionTitle } from '@/lib/door-calculator/cabinet-section-title';
import './door-wizard.css';

const STEPS = ['Проёмы', 'Размеры', 'Модель', 'Расчёт'];
const DEFAULT_CABINET_SECTION_TITLE = doorCalculatorCabinetSectionTitle(['doors']);

function plural(n: number, a: string, b: string, c: string) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return a;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return b;
  return c;
}

export type DoorCatalogLoadProps = {
  status: PartnerDoorCatalogStatus;
  errorMessage?: string;
  onRetry?: () => void;
};

export type DoorAccessoriesLoadProps = {
  status: PartnerDoorAccessoriesStatus;
  errorMessage?: string;
  onRetry?: () => void;
};

export type DoorRatesLoadProps = {
  status: PartnerDoorRatesStatus;
  canEdit?: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  onRatesSaved?: (items: DoorRateItem[], canEdit: boolean) => void;
};

export function DoorCalculatorWizard({
  catalog: catalogProp,
  catalogLoad,
  accessories: accessoriesProp,
  accessoriesLoad,
  doorRates: doorRatesProp,
  doorRatesLoad,
  context = 'lk',
  initialQuoteId = null,
  startNewFromUrl = false,
  initialAppealId = null,
  initialAppealClient = null,
  initialResultView = null,
  lkContentOnly = false,
  calcPanelVisible = true,
  lkHubBackFrom = null,
  onLkHubBack,
  attachOrder = null,
  onDetachAttachOrder,
  onAttachOrderSaved,
  calcDesk,
  cabinetSectionTitle = DEFAULT_CABINET_SECTION_TITLE,
}: {
  catalog?: DoorCatalogModel[];
  catalogLoad?: DoorCatalogLoadProps;
  accessories?: DoorAccessoryCatalogItem[];
  accessoriesLoad?: DoorAccessoriesLoadProps;
  doorRates?: DoorRateItem[];
  doorRatesLoad?: DoorRatesLoadProps;
  context?: 'lk' | 'site';
  initialQuoteId?: string | null;
  startNewFromUrl?: boolean;
  initialAppealId?: string | null;
  initialAppealClient?: string | null;
  initialResultView?: DoorResultView | null;
  /** Wizard body only: parent renders cabinet chrome and hub tabs. */
  lkContentOnly?: boolean;
  /** Вкладка «Расчёт» в кабинете видима (не hidden). */
  calcPanelVisible?: boolean;
  lkHubBackFrom?: DoorCalcQuoteFromList | null;
  onLkHubBack?: () => void;
  attachOrder?: DoorCalcAttachOrder | null;
  onDetachAttachOrder?: () => void;
  onAttachOrderSaved?: (orderNo: number) => void;
  calcDesk?: {
    tab: DoorCalcDeskTab;
    journalCount: number;
    journalReloadToken: number;
    journalFilter?: import("@/lib/organization-door-quotes/mine-journal-logic").DoorMineJournalFilter;
    onTabChange: (tab: DoorCalcDeskTab) => void;
    onJournalCount: (count: number) => void;
    onDraftSaved: () => void;
    onOpenQuote: (id: string) => void;
  };
  /** Подпись раздела в крошках и aria (кабинет). */
  cabinetSectionTitle?: string;
} = {}) {
  const closeHref = context === 'lk' ? '/' : '/calculators';
  const catalog = catalogProp ?? emptyDoorModelSource.listModels();
  const accessories = accessoriesProp ?? [];
  const w = useDoorWizard(catalog, {
    persist: context === 'lk' && !startNewFromUrl && !attachOrder,
    catalogSettled: catalogLoad?.status !== 'loading',
    accessories,
    accessoriesSettled: accessoriesLoad?.status !== 'loading',
    doorRates: doorRatesProp ?? [],
    doorRatesSettled: doorRatesLoad?.status !== 'loading',
    doorRatesStatus: doorRatesLoad?.status,
    doorRatesErrorMessage: doorRatesLoad?.errorMessage,
  });
  useEffect(() => {
    if (!attachOrder) return;
    w.setObj((prev) => ({
      ...prev,
      client: attachOrder.client.trim() || prev.client,
      phone: attachOrder.phone.trim()
        ? formatPhoneForDisplay(attachOrder.phone.trim()) || attachOrder.phone.trim()
        : prev.phone,
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- seed once per attach id
  }, [attachOrder?.id]);
  const [colleaguePeerLook, setColleaguePeerLook] = useState<{
    from: string;
    showPrices: boolean;
  } | null>(null);
  const canShowPurchaseView =
    context === 'lk' && !w.installOnly && Boolean(doorRatesLoad?.canEdit);
  const ownerResultViews = canShowPurchaseView && !colleaguePeerLook;
  const [resultView, setResultView] = useState<DoorResultView>(() =>
    initialResultView && initialResultView !== 'client' && context === 'lk'
      ? initialResultView
      : 'client',
  );
  const [purchaseDraft, setPurchaseDraft] = useState<Record<string, string>>({});
  const [crewDraft, setCrewDraft] = useState<Record<string, string>>({});
  const [crewTaskRefState, setCrewTaskRefState] = useState<DoorQuoteStateCrewTaskRef | null>(null);
  const [crewTaskOpen, setCrewTaskOpen] = useState(false);
  const quoteHydratedRef = useRef<string | null>(null);
  const [purchaseSellerOpen, setPurchaseSellerOpen] = useState(false);
  const [clientOfferOpen, setClientOfferOpen] = useState(false);
  const [colleagueOfferOpen, setColleagueOfferOpen] = useState(false);
  const [purchaseCopySay, setPurchaseCopySay] = useState<string | null>(null);
  const purchaseCopyToastBottom = useDoorPurchaseCopyToastBottom(Boolean(purchaseCopySay));
  const buySeedAppliedRef = useRef(false);
  const buyViewActive = ownerResultViews && resultView === 'buy';
  const crewViewActive = ownerResultViews && resultView === 'crew';
  const profitViewActive = ownerResultViews && resultView === 'profit';
  const masterViewActive = ownerResultViews && resultView !== 'client';
  const purchaseCatalogModelId = !w.manual.on ? w.modelId : null;
  const purchaseLines = useMemo(
    () =>
      buildDoorPurchaseLines(
        w.displayRows,
        w.curModel,
        w.accessories,
        w.accessoryPicks,
        purchaseDraft,
        purchaseCatalogModelId,
      ),
    [
      w.displayRows,
      w.curModel,
      w.accessories,
      w.accessoryPicks,
      purchaseDraft,
      purchaseCatalogModelId,
    ],
  );
  const purchaseTotals = useMemo(() => doorPurchaseTotals(purchaseLines), [purchaseLines]);
  const crewLines = useMemo(
    () => (w.installIncluded && w.doorRatesReady ? buildDoorCrewLines(w.serviceRows, crewDraft) : []),
    [w.installIncluded, w.doorRatesReady, w.serviceRows, crewDraft],
  );
  const crewTotals = useMemo(() => doorCrewTotals(crewLines), [crewLines]);
  const crewRooms = useMemo(
    () => w.openings.map((o) => o.room?.trim()).filter((r): r is string => Boolean(r)),
    [w.openings],
  );
  const profitReadiness = useMemo(
    () =>
      doorProfitReadiness(
        w.grandTotal,
        purchaseLines,
        crewLines,
        crewLines.length > 0,
      ),
    [w.grandTotal, purchaseLines, crewLines],
  );
  const getPurchaseLinesForSave = useCallback(
    () => (canShowPurchaseView ? doorQuoteStatePurchaseLinesFromCalc(purchaseLines) : null),
    [canShowPurchaseView, purchaseLines],
  );
  const getCrewLinesForSave = useCallback(
    () => (canShowPurchaseView ? doorQuoteStateCrewLinesFromCalc(crewLines) : null),
    [canShowPurchaseView, crewLines],
  );
  const getCrewTaskForSave = useCallback(
    () => (canShowPurchaseView ? crewTaskRefState : null),
    [canShowPurchaseView, crewTaskRefState],
  );
  const draftExtrasSig = useMemo(() => {
    if (!canShowPurchaseView) return null;
    return JSON.stringify({
      purchase: doorQuoteStatePurchaseLinesFromCalc(purchaseLines),
      crew: doorQuoteStateCrewLinesFromCalc(crewLines),
      crewTask: crewTaskRefState,
    });
  }, [canShowPurchaseView, purchaseLines, crewLines, crewTaskRefState]);
  const hydrateQuoteExtraState = useCallback(
    (quoteId: string, state: Record<string, unknown>) => {
      if (quoteHydratedRef.current === quoteId) return;
      quoteHydratedRef.current = quoteId;
      const savedPurchase = parseDoorQuoteStatePurchaseLines(state);
      if (savedPurchase.length) {
        setPurchaseDraft(
          purchaseDraftFromQuoteState(
            savedPurchase,
            w.displayRows,
            w.curModel,
            w.accessories,
            w.accessoryPicks,
            purchaseCatalogModelId,
          ),
        );
      }
      const savedCrew = parseDoorQuoteStateCrewLines(state);
      if (savedCrew.length) setCrewDraft(crewDraftFromQuoteState(savedCrew));
      const task = parseDoorQuoteStateCrewTask(state);
      if (task) setCrewTaskRefState(task);
    },
    [
      w.displayRows,
      w.curModel,
      w.accessories,
      w.accessoryPicks,
      purchaseCatalogModelId,
    ],
  );
  const copyPurchaseList = useCallback(async () => {
    const text = formatDoorPurchaseCopyText(purchaseLines, w.formatRub);
    try {
      await navigator.clipboard.writeText(text);
      setPurchaseCopySay(DOOR_PURCHASE_COPY_TOAST_TEXT);
    } catch {
      setPurchaseCopySay('Не удалось скопировать');
    }
  }, [purchaseLines, w.formatRub]);
  const copyCrewTask = useCallback(async () => {
    const text = crewTaskCopyText(crewLines);
    try {
      await navigator.clipboard.writeText(text);
      setPurchaseCopySay('Задание скопировано');
    } catch {
      setPurchaseCopySay('Не удалось скопировать');
    }
  }, [crewLines]);
  const doorQuotes = useDoorCalculatorQuotes(w, context, initialQuoteId, {
    onDraftSaved: calcDesk?.onDraftSaved,
    startNewFromUrl: context === 'lk' && startNewFromUrl,
    initialAppealId: context === 'lk' ? initialAppealId : null,
    initialAppealClient: context === 'lk' ? initialAppealClient : null,
    attachOrder: attachOrder ?? undefined,
    onAttachOrderSaved,
    getPurchaseLinesForSave,
    getCrewLinesForSave,
    getCrewTaskForSave,
    onQuoteStateHydrated: hydrateQuoteExtraState,
    draftExtrasSig,
  });
  const purchaseQuoteReady = Boolean(doorQuotes.quoteId) && doorQuotes.quoteStatus !== null;

  useEffect(() => {
    if (initialResultView && initialResultView !== 'client' && canShowPurchaseView) {
      setResultView(initialResultView);
    }
  }, [initialResultView, canShowPurchaseView]);

  useEffect(() => {
    if (w.step !== 4 || !masterViewActive) return;
    window.scrollTo({ top: 0, behavior: 'auto' });
    const host = rootRef.current?.querySelector('.res__main');
    if (host instanceof HTMLElement) host.scrollTop = 0;
  }, [resultView, w.step, masterViewActive]);

  useEffect(() => {
    if (!purchaseCopySay) return;
    const id = window.setTimeout(() => setPurchaseCopySay(null), DOOR_PURCHASE_COPY_TOAST_MS);
    return () => window.clearTimeout(id);
  }, [purchaseCopySay]);

  useEffect(() => {
    if (buySeedAppliedRef.current || !buyViewActive || w.step !== 4) return;
    if (!purchaseLines.length) return;
    const quoteId = doorQuotes.quoteId;
    if (!quoteId) return;
    const byK = readDoorPurchaseBuySeed(quoteId);
    if (!byK) return;
    const updates: Record<string, string> = {};
    for (const line of purchaseLines) {
      const v = byK[line.k];
      if (v != null) updates[line.draftKey] = v;
    }
    if (!Object.keys(updates).length) return;
    buySeedAppliedRef.current = true;
    setPurchaseDraft((prev) => ({ ...prev, ...updates }));
    clearDoorPurchaseBuySeed(quoteId);
  }, [buyViewActive, w.step, doorQuotes.quoteId, purchaseLines]);
  const sellerOfferBase = useMemo(
    () => ({
      openings: w.openings,
      model: w.curModel,
      prices: w.prices,
      discount: w.disc,
      shareDobor: w.share,
      obj: w.obj,
      accessoryPicks: w.accessoryPicks,
      doorsAndInstallGoods: w.calcMode === 'doors_and_install',
      installOnly: w.installOnly,
      rateItems: doorRatesProp ?? [],
      servicesInput:
        w.installIncluded && w.doorRatesReady
          ? {
              addons: w.svcAddons,
              customLines: w.svcCustom,
              overrides: w.svcOverrides,
              adjMode: w.svcAdjMode,
              adjPct: w.svcAdjPct,
              adjShowSeparate: w.svcAdjShowSeparate,
            }
          : null,
    }),
    [
      w.openings,
      w.curModel,
      w.prices,
      w.disc,
      w.share,
      w.obj,
      w.accessoryPicks,
      w.calcMode,
      w.installOnly,
      doorRatesProp,
      w.installIncluded,
      w.doorRatesReady,
      w.svcAddons,
      w.svcCustom,
      w.svcOverrides,
      w.svcAdjMode,
      w.svcAdjPct,
      w.svcAdjShowSeparate,
    ],
  );
  const useClientOfferButton =
    context === 'lk' && !w.installOnly && !doorQuotes.attachOrder;
  const usePeerButton = useClientOfferButton;
  const [clientOfferPartner, setClientOfferPartner] = useState<DoorOfferPartnerFields | null>(null);
  useEffect(() => {
    if (!useClientOfferButton) {
      setClientOfferPartner(null);
      return;
    }
    let cancelled = false;
    void remcardFetch<ProProfileResponse>('/api/pro/profile')
      .then((profile) => {
        if (!cancelled) setClientOfferPartner(doorOfferPartnerFromProfile(profile));
      })
      .catch(() => {
        if (!cancelled) setClientOfferPartner(null);
      });
    return () => {
      cancelled = true;
    };
  }, [useClientOfferButton]);
  const buildClientOfferPayload = useCallback(
    (obj: { client: string; phone: string; address: string }) =>
      buildOfferPayload(
        sellerOfferBase.openings,
        sellerOfferBase.model,
        sellerOfferBase.prices,
        sellerOfferBase.discount,
        sellerOfferBase.shareDobor,
        obj,
        sellerOfferBase.accessoryPicks,
        sellerOfferBase.doorsAndInstallGoods,
        sellerOfferBase.installOnly,
        sellerOfferBase.rateItems,
        sellerOfferBase.servicesInput,
        undefined,
        undefined,
      ),
    [sellerOfferBase],
  );
  const colleagueFromLabel =
    clientOfferPartner?.manager?.trim() ||
    clientOfferPartner?.company?.trim() ||
    'Вы';
  const buildColleagueLinkBodyForDialog = useCallback(
    (showPrices: boolean, quoteId: string) =>
      buildDoorColleagueLinkBody({
        quoteId,
        session: w.buildSessionSnapshot(),
        grandTotal: w.grandTotal,
        showPrices,
        offer: buildClientOfferPayload({ client: "", phone: "", address: "" }),
        partner: clientOfferPartner,
      }),
    [w, buildClientOfferPayload, clientOfferPartner],
  );
  useEffect(() => {
    if (!canShowPurchaseView) setResultView('client');
  }, [canShowPurchaseView]);
  const showJournal = Boolean(calcDesk && calcDesk.tab === 'journal');
  const lkInstall = context === 'lk';
  const showInstallUi = lkInstall && w.installIncluded;
  const offerBlocked = showInstallUi && (!w.doorRatesReady || w.grandTotal <= 0);
  const offerReady = w.installOnly ? w.doorRatesReady && w.grandTotal > 0 : !offerBlocked;
  const doorsAndInstallGoods = w.calcMode === 'doors_and_install';
  const stepCatalog = useMemo(
    () => filterDoorCatalogForOpenings(catalog, w.openings),
    [catalog, w.openings]
  );
  const hasStepCatalog = stepCatalog.length > 0;
  const step2Label = showInstallUi ? 'Замер' : STEPS[1];
  const finishOpeningsStep = () => {
    if (w.cur < w.openings.length - 1) {
      w.setCur(w.cur + 1);
      return;
    }
    if (w.installOnly) go(4);
    else {
      go(3);
      if (!(catalogLoading || hasStepCatalog)) return;
      if (w.splitDoorGroupPick) {
        const pending = pendingDoorGroup(w.openings, w.mainPicks);
        const g = pending ?? activeDoorGroups(w.openings)[0];
        const op = g ? openingsInDoorGroup(w.openings, g)[0] : w.openings[0];
        const target = op?.id;
        if (target != null) {
          w.openDoorPicker(target, { group: g, advanceToStep4: false });
        }
        return;
      }
      const target = w.openings[w.openings.length - 1]?.id ?? w.openings[0]?.id;
      if (target != null) {
        w.openDoorPicker(target, { advanceToStep4: true });
      }
    }
  };
  const catalogLoading = catalogLoad?.status === 'loading';
  const catalogError =
    catalogLoad?.status === 'error' ? catalogLoad.errorMessage ?? 'Не удалось загрузить модели' : null;
  const stageRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLDivElement>(null);
  const [oneWindowFitH, setOneWindowFitH] = useState(0);
  const [calcDeskFlash, setCalcDeskFlash] = useState<string | null>(null);

  const consumeCalcDeskFlash = useCallback(() => {
    const flash = readDoorQuoteClientsFlash();
    if (flash?.tab === 'calc') {
      setCalcDeskFlash(flash.message);
      clearDoorQuoteClientsFlash();
      return;
    }
    setCalcDeskFlash(null);
  }, []);

  useEffect(() => {
    if (!lkContentOnly || !calcPanelVisible) return;
    consumeCalcDeskFlash();
  }, [lkContentOnly, calcPanelVisible, consumeCalcDeskFlash, doorQuotes.quoteId]);

  const oneWindowFitActive =
    context === 'lk' &&
    w.subView !== 'rates' &&
    !w.doorPicker &&
    !w.accessoryPicker &&
    (w.step === 1 || w.step === 2 || w.step === 4);

  useLayoutEffect(() => {
    if (!oneWindowFitActive) {
      setOneWindowFitH(0);
      return;
    }
    if (!calcPanelVisible) {
      return;
    }
    const measureFit = () => {
      const host = rootRef.current;
      if (!host) {
        return;
      }
      if (host.closest('[hidden]')) {
        return;
      }
      if (window.innerWidth < DOOR_CALC_ONE_WINDOW_MIN_VIEWPORT_WIDTH) {
        setOneWindowFitH(0);
        return;
      }
      const prevDom = {
        isFit: host.classList.contains('is-fit'),
        height: host.style.height,
        fit: host.style.getPropertyValue('--fit'),
      };
      host.classList.add('is-fit');
      let h = 0;
      try {
        h = withDoorCalcHostCollapsedForMeasure(host, () => {
          const top = host.getBoundingClientRect().top;
          const reserveBottom = measureDoorCalcReserveBelowHost(host);
          return measureDoorCalcOneWindowFitHeight(top, reserveBottom);
        });
        if (!h) {
          setOneWindowFitH(0);
          return;
        }
        h = correctDoorCalcOneWindowFitHeight(host, h);
      } finally {
        if (prevDom.isFit) host.classList.add('is-fit');
        else host.classList.remove('is-fit');
        host.style.height = prevDom.height;
        if (prevDom.fit) host.style.setProperty('--fit', prevDom.fit);
        else host.style.removeProperty('--fit');
      }
      setOneWindowFitH(h);
    };
    measureFit();
    window.addEventListener('resize', measureFit);
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => measureFit())
        : null;
    const host = rootRef.current;
    if (ro && host) {
      ro.observe(host);
      const page = host.closest('.page');
      if (page) ro.observe(page);
      const bar = host.querySelector('#bar');
      if (bar) ro.observe(bar);
      const footer = host.closest('main')?.parentElement?.querySelector('footer');
      if (footer) ro.observe(footer);
    }
    return () => {
      window.removeEventListener('resize', measureFit);
      ro?.disconnect();
    };
  }, [
    oneWindowFitActive,
    w.step,
    w.openings.length,
    w.calcMode,
    w.installOnly,
    masterViewActive,
    calcPanelVisible,
    calcDeskFlash,
  ]);

  const pickerRow = w.accessoryPicker
    ? w.calcResult.rows.find((r) => r.k === w.accessoryPicker!.rowKey)
    : null;
  const pickerKindLabel =
    pickerRow &&
    (w.priceLabels.find(([k]) => k === pickerRow.pk)?.[1] ?? pickerRow.name);

  const scrollWizardToTop = () => {
    try {
      window.scrollTo(0, 0);
    } catch {
      /* jsdom */
    }
    const scrollEl = (el: HTMLElement | null | undefined) => {
      if (!el) return;
      try {
        if (typeof el.scrollTo === 'function') el.scrollTo(0, 0);
        else el.scrollTop = 0;
      } catch {
        el.scrollTop = 0;
      }
    };
    scrollEl(rootRef.current);
    scrollEl(rootRef.current?.querySelector<HTMLElement>('.wz') ?? null);
    scrollEl(document.documentElement);
    scrollEl(document.body);
  };

  useEffect(() => {
    if (!w.accessoryPicker) return;
    scrollWizardToTop();
  }, [w.accessoryPicker?.rowKey, w.accessoryPicker?.seq?.i]);

  useLayoutEffect(() => {
    if (!w.doorPicker) return;
    scrollWizardToTop();
    const raf = requestAnimationFrame(() => scrollWizardToTop());
    return () => cancelAnimationFrame(raf);
  }, [w.doorPicker?.openingId, w.doorPicker?.advanceToStep4]);

  useEffect(() => {
    if (!w.accessoryPickFocusPk) return;
    const el = document.querySelector<HTMLInputElement>(
      `[data-pr="${w.accessoryPickFocusPk}"]`,
    );
    if (el) {
      try {
        el.scrollIntoView({ block: 'center' });
      } catch {
        /* jsdom */
      }
      el.focus({ preventScroll: true });
    }
    w.setAccessoryPickFocusPk(null);
  }, [w.accessoryPickFocusPk, w.setAccessoryPickFocusPk]);

  useEffect(() => {
    if (!w.accessoryPickFlashKey) return;
    const t = window.setTimeout(() => w.clearAccessoryPickFlash(), 2600);
    return () => window.clearTimeout(t);
  }, [w.accessoryPickFlashKey, w.clearAccessoryPickFlash]);

  useEffect(() => {
    if (!w.accessoryPickNote) return;
    const t = window.setTimeout(() => w.consumeAccessoryPickNote(), 12_000);
    return () => window.clearTimeout(t);
  }, [w.accessoryPickNote, w.consumeAccessoryPickNote]);

  useEffect(() => {
    if (!w.accessoryScrollSpecTop || w.accessoryPicker) return;
    const el = document.getElementById('specTop');
    if (el) {
      try {
        el.scrollIntoView({ block: 'start' });
      } catch {
        /* jsdom */
      }
    }
    w.clearAccessoryScrollSpecTop();
  }, [w.accessoryScrollSpecTop, w.accessoryPicker, w.clearAccessoryScrollSpecTop]);

  useLayoutEffect(() => {
    const tuneFitWizardScroll = (host: HTMLElement, wz: HTMLElement) => {
      host.classList.remove('is-fit-h-low', 'is-fit-h-lower', 'is-fit-h-hide-doors');
      void wz.offsetHeight;
      if (wz.scrollHeight <= wz.clientHeight + 1) return;
      for (const tier of ['is-fit-h-low', 'is-fit-h-lower'] as const) {
        host.classList.add(tier);
        void wz.offsetHeight;
        if (wz.scrollHeight <= wz.clientHeight + 1) return;
      }
      if (wz.classList.contains('wz--1')) {
        host.classList.add('is-fit-h-hide-doors');
        void wz.offsetHeight;
      }
    };

    const fit = () => {
      const fitH = oneWindowFitH;
      const compact =
        !fitH &&
        window.innerWidth > 860 &&
        window.innerHeight < 861 &&
        w.step === 2;
      const compactHost =
        rootRef.current?.closest<HTMLElement>('.door-wizard') ?? rootRef.current;
      compactHost?.classList.toggle('is-compact2', compact);
      if (!fitH) {
        rootRef.current?.classList.remove(
          'is-fit-h-low',
          'is-fit-h-lower',
          'is-fit-h-hide-doors',
        );
      }

      const gridHasInstall = (grid: HTMLElement) =>
        grid.querySelector('.install-card, .inst') != null;

      const FIT_INSTALL_MIN_SCW = 186;

      const capScwToWz = (grid: HTMLElement, wz: HTMLElement, scw: number): number => {
        if (!gridHasInstall(grid)) return scw;
        const gap = parseFloat(getComputedStyle(grid).columnGap) || 16;
        const innerW = grid.clientWidth || wz.clientWidth;
        if (innerW <= 0) return scw;
        const perCol = Math.floor((innerW - gap * 2) / 3);
        return Math.min(scw, Math.max(FIT_INSTALL_MIN_SCW, perCol));
      };

      const layoutStagebox = (b: HTMLElement, scw: number) => {
        const g = b.closest<HTMLElement>('.s2__grid');
        if (g) {
          g.style.setProperty('--scw', `${scw}px`);
          g.style.setProperty('--sch', `${Math.round(scw * (612 / 390))}px`);
        }
        const k = b.clientWidth / 390;
        const st = b.firstElementChild as HTMLElement | null;
        if (st) st.style.transform = `scale(${k})`;
        b.style.height = `${Math.round(612 * k)}px`;
      };

      document.querySelectorAll<HTMLElement>('.door-wizard .stagebox').forEach((b) => {
        const g = b.closest<HTMLElement>('.s2__grid');
        let scw = 400;
        if (g) {
          if (window.innerWidth > 860 || fitH) {
            if (fitH) {
              const wz =
                rootRef.current?.querySelector<HTMLElement>('.wz--2') ??
                rootRef.current?.querySelector<HTMLElement>('.wz');
              const ah = wz?.clientHeight ?? 0;
              const headReserve = window.innerHeight < 800 ? 128 : 50;
              const widthCap = gridHasInstall(g)
                ? Math.round(g.clientWidth * 0.32)
                : Math.round(g.clientWidth * (g.clientWidth < 920 ? 0.37 : 0.38));
              const minScw = gridHasInstall(g) ? FIT_INSTALL_MIN_SCW : 168;
              scw = Math.max(
                minScw,
                Math.min(
                  400,
                  Math.floor((ah - headReserve) * (390 / 612)),
                  widthCap,
                ),
              );
              if (wz) scw = capScwToWz(g, wz, scw);
            } else if (compact) {
              const top = b.getBoundingClientRect().top + window.scrollY;
              scw = Math.round((window.innerHeight - top - 12) * (390 / 612));
              scw = Math.max(300, Math.min(scw, Math.round(g.clientWidth * 0.52)));
            } else {
              scw = Math.max(
                300,
                Math.min(400, Math.round((window.innerHeight - 340) * (390 / 612))),
              );
            }
          }
        }
        layoutStagebox(b, scw);
      });

      const fitHost = rootRef.current;
      if (fitH && fitHost) {
        if (w.step === 2) {
          const wz = fitHost.querySelector<HTMLElement>('.wz--2');
          const grid = fitHost.querySelector<HTMLElement>('.s2__grid');
          if (wz && grid) {
            let scw = parseFloat(grid.style.getPropertyValue('--scw')) || 200;
            const withInstall = gridHasInstall(grid);
            scw = capScwToWz(grid, wz, scw);
            document.querySelectorAll<HTMLElement>('.door-wizard .stagebox').forEach((b) => {
              if (b.closest('.s2__grid') === grid) layoutStagebox(b, scw);
            });
            if (!withInstall) {
              let guard = 0;
              while (wz.scrollHeight > wz.clientHeight + 1 && scw > 140 && guard++ < 80) {
                scw -= 6;
                document.querySelectorAll<HTMLElement>('.door-wizard .stagebox').forEach((b) => {
                  if (b.closest('.s2__grid') === grid) layoutStagebox(b, scw);
                });
                void wz.offsetHeight;
              }
              tuneFitWizardScroll(fitHost, wz);
            }
          }
        } else if (w.step === 1) {
          const wz = fitHost.querySelector<HTMLElement>('.wz--1');
          if (wz) tuneFitWizardScroll(fitHost, wz);
        } else if (w.step === 4) {
          const wz = fitHost.querySelector<HTMLElement>('.wz--4');
          if (wz) void wz.offsetHeight;
        }
      }

      const barEl = rootRef.current?.querySelector<HTMLElement>('#bar .bar');
      const more = moreRef.current;
      if (compact && more && barEl) {
        const r = more.getBoundingClientRect();
        barEl.style.left = `${r.left}px`;
        barEl.style.width = `${r.width}px`;
      } else if (barEl) {
        barEl.style.left = '';
        barEl.style.width = '';
      }
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [w.step, w.cur, w.openings, oneWindowFitH]);

  useEffect(() => {
    if (w.step === 4 && w.variants.length === 0) {
      w.setVariants([w.snap()]);
      w.setVi(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- snapshot once on step 4
  }, [w.step, w.variants.length]);

  const go = (step: number, opts?: { skipSave?: boolean }) => {
    if (step === 4 && !opts?.skipSave) w.saveVariant();
    w.setStep(step);
  };

  const step3AutoPickRef = useRef(false);
  const dismissDoorPicker = () => {
    step3AutoPickRef.current = true;
    w.closeDoorPicker();
  };

  const handleWizardBack = () => {
    if (w.step === 1) return;
    if (w.accessoryPicker) {
      w.closeAccessoryPicker();
      return;
    }
    if (w.doorPicker) {
      dismissDoorPicker();
      return;
    }
    if (w.step === 3 && w.adding) {
      w.setAdding(false);
      w.setVi(w.prevVi);
      w.load(w.variants[w.prevVi]);
      go(4);
      return;
    }
    if (w.step === 2 && w.cur > 0) {
      w.setCur(w.cur - 1);
      return;
    }
    if (w.step === 4 && w.installOnly) {
      w.setCur(w.openings.length - 1);
      go(2);
      return;
    }
    if (w.step === 3) w.setCur(w.openings.length - 1);
    go(w.step - 1);
  };

  const resAsideVisible = !masterViewActive && (showInstallUi || !w.installOnly);

  const wizardBarNext = (() => {
    if (w.accessoryPicker || w.doorPicker || w.step >= 4) return null;
    if (w.step === 1) {
      return {
        label: showInstallUi ? 'Далее: замер' : 'Далее: размеры',
        disabled: false,
        onClick: () => {
          w.setCur(0);
          go(2);
        },
      };
    }
    if (w.step === 2) {
      return {
        label:
          w.cur < w.openings.length - 1
            ? `Далее: проём ${w.cur + 2}`
            : w.installOnly
              ? 'Далее: расчёт'
              : 'Далее: модель',
        disabled: false,
        onClick: finishOpeningsStep,
      };
    }
    return {
      label: w.adding ? 'Добавить к сравнению' : 'Рассчитать',
      disabled: !w.modelsReady,
      onClick: () => {
        if (w.adding) {
          const added = w.snap();
          const prevIdx = w.prevVi;
          w.setVariants((vars) => {
            const next = [...vars];
            next[w.vi] = added;
            return next;
          });
          w.setAdding(false);
          w.setVi(prevIdx);
          const prev = w.variants[prevIdx];
          if (prev) w.load(prev);
          go(4, { skipSave: true });
          return;
        }
        go(4);
      },
    };
  })();

  const step4OneWindow =
    oneWindowFitActive && oneWindowFitH > 0 && w.step === 4 && calcPanelVisible;
  const showLkStep4Head = context === 'lk' && w.step === 4 && !w.accessoryPicker;
  const step4LkMeta = `${w.openings.length} ${plural(w.openings.length, 'проём', 'проёма', 'проёмов')}${
    w.installOnly
      ? ' · замер для установки'
      : w.curModel?.name
        ? ` · ${w.curModel.name}`
        : ''
  }`;

  const step4Head = showLkStep4Head ? (
    <div className="ch-head" data-testid="door-calc-step4-head">
      <div className="ch-title">
        <h2>Двери и проёмы</h2>
        <small>{step4LkMeta}</small>
      </div>
      {ownerResultViews ? (
        <DoorResultViewToggle view={resultView} onChange={setResultView} />
      ) : null}
      {context === 'lk' && doorQuotes.quoteId && !resAsideVisible && !step4OneWindow ? (
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          data-testid="door-new-quote"
          onClick={doorQuotes.startNewQuote}
        >
          Новый расчёт
        </button>
      ) : null}
    </div>
  ) : null;

  const topBar = (
    <>
      {step4Head}
      <div className="wtop">
      {w.step > 1 ? (
        <button
          type="button"
          className="backbtn"
          data-testid="wz-back"
          onClick={handleWizardBack}
        >
          <IcChevronLeft className="i" /> <span>Назад</span>
        </button>
      ) : null}
      <div
        className="wprog"
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={4}
        aria-valuenow={w.step}
        aria-label={`Шаг ${w.step} из 4`}
      >
        {STEPS.map((_, i) => (
          <i
            key={STEPS[i]}
            className={i + 1 < w.step ? 'done' : i + 1 === w.step ? 'on' : ''}
          />
        ))}
      </div>
      {w.accessoryPicker?.seq ? (
        <WizardTopNextButton label="Пропустить" onClick={w.skipAccessoryPicker} testId="acc-skip-top" />
      ) : wizardBarNext ? (
        <WizardTopNextButton
          disabled={wizardBarNext.disabled}
          onClick={wizardBarNext.onClick}
        />
      ) : null}
      {context === 'lk' && lkHubBackFrom && onLkHubBack ? (
        <button
          type="button"
          className="iconbtn"
          aria-label="Закрыть калькулятор"
          onClick={() => {
            clearDoorWizardSession();
            onLkHubBack();
          }}
        >
          <IcX className="i" />
        </button>
      ) : (
        <Link
          href={closeHref}
          className="iconbtn"
          aria-label="Закрыть калькулятор"
          onClick={() => {
            if (context === 'lk') clearDoorWizardSession();
          }}
        >
          <IcX className="i" />
        </Link>
      )}
      </div>
    </>
  );

  const step1 = (
    <section className="scr scr--narrow">
      <span className="eyebrow">Шаг 1 из 4 · {STEPS[0]}</span>
      {lkInstall ? (
        <div className="fld calc-mode" data-testid="door-calc-mode">
          <span className="fld__l">Что считаем?</span>
          <div className="seg seg--full seg--calc-mode" role="group" aria-label="Что считаем?">
            {(
              ['doors_and_install', 'doors_only', 'install_only'] satisfies DoorCalcMode[]
            ).map((mode) => (
              <button
                key={mode}
                type="button"
                className={w.calcMode === mode ? 'is-on' : ''}
                onClick={() => w.setCalcMode(mode)}
              >
                {DOOR_CALC_MODE_LABELS[mode]}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      <h1>Сколько проёмов?</h1>
      <p className="lead">
        {showInstallUi
          ? 'Замер каждого проёма заполним на следующем шаге.'
          : 'Размеры и комплектацию каждого проёма укажем на следующем шаге.'}
      </p>
      <div className="count">
        <button
          type="button"
          className="count__b"
          aria-label="Меньше"
          disabled={w.openings.length < 2}
          onClick={() => w.setOpeningCount(w.openings.length - 1)}
        >
          <IcMinus className="i" />
        </button>
        <div className="count__n">
          <b>{w.openings.length}</b>
          <span>
            {plural(w.openings.length, 'проём', 'проёма', 'проёмов')}
          </span>
        </div>
        <button
          type="button"
          className="count__b"
          aria-label="Больше"
          onClick={() => w.setOpeningCount(Math.min(20, w.openings.length + 1))}
        >
          <IcPlus className="i" />
        </button>
      </div>
      <div className="doors" aria-hidden>
        {Array.from({ length: Math.min(w.openings.length, 12) }, (_, i) => (
          <i key={i} />
        ))}
        {w.openings.length > 12 ? <span>+{w.openings.length - 12}</span> : null}
      </div>
      <div className="quick" role="group" aria-label="Быстрый выбор">
        {[1, 2, 3, 4, 5, 6].map((k) => (
          <button
            key={k}
            type="button"
            data-v={k}
            className={w.openings.length === k ? 'on' : ''}
            onClick={() => w.setOpeningCount(k)}
          >
            {k}
          </button>
        ))}
      </div>
    </section>
  );

  const o = w.openings[w.cur];
  const step2 = o && (
    <section className="scr s2" data-id={o.id}>
      <div className="s2__grid">
        <div className="s2__head">
          <div className="s2__top">
            <MotionEyebrow
              text={`Шаг 2 из 4 · ${step2Label} · проём ${w.cur + 1} из ${w.openings.length}`}
            />
            {w.openings.length > 1 ? (
              <div className="dots">
                {w.openings.map((x, i) => (
                  <button
                    key={x.id}
                    type="button"
                    className={`dot${i === w.cur ? ' on' : ''}${i !== w.cur && x.w && x.h ? ' full' : ''}`}
                    aria-label={`Проём ${i + 1}`}
                    onClick={() => w.setCur(i)}
                  >
                    {i !== w.cur && x.w && x.h ? '✓' : i + 1}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          <label className="room">
            <IcPencil className="i" aria-hidden />
            <input
              value={o.room}
              placeholder={`Проём ${w.cur + 1}: название помещения`}
              aria-label="Название помещения"
              onChange={(e) => w.updateOpening(o.id, { room: e.target.value })}
            />
          </label>
          <div className="seg seg--full">
            {(['inter', 'entry', 'arch'] as const).map((t) => (
              <button
                key={t}
                type="button"
                className={o.type === t ? 'is-on' : ''}
                onClick={() => {
                  const patch: Partial<typeof o> = { type: t, nalF: true, nalB: t !== 'entry' };
                  if (t === 'arch') patch.sill = false;
                  w.updateOpening(o.id, patch);
                }}
              >
                {t === 'inter' ? 'Межкомнатная' : t === 'entry' ? 'Входная' : 'Без двери'}
              </button>
            ))}
          </div>
          {showInstallUi && o.type === 'inter' ? (
            <div className="seg seg--full seg--inter-kind" role="group" aria-label="Вид двери">
                {(['swing', 'double', 'sliding', 'hidden'] as const).map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    className={o.interKind === kind ? 'is-on' : ''}
                    onClick={() => w.updateOpening(o.id, { interKind: kind })}
                  >
                    {DOOR_INTER_KIND_LABELS[kind]}
                  </button>
                ))}
            </div>
          ) : null}
        </div>
        <div className="s2__scene" ref={stageRef}>
          <OpeningScene
            opening={o}
            model={w.curModel}
            hideHingeOnScene={showInstallUi && o.type === 'inter' && o.interKind === 'sliding'}
            hideNalDoborOnScene={
              showInstallUi && o.type === 'inter' && o.interKind === 'hidden'
            }
            hingeCountLabel={
              showInstallUi && o.type === 'inter' && o.interKind === 'double' ? '4 шт' : '2 шт'
            }
            onChange={(p) => w.updateOpening(o.id, p)}
          />
        </div>
        <div className="s2__more" ref={moreRef}>
          <OpeningSideControl
            opening={o}
            showInstallUi={showInstallUi}
            onChange={(p) => w.updateOpening(o.id, p)}
          />
          {showInstallUi ? (
            <OpeningInstallFields opening={o} onChange={(p) => w.updateOpening(o.id, p)} />
          ) : null}
          <div className="sumbox">
            <span className="eyebrow">Состав проёма</span>
            <ul>
              {w.calcResult.per[w.cur]?.lines.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
            <small>
              {o.type === 'arch'
                ? 'Облагораживание без двери: добор, наличники.'
                : o.type === 'entry'
                  ? 'Входная дверь считается в общем заказе: добор, наличники и порог.'
                  : 'Отмечайте нужное прямо на проёме. Ширина полотна уточнится после выбора модели.'}
            </small>
          </div>
          <div className="rowbtns">
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => {
                const copy = {
                  ...o,
                  id: Date.now(),
                  room: o.room,
                  installWorks: [...(o.installWorks ?? [])],
                };
                w.setOpenings((ops) => {
                  const next = [...ops];
                  next.splice(w.cur + 1, 0, copy);
                  return next;
                });
                w.setCur(w.cur + 1);
              }}
            >
              <IcCopy className="i" /> Копировать проём
            </button>
            <button
              type="button"
              className="btn btn--text btn--sm"
              disabled={w.openings.length < 2}
              onClick={() => {
                w.resetCompareVariants();
                w.setOpenings((ops) => ops.filter((x) => x.id !== o.id));
                w.setCur(Math.min(w.cur, w.openings.length - 2));
              }}
            >
              <IcTrash2 className="i" /> Удалить
            </button>
          </div>
        </div>
      </div>
    </section>
  );

  const modelOk = w.modelsReady;
  const taken = w.takenIds();
  useEffect(() => {
    if (w.step !== 3) {
      step3AutoPickRef.current = false;
      return;
    }
    if (step3AutoPickRef.current || w.doorPicker || w.installOnly || modelOk) return;
    if (catalogLoading) return;
    const pending = w.splitDoorGroupPick
      ? pendingDoorGroup(w.openings, w.mainPicks)
      : null;
    const op = pending
      ? openingsInDoorGroup(w.openings, pending)[0]
      : w.openings[0];
    const target = op?.id;
    if (target == null) return;
    step3AutoPickRef.current = true;
    w.openDoorPicker(target, {
      advanceToStep4: false,
      group: pending ?? undefined,
    });
  }, [
    w.step,
    w.doorPicker,
    w.installOnly,
    modelOk,
    hasStepCatalog,
    catalogLoading,
    w.openings,
    w.mainPicks,
    w.splitDoorGroupPick,
    w.openDoorPicker,
  ]);

  const pickerOpening =
    w.doorPicker != null
      ? w.openings.find((o) => o.id === w.doorPicker!.openingId) ?? w.openings[0]
      : null;
  const pickerOpeningIndex =
    pickerOpening != null ? Math.max(0, w.openings.indexOf(pickerOpening)) : 0;

  const step3 = (
    <section className="scr">
      <span className="eyebrow">
        Шаг 3 из 4 · {STEPS[2]}
        {w.adding ? ' · сравнение' : ''}
      </span>
      <h1>
        {w.adding
          ? 'Ещё одна модель'
          : w.splitDoorGroupPick || w.openings.length > 1
            ? 'Двери для объекта'
            : 'Двери по проёмам'}
      </h1>
      <p className="lead">
        {catalogLoading
          ? 'Загружаем каталог моделей вашей компании…'
          : hasStepCatalog
            ? w.adding
              ? 'Проёмы и комплектация те же. Выберите другую модель для сравнения.'
              : doorGroupsWithMultipleOpenings(w.openings).length
                ? 'Одна модель на весь объект, размеры подставятся из замера. Если проёму нужна другая модель, отметьте это у проёма.'
                : 'Проверьте выбор по проёмам. Модель можно сменить или указать вручную.'
            : 'Каталог пока пуст — введите модель и цены вручную.'}
      </p>
      {w.doorFlash ? (
        <div
          className={`flash${w.doorFlash.ok ? '' : ' flash--warn'}`}
          role="status"
          data-testid="door-flash"
        >
          <IcCheck className="i" aria-hidden />
          <span>{w.doorFlash.text}</span>
          <button
            type="button"
            className="iconbtn"
            aria-label="Закрыть"
            onClick={w.clearDoorFlash}
          >
            <IcX className="i" aria-hidden />
          </button>
        </div>
      ) : null}
      {catalogError ? (
        <div className="flash flash--warn" role="alert" data-testid="door-catalog-error">
          <span>{catalogError}</span>
          {catalogLoad?.onRetry ? (
            <button type="button" className="btn btn--ghost btn--sm" onClick={catalogLoad.onRetry}>
              Повторить
            </button>
          ) : null}
        </div>
      ) : null}
      {hasStepCatalog && modelOk && doorGroupsWithMultipleOpenings(w.openings).length ? (
        <div className="dmains">
          {doorGroupsWithMultipleOpenings(w.openings).map((g) => {
            const pick = w.mainPicks[g];
            const model = resolveCatalogModelForGroupPick(pick, stepCatalog, g);
            const hasPick = groupHasPick(pick);
            const useStats = model
              ? doorMainModelUseCount(w.openings, g, model, w.openingPicks)
              : null;
            return (
              <div
                key={g}
                className={`dmain${hasPick ? '' : ' is-empty'}`}
                data-testid="door-main"
                data-g={g}
              >
                <div className="dmain__h">
                  <span className="eyebrow">Модель на весь объект</span>
                  <b>{doorGroupStepTitle(g, w.openings)}</b>
                  <small>{doorGroupStepCount(w.openings, g)}</small>
                </div>
                <div className="dmain__d">
                  {model ? (
                    <>
                      <span className="drow__pic dmain__pic">
                        <DoorModelThumb model={model} />
                      </span>
                      <span className="dmain__t">
                        <b>{model.name}</b>
                        <small>{doorMainModelSubtitle(pick, model)}</small>
                        {useStats ? (
                          <small data-testid="door-main-use">{doorMainUseLine(useStats)}</small>
                        ) : null}
                      </span>
                    </>
                  ) : (
                    <span className="dmain__t dmain__t--no">Модель не выбрана</span>
                  )}
                </div>
                <button
                  type="button"
                  className={`btn ${hasPick ? 'btn--ghost' : 'btn--primary'}`}
                  data-testid="door-main-pick"
                  onClick={() => {
                    const op = openingsInDoorGroup(w.openings, g)[0];
                    if (op) {
                      w.openDoorPicker(op.id, {
                        group: w.splitDoorGroupPick ? g : undefined,
                        advanceToStep4: false,
                      });
                    }
                  }}
                >
                  {hasPick ? 'Заменить модель' : 'Выбрать модель'}
                </button>
              </div>
            );
          })}
        </div>
      ) : null}
      {hasStepCatalog && modelOk ? (
        <>
          {doorGroupsWithMultipleOpenings(w.openings).length ? (
            <h2 className="dlist__h">Проёмы</h2>
          ) : null}
          <div
            className={`dlist${doorGroupsWithMultipleOpenings(w.openings).length ? ' dlist--sub' : ''}`}
            data-testid="door-list"
          >
            {w.openings.map((op, idx) => {
              const g = doorGroupForOpening(op);
              const pick = groupPick(w.mainPicks, g);
              const mainModel = w.splitDoorGroupPick
                ? resolveCatalogModelForGroupPick(pick, stepCatalog, g)
                : w.curModel;
              const multiGroup = doorGroupsWithMultipleOpenings(w.openings).includes(g);
              return (
                <DoorWizardOpeningDoorRow
                  key={op.id}
                  opening={op}
                  index={idx}
                  openings={w.openings}
                  openingPicks={w.openingPicks}
                  mainModel={mainModel}
                  mainPick={pick}
                  resolvedModel={w.modelForOpening(op)}
                  formatRub={w.formatRub}
                  onPickOpening={() =>
                    w.openDoorPicker(op.id, {
                      group: w.splitDoorGroupPick ? g : undefined,
                      forOpeningOnly: multiGroup,
                      advanceToStep4: false,
                    })
                  }
                  onPickOtherToggle={() => w.toggleOpeningOtherModel(op.id)}
                  onChangeOpeningModel={() =>
                    w.openDoorPicker(op.id, {
                      group: w.splitDoorGroupPick ? g : undefined,
                      forOpeningOnly: multiGroup,
                      advanceToStep4: false,
                    })
                  }
                />
              );
            })}
          </div>
        </>
      ) : null}
      {hasStepCatalog && !modelOk && !catalogLoading && !w.splitDoorGroupPick ? (
        <button
          type="button"
          className="btn btn--primary"
          data-testid="door-pick"
          onClick={() => {
            const id = w.openings[0]?.id;
            if (id != null) w.openDoorPicker(id, { advanceToStep4: false });
          }}
        >
          Выбрать дверь
        </button>
      ) : null}
      {!hasStepCatalog ? (
        <div className="mgrid">
          <button
            type="button"
            className={`mcard mcard--own${w.manual.on ? ' is-on' : ''}`}
            onClick={() => w.pickModel('manual')}
          >
            <span className="mcard__pic">
              <DoorMini plus />
            </span>
            <b>Вне каталога</b>
            <small>Своя модель и цены вручную</small>
            {w.manual.on ? (
              <span className="mcard__ok">
                <IcCheck className="i" />
              </span>
            ) : null}
          </button>
        </div>
      ) : null}
      {w.manual.on ? (
        <div className="card manual">
          <h2>Своя модель</h2>
          <div className="g2">
            <label className="f">
              Название модели
              <input
                value={w.manual.name}
                placeholder="Например, Престиж 7"
                onChange={(e) => w.setManual({ ...w.manual, name: e.target.value })}
              />
            </label>
            <label className="f">
              Производитель
              <input
                value={w.manual.maker}
                placeholder="Необязательно"
                onChange={(e) => w.setManual({ ...w.manual, maker: e.target.value })}
              />
            </label>
          </div>
          <p className="note">
            Цены необязательны: без цены позиция считается только по количеству.
          </p>
        </div>
      ) : null}
      {modelOk ? (
        <details className="card pl" open={w.manual.on}>
          <summary>
            <span>
              <b>Цены за штуку</b>
              <small>
                {w.manual.on ? 'Введите вручную' : 'Подставлены из каталога, можно изменить'}
              </small>
            </span>
            <IcChevronRight className="i" aria-hidden />
          </summary>
          <div className="prg">
            {w.priceLabels.map(([key, label]) => (
              <DoorAccessoryPriceField
                key={key}
                pk={key}
                label={label}
                pickName={
                  key === 'blade' ? undefined : w.accessoryPicks[key as Exclude<typeof key, 'blade'>]
                }
                price={w.prices[key]}
                items={w.accessories}
                formatRub={w.formatRub}
                onOpenPicker={() => w.openAccessoryPicker(key)}
                onPriceChange={(v) => w.setPriceKey(key, v)}
              />
            ))}
          </div>
        </details>
      ) : null}
    </section>
  );

  const startCompareVariant = () => {
    w.saveVariant();
    w.setPrevVi(w.vi);
    w.setVi(w.variants.length);
    w.setAdding(true);
    go(3);
    const id = w.openings[0]?.id;
    if (id != null) w.openDoorPicker(id, { advanceToStep4: false });
  };

  const step4 = (
    <DoorCalculatorStep4Result
      w={w}
      context={context}
      oneWindow={step4OneWindow}
      showInstallUi={showInstallUi}
      buyViewActive={buyViewActive}
      crewViewActive={crewViewActive}
      profitViewActive={profitViewActive}
      masterViewActive={masterViewActive}
      resAsideVisible={resAsideVisible}
      canShowPurchaseView={ownerResultViews}
      resultView={resultView}
      setResultView={setResultView}
      doorsAndInstallGoods={doorsAndInstallGoods}
      purchaseCatalogModelId={purchaseCatalogModelId}
      purchaseDraft={purchaseDraft}
      setPurchaseDraft={setPurchaseDraft}
      crewDraft={crewDraft}
      setCrewDraft={setCrewDraft}
      crewLines={crewLines}
      crewRooms={crewRooms}
      profitReadiness={profitReadiness}
      onCopyPurchaseList={() => void copyPurchaseList()}
      onCopyCrewTask={() => void copyCrewTask()}
      doorRatesLoad={doorRatesLoad}
      quoteId={doorQuotes.quoteId}
      onStartNewQuote={doorQuotes.startNewQuote}
      onGoStep={go}
      onAddCompareVariant={startCompareVariant}
      accessoryMissBar={(count, names, onStart) => (
        <AccessoryMissBar count={count} names={names} onStart={onStart} />
      )}
    />
  );


  const step4ClientTotalHint = `Итого для клиента: ${w.formatRub(
    showInstallUi ? w.grandTotal : w.calcTotals.total,
  )}`;

  const nextDisabledStep3 = !w.modelsReady;
  const pickerStepLabel =
    w.step === 2 && showInstallUi ? step2Label : STEPS[w.step - 1] ?? STEPS[3];
  const doorPickerEyebrow = (
    <span className="eyebrow">
      Шаг 3 из 4 · {STEPS[2]}
      {w.adding ? ' · сравнение' : ''}
    </span>
  );
  const doorPickerScreen =
    w.doorPicker && pickerOpening ? (
      <DoorOpeningModelPicker
        opening={pickerOpening}
        openingIndex={pickerOpeningIndex}
        openings={w.openings}
        catalog={stepCatalog}
        catalogLoading={catalogLoading}
        catalogError={catalogError}
        onRetryCatalog={catalogLoad?.onRetry}
        currentModelId={
          w.doorPicker.forOpeningOnly
            ? (w.openingPicks[w.doorPicker.openingId]?.modelId ?? null)
            : w.doorPicker.group && w.splitDoorGroupPick
              ? w.mainPicks[w.doorPicker.group]?.modelId ?? null
              : w.manual.on
                ? null
                : w.modelId
        }
        takenModelIds={taken}
        formatRub={w.formatRub}
        onBack={dismissDoorPicker}
        onPickModel={w.selectDoorFromPicker}
        onPickManual={w.manualDoorFromPicker}
        eyebrow={doorPickerEyebrow}
        pickGroup={w.doorPicker.group}
        pickOpeningId={w.doorPicker.forOpeningOnly ? w.doorPicker.openingId : null}
      />
    ) : null;

  const accessoryPickerScreen =
    w.accessoryPicker && pickerRow && pickerKindLabel ? (
      <DoorAccessoryPicker
        row={pickerRow}
        kindLabel={pickerKindLabel}
        model={w.curModel}
        items={w.accessories}
        allItems={w.accessories}
        query={w.accessoryPicker.query}
        onQueryChange={w.setAccessoryPickerQuery}
        allCatalog={w.accessoryPicker.allCatalog}
        onAllCatalogChange={w.setAccessoryPickerAllCatalog}
        pickName={
          pickerRow.pk === 'blade'
            ? undefined
            : w.accessoryPicks[pickerRow.pk as Exclude<typeof pickerRow.pk, 'blade'>]
        }
        formatRub={w.formatRub}
        onSelect={w.selectAccessoryFromPicker}
        onManual={w.manualAccessoryFromPicker}
        seq={w.accessoryPicker.seq}
        wizardStep={w.step}
        wizardStepLabel={pickerStepLabel}
      />
    ) : null;

  const wizardStepBody = w.accessoryPicker
    ? accessoryPickerScreen
    : w.doorPicker
      ? doorPickerScreen
      : w.step === 1
        ? step1
        : w.step === 2
          ? step2
          : w.step === 3
            ? step3
            : step4;

  const bar = w.accessoryPicker ? (
    w.accessoryPicker.seq ? (
      <WizardBar>
        <button
          type="button"
          className="btn btn--ghost btn--lg bar__back"
          onClick={w.closeAccessoryPicker}
        >
          <IcChevronLeft className="i" /> <span>Назад</span>
        </button>
        <button
          type="button"
          className="btn btn--ghost btn--lg bar__next"
          data-testid="acc-skip"
          onClick={w.skipAccessoryPicker}
        >
          <span>Пропустить</span> <IcChevronRight className="i" />
        </button>
      </WizardBar>
    ) : null
  ) : w.doorPicker ? null : wizardBarNext ? (
      <WizardBar
        hint={
          w.step === 3 && nextDisabledStep3
            ? w.adding
              ? 'Выберите модель для сравнения'
              : 'Выберите модель, чтобы получить расчёт'
            : undefined
        }
      >
        {w.step > 1 ? (
          <button type="button" className="btn btn--ghost btn--lg bar__back" onClick={handleWizardBack}>
            <IcChevronLeft className="i" /> <span>Назад</span>
          </button>
        ) : null}
        <WizardBarNext
          label={wizardBarNext.label}
          disabled={wizardBarNext.disabled}
          onClick={wizardBarNext.onClick}
        />
      </WizardBar>
    ) : buyViewActive ? (
      <WizardBar
        layout="buy"
        hint={
          purchaseTotals.unpricedCount > 0
            ? `без цены: ${purchaseTotals.unpricedCount}`
            : undefined
        }
      >
        <button type="button" className="btn btn--ghost btn--lg bar__back" onClick={handleWizardBack}>
          <IcChevronLeft className="i" /> <span>Назад</span>
        </button>
        <div className="bar__buy-sum" data-testid="door-purchase-bar-summary">
          <strong data-testid="door-purchase-total">
            Закупка итого: {w.formatRub(purchaseTotals.total)}
          </strong>
          <span data-testid="door-purchase-pos-count">
            {purchaseLines.length}{' '}
            {plural(purchaseLines.length, 'позиция', 'позиции', 'позиций')}
          </span>
        </div>
        <button
          type="button"
          className="btn btn--primary btn--lg bar__next bar__buy"
          data-testid="door-purchase-seller-open"
          disabled={purchaseLines.length === 0}
          onClick={() => setPurchaseSellerOpen(true)}
        >
          <IcClipboardList className="i" /> <span>Заявка продавцу</span>
        </button>
        {step4OneWindow && doorQuotes.quoteId ? (
          <button
            type="button"
            className="btn btn--ghost btn--lg bar__next bar__new"
            data-testid="door-new-quote"
            onClick={doorQuotes.startNewQuote}
          >
            <span>Новый расчёт</span>
          </button>
        ) : null}
      </WizardBar>
    ) : crewViewActive ? (
      <WizardBar layout="buy">
        <button type="button" className="btn btn--ghost btn--lg bar__back" onClick={handleWizardBack}>
          <IcChevronLeft className="i" /> <span>Назад</span>
        </button>
        <div className="bar__buy-sum" data-testid="door-crew-bar-summary">
          <strong data-testid="ch-total-crew">
            Монтажникам итого: {w.formatRub(crewTotals.total)}
          </strong>
          <span data-testid="ch-task-state">
            работ: {crewLines.length}
            {crewTaskRefState?.executor ? ` · задание: ${crewTaskRefState.executor}` : ''}
          </span>
        </div>
        <button
          type="button"
          className="btn btn--primary btn--lg bar__next bar__buy"
          data-testid="door-crew-task-open-bar"
          disabled={crewLines.length === 0}
          onClick={() => setCrewTaskOpen(true)}
        >
          <IcHardHat className="i" /> <span>Задание монтажникам</span>
        </button>
        {step4OneWindow && doorQuotes.quoteId ? (
          <button
            type="button"
            className="btn btn--ghost btn--lg bar__next bar__new"
            data-testid="door-new-quote"
            onClick={doorQuotes.startNewQuote}
          >
            <span>Новый расчёт</span>
          </button>
        ) : null}
      </WizardBar>
    ) : (
      <DoorCalculatorStep4QuoteBar
        installOnly={w.installOnly}
        quotesVisible={doorQuotes.quotesVisible}
        attachOrder={doorQuotes.attachOrder}
        offerReady={offerReady}
        offerBlocked={offerBlocked}
        offerHref={w.offerHref}
        saving={doorQuotes.saving}
        saveError={doorQuotes.saveError}
        dialogOpen={doorQuotes.dialogOpen}
        onBack={handleWizardBack}
        onOrderAttachClick={doorQuotes.onOrderAttachClick}
        onQuoteClick={doorQuotes.onQuoteClick}
        onOfferPdfClick={doorQuotes.onOfferPdfClick}
        useClientButton={useClientOfferButton}
        onClientClick={() => setClientOfferOpen(true)}
        usePeerButton={usePeerButton}
        onPeerClick={() => setColleagueOfferOpen(true)}
        oneWindowFit={step4OneWindow}
        clientTotalLabel={step4ClientTotalHint}
        quoteId={doorQuotes.quoteId}
        onStartNewQuote={doorQuotes.startNewQuote}
      />
    );

  const shellClass =
    context === 'lk'
      ? 'door-wizard ctx-lk embedded-in-cabinet'
      : 'door-wizard ctx-site';

  if (context === 'lk' && initialQuoteId && doorQuotes.initialQuoteLoadPending) {
    return (
      <p className="muted" data-testid="door-calc-quote-loading">
        Загрузка…
      </p>
    );
  }

  if (w.subView === 'rates' && context === 'lk') {
  const ratesBody = (
            <DoorOrganizationRates
              items={doorRatesProp ?? []}
              canEdit={doorRatesLoad?.canEdit ?? false}
              onBack={() => w.setSubView('calc')}
              onSaved={(items, canEdit) => {
                doorRatesLoad?.onRatesSaved?.(items, canEdit);
                w.setSubView('calc');
              }}
            />
  );
    if (lkContentOnly) {
      return ratesBody;
    }
    return (
      <div ref={rootRef} className={shellClass} data-testid="door-calculator-wizard">
        <div className="page">
          <div className="page__in">
            <nav className="crumbs" aria-label="Раздел">
              <Link href="/">Кабинет</Link>
              <IcChevronRight className="i" aria-hidden />
              <span>{cabinetSectionTitle}</span>
            </nav>
            {ratesBody}
          </div>
        </div>
      </div>
    );
  }

  const wizardStepPane = (
    <>
      {attachOrder && onDetachAttachOrder ? (
        <DoorOrderAttachBanner order={attachOrder} onCancel={onDetachAttachOrder} />
      ) : null}
      {colleaguePeerLook ? (
        <DoorColleaguePreviewBanner
          from={colleaguePeerLook.from}
          showPrices={colleaguePeerLook.showPrices}
          onClose={() => setColleaguePeerLook(null)}
        />
      ) : null}
      {topBar}
      {lkContentOnly && calcDeskFlash ? (
        <p
          className="flash flash--ok door-calc-desk-flash"
          role="status"
          data-testid="clients-door-quote-flash"
        >
          {calcDeskFlash}
        </p>
      ) : null}
      {context === 'lk' && doorQuotes.loadError ? (
        <div className="flash flash--warn" role="alert" data-testid="door-quote-load-error">
          <IcInfo className="i" aria-hidden />
          <span>{doorQuotes.loadError}</span>
        </div>
      ) : null}
      <div
        className={`wz wz--${w.step}${w.accessoryPicker ? ' wz--ak' : ''}${w.doorPicker ? ' wz--pk' : ''}`}
      >
        {wizardStepBody}
      </div>
    </>
  );

  const wizardDialogs = (
    <>
      {purchaseCopySay ? (
        <p
          className="dw-purchase-copy-toast"
          role="status"
          data-testid="door-purchase-copy-say"
          style={
            purchaseCopyToastBottom != null
              ? ({ bottom: purchaseCopyToastBottom } satisfies CSSProperties)
              : undefined
          }
        >
          {purchaseCopySay}
        </p>
      ) : null}
      <DoorQuoteSaveDialog
        open={doorQuotes.dialogOpen}
        total={w.grandTotal}
        saving={doorQuotes.saving}
        error={doorQuotes.dialogOpen ? doorQuotes.saveError : null}
        onClose={() => doorQuotes.setDialogOpen(false)}
        onSave={
          doorQuotes.attachOrder
            ? doorQuotes.onOrderAttachDialogSave
            : doorQuotes.onQuoteDialogSave
        }
      />
      {useClientOfferButton ? (
        <DoorClientOfferDialog
          open={clientOfferOpen}
          quoteId={doorQuotes.quoteId}
          quoteReady={offerReady}
          total={w.grandTotal}
          quoteTitle={DOOR_QUOTE_TITLE}
          initialWho={resolveDoorQuoteClient(w.obj)}
          baseObj={w.obj}
          buildOffer={buildClientOfferPayload}
          partnerFields={clientOfferPartner}
          persistQuote={doorQuotes.persistClientQuote}
          onClose={() => setClientOfferOpen(false)}
          onCopyLinkSuccess={() => {
            setClientOfferOpen(false);
            setPurchaseCopySay(DOOR_CLIENT_OFFER_COPY_TOAST_TEXT);
          }}
        />
      ) : null}
      {usePeerButton ? (
        <DoorColleagueOfferDialog
          open={colleagueOfferOpen}
          quoteReady={offerReady}
          total={w.grandTotal}
          quoteTitle={DOOR_QUOTE_TITLE}
          buildLinkBody={buildColleagueLinkBodyForDialog}
          persistQuote={doorQuotes.persistColleagueQuote}
          onClose={() => setColleagueOfferOpen(false)}
          onCopyLinkSuccess={() => {
            doorQuotes.markColleagueShared();
            setColleagueOfferOpen(false);
            setPurchaseCopySay(DOOR_COLLEAGUE_COPY_TOAST_TEXT);
          }}
          onPeerLook={(showPrices) => {
            doorQuotes.markColleagueShared();
            setColleaguePeerLook({ from: colleagueFromLabel, showPrices });
            setResultView('client');
            window.scrollTo({ top: 0, behavior: 'auto' });
            document.documentElement.scrollTop = 0;
            document.body.scrollTop = 0;
          }}
        />
      ) : null}
      {buyViewActive ? (
        <DoorPurchaseSellerDialog
          open={purchaseSellerOpen}
          quoteId={doorQuotes.quoteId}
          quoteReady={purchaseQuoteReady}
          quoteTitle={DOOR_QUOTE_TITLE}
          positionCount={purchaseLines.length}
          purchaseLines={purchaseLines}
          offerInput={sellerOfferBase}
          onClose={() => setPurchaseSellerOpen(false)}
          onCopyLinkSuccess={() => {
            setPurchaseSellerOpen(false);
            setPurchaseCopySay(DOOR_PURCHASE_COPY_TOAST_TEXT);
          }}
        />
      ) : null}
      {crewViewActive ? (
        <DoorCrewTaskDialog
          open={crewTaskOpen}
          quoteId={doorQuotes.quoteId}
          quoteReady={purchaseQuoteReady}
          quoteTitle={DOOR_QUOTE_TITLE}
          workCount={crewLines.length}
          crewLines={crewLines}
          offerInput={{
            obj: w.obj,
            rooms: crewRooms,
          }}
          onClose={() => setCrewTaskOpen(false)}
          onTaskCreated={(ref) => {
            setCrewTaskRefState(ref);
            setCrewTaskOpen(false);
          }}
        />
      ) : null}
    </>
  );

  const oneWindowFitOn = oneWindowFitActive && oneWindowFitH > 0;

  const oneWindowFitStyle: CSSProperties | undefined = oneWindowFitOn
    ? ({
        height: oneWindowFitH,
        ['--fit' as string]: `${oneWindowFitH}px`,
      } as CSSProperties)
    : undefined;

  const lkOneWindowFrame = (pane: ReactNode) => (
    <div
      ref={rootRef}
      className={`door-calc-one-window${oneWindowFitOn ? ' is-fit' : ''}`}
      style={oneWindowFitStyle}
      data-step={w.step}
      data-testid="door-calc-one-window"
    >
      <div id="view">{pane}</div>
      <div id="bar">{bar}</div>
    </div>
  );

  if (lkContentOnly) {
    return (
      <>
        {lkOneWindowFrame(wizardStepPane)}
        {wizardDialogs}
      </>
    );
  }

  return (
    <div
      ref={context === 'site' ? rootRef : undefined}
      className={shellClass}
      data-testid="door-calculator-wizard"
    >
      <div className="page">
        <div className="page__in">
          {context === 'site' ? (
            <nav className="crumbs" aria-label="Хлебные крошки">
              <Link href="/calculators">Калькулятор</Link>
              <IcChevronRight className="i" aria-hidden />
              <Link href="/calculators">Отдельный расчёт</Link>
              <IcChevronRight className="i" aria-hidden />
              <span>Двери и проёмы</span>
            </nav>
          ) : (
            <nav className="crumbs" aria-label="Раздел">
              <Link href="/">Кабинет</Link>
              <IcChevronRight className="i" aria-hidden />
              <span>{cabinetSectionTitle}</span>
            </nav>
          )}
          {calcDesk ? (
            <div className="or-tabs" role="tablist" aria-label={cabinetSectionTitle}>
              <button
                type="button"
                role="tab"
                aria-selected={calcDesk.tab === 'calc'}
                className={`or-tab${calcDesk.tab === 'calc' ? ' is-on' : ''}`}
                data-testid="ch-tab-calc"
                onClick={() => calcDesk.onTabChange('calc')}
              >
                Калькулятор
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={calcDesk.tab === 'journal'}
                className={`or-tab${calcDesk.tab === 'journal' ? ' is-on' : ''}`}
                data-testid="ch-tab-journal"
                onClick={() => calcDesk.onTabChange('journal')}
              >
                Мои расчёты · {calcDesk.journalCount}
              </button>
            </div>
          ) : null}
          {showJournal ? (
            <DoorCalculatorMineJournal
              active
              reloadToken={calcDesk!.journalReloadToken}
              initialFilter={calcDesk!.journalFilter}
              onJournalCount={calcDesk!.onJournalCount}
              onOpenQuote={calcDesk!.onOpenQuote}
            />
          ) : context === 'lk' ? (
            lkOneWindowFrame(wizardStepPane)
          ) : (
            wizardStepPane
          )}
        </div>
      </div>
      <div id="bar">{showJournal || context === 'lk' ? null : bar}</div>
      {wizardDialogs}
    </div>
  );
}

function MotionEyebrow({ text }: { text: string }) {
  return <span className="eyebrow">{text}</span>;
}

function AccessoryMissBar({
  count,
  names,
  onStart,
}: {
  count: number;
  names: string[];
  onStart: () => void;
}) {
  return (
    <div className="miss" data-testid="acc-miss">
      <IcInfo className="i" aria-hidden />
      <span className="miss__t">
        <b>
          Не подобрано: {count}{' '}
          {plural(count, 'позиция', 'позиции', 'позиций')}
        </b>
        <small>{names.join(', ')}</small>
      </span>
      <button
        type="button"
        className="btn btn--primary btn--sm"
        data-testid="acc-seq"
        onClick={onStart}
      >
        Подобрать
      </button>
    </div>
  );
}

function WizardBarNext({
  label,
  onClick,
  disabled,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className="btn btn--primary btn--lg bar__next"
      data-testid="door-wizard-bar-next"
      disabled={disabled}
      onClick={onClick}
    >
      <span>{label}</span>
      <IcChevronRight className="i" />
    </button>
  );
}

function WizardTopNextButton({
  label = 'Далее',
  onClick,
  disabled,
  testId = 'wz-next-top',
}: {
  label?: string;
  onClick: () => void;
  disabled?: boolean;
  testId?: string;
}) {
  return (
    <button
      type="button"
      className="backbtn nextbtn"
      data-testid={testId}
      disabled={disabled}
      onClick={onClick}
    >
      <span>{label}</span> <IcChevronRight className="i" />
    </button>
  );
}

function OpeningSideControl({
  opening,
  showInstallUi,
  onChange,
}: {
  opening: import('@/lib/doorCalculator').DoorOpening;
  showInstallUi: boolean;
  onChange: (p: Partial<import('@/lib/doorCalculator').DoorOpening>) => void;
}) {
  if (opening.type === 'arch') return null;
  const slidingInstall =
    showInstallUi && opening.type === 'inter' && opening.interKind === 'sliding';
  const label = slidingInstall ? 'Сдвиг полотна' : 'Петли';
  return (
    <div className="fld" data-testid="door-opening-side">
      <span className="fld__l">{label}</span>
      <div className="seg seg--full" role="group" aria-label={label}>
        {(['left', 'right'] as const).map((side) => (
          <button
            key={side}
            type="button"
            className={opening.side === side ? 'is-on' : ''}
            onClick={() => onChange({ side })}
          >
            {slidingInstall
              ? side === 'left'
                ? 'Влево'
                : 'Вправо'
              : side === 'left'
                ? 'Слева'
                : 'Справа'}
          </button>
        ))}
      </div>
    </div>
  );
}

function OpeningInstallFields({
  opening,
  onChange,
}: {
  opening: import('@/lib/doorCalculator').DoorOpening;
  onChange: (p: Partial<import('@/lib/doorCalculator').DoorOpening>) => void;
}) {
  const surcharge = openingHeightInstallSurchargePct(opening.h);
  const workOptions = installWorksForOpening(opening.type);
  const toggleWork = (work: DoorInstallWork) => {
    const set = new Set(opening.installWorks ?? []);
    if (set.has(work)) set.delete(work);
    else set.add(work);
    onChange({ installWorks: [...set] });
  };

  return (
    <div className="card install-card inst" data-testid="door-opening-install">
      <span className="eyebrow">Для установки</span>
      {showInstallOpening(opening) ? (
        <div className="fld">
          <span className="fld__l">Открывание</span>
          <div className="seg seg--full" role="group" aria-label="Открывание">
            {(['normal', 'reverse'] as const).map((v) => (
              <button
                key={v}
                type="button"
                className={opening.installOpening === v ? 'is-on' : ''}
                onClick={() => onChange({ installOpening: v })}
              >
                {v === 'normal' ? 'Обычная' : 'Реверс'}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      {opening.type === 'inter' && opening.interKind === 'hidden' ? (
        <div className="fld">
          <span className="fld__l">Куда открывается</span>
          <div className="seg seg--full" role="group" aria-label="Куда открывается">
            {(['toward', 'away'] as const).map((v) => (
              <button
                key={v}
                type="button"
                className={opening.hiddenSwing === v ? 'is-on' : ''}
                onClick={() => onChange({ hiddenSwing: v })}
              >
                {v === 'toward' ? 'На себя' : 'От себя'}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      {opening.type === 'inter' && opening.interKind === 'double' ? (
        <>
          <div className="g2">
            <label className="f">
              Левое полотно, мм
              <input
                type="number"
                inputMode="numeric"
                value={opening.leftLeafMm}
                placeholder="600"
                onChange={(e) => onChange({ leftLeafMm: e.target.value })}
              />
            </label>
            <label className="f">
              Правое полотно, мм
              <input
                type="number"
                inputMode="numeric"
                value={opening.rightLeafMm}
                placeholder="600"
                onChange={(e) => onChange({ rightLeafMm: e.target.value })}
              />
            </label>
          </div>
          <div className="fld">
            <span className="fld__l">Главное полотно</span>
            <div className="seg seg--full" role="group" aria-label="Главное полотно">
              {(['left', 'right'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  className={opening.mainLeaf === v ? 'is-on' : ''}
                  onClick={() => onChange({ mainLeaf: v })}
                >
                  {v === 'left' ? 'Левое' : 'Правое'}
                </button>
              ))}
            </div>
          </div>
          <label className="chk">
            <input
              type="checkbox"
              checked={opening.withQuarter}
              onChange={(e) => onChange({ withQuarter: e.target.checked })}
            />
            <span>С четвертью</span>
          </label>
        </>
      ) : null}
      <div className="fld">
        <span className="fld__l">Пол</span>
        <div className="seg seg--full" role="group" aria-label="Пол">
          {(['finish', 'screed'] as const).map((v) => (
            <button
              key={v}
              type="button"
              className={opening.floorType === v ? 'is-on' : ''}
              onClick={() => onChange({ floorType: v })}
            >
              {v === 'finish' ? 'Чистовой' : 'Стяжка'}
            </button>
          ))}
        </div>
      </div>
      <div className="fld">
        <span className="fld__l">Работы по проёму</span>
        <div className="install-works" role="group" aria-label="Работы по проёму">
          {workOptions.map((work) => {
            const on = (opening.installWorks ?? []).includes(work);
            return (
              <button
                key={work}
                type="button"
                className={`work-pick${on ? ' is-on' : ''}`}
                aria-pressed={on}
                onClick={() => toggleWork(work)}
              >
                <span className="work-pick__i" aria-hidden>
                  <IcCheck className="i" />
                  <IcPlus className="i" />
                </span>
                <span className="work-pick__t">{DOOR_INSTALL_WORK_LABELS[work]}</span>
              </button>
            );
          })}
        </div>
      </div>
      {surcharge != null ? (
        <p className="flash flash--warn" role="status">
          Проём выше 2070 мм (полотно выше 2000): к установке добавится надбавка {surcharge} %.
        </p>
      ) : null}
      <label className="f">
        Заметка
        <textarea
          rows={2}
          value={opening.note}
          placeholder="Например: стена из газоблока, проводка слева"
          onChange={(e) => onChange({ note: e.target.value })}
        />
      </label>
    </div>
  );
}

function OpeningScene({
  opening,
  model,
  hideHingeOnScene = false,
  hideNalDoborOnScene = false,
  hingeCountLabel = '2 шт',
  onChange,
}: {
  opening: import('@/lib/doorCalculator').DoorOpening;
  model: import('@/lib/doorCalculator').DoorCatalogModel | null;
  hideHingeOnScene?: boolean;
  hideNalDoborOnScene?: boolean;
  hingeCountLabel?: string;
  onChange: (p: Partial<import('@/lib/doorCalculator').DoorOpening>) => void;
}) {
  const entry = opening.type === 'entry';
  const arch = opening.type === 'arch';
  const left = opening.side === 'left';
  const chip = (
    key: 'nalF' | 'nalB' | 'hinge' | 'handle' | 'lock' | 'zav' | 'sill',
    label: string,
    sub: string,
    on: boolean,
    style: CSSProperties
  ) => (
    <label className={`chip${on ? ' on' : ''}`} style={style}>
      <input
        type="checkbox"
        checked={on}
        onChange={(e) => onChange({ [key]: e.target.checked })}
      />
      <span className="chip__i">
        <IcCheck className="i" aria-hidden />
        <IcPlus className="i" aria-hidden />
      </span>
      <span className="chip__t">
        {label}
        {sub ? <small>{sub}</small> : null}
      </span>
    </label>
  );

  const L = 'left:124px;';
  const R = 'right:38px;';
  const hs = left ? L : R;
  const os2 = left ? 'right:78px;' : 'left:164px;';

  return (
    <div className="stagebox">
      <div className="stage">
        <MotionWrap>
          <DoorSceneSvg opening={opening} model={model} />
        </MotionWrap>
        {!hideNalDoborOnScene
          ? chip('nalF', 'Наличник', 'лицевой', opening.nalF, {
              position: 'absolute',
              ...css(L, 'top:112px'),
            })
          : null}
        {!hideNalDoborOnScene
          ? chip('nalB', 'Наличник', 'обратный', opening.nalB, {
              position: 'absolute',
              ...css(R, 'top:112px'),
            })
          : null}
        {!entry && !arch && !hideHingeOnScene
          ? chip('hinge', 'Петли', hingeCountLabel, opening.hinge, {
              position: 'absolute',
              ...css(left ? 'left:138px;' : 'right:52px;', 'top:166px'),
            })
          : null}
        {!entry && !arch
          ? chip('handle', 'Ручка', '', opening.handle, {
              position: 'absolute',
              ...css(os2, 'top:280px'),
            })
          : null}
        {!entry && !arch
          ? chip('lock', 'Замок', '', opening.lock, {
              position: 'absolute',
              ...css(os2, 'top:324px'),
            })
          : null}
        {!entry && !arch
          ? chip('zav', 'Завёртка', '', opening.zav, {
              position: 'absolute',
              ...css(os2, 'top:368px'),
            })
          : null}
        {!hideNalDoborOnScene ? (
        <label
          className={`chip${dobEff(opening) ? ' on' : ''}`}
          style={{
            position: 'absolute',
            ...css(hs, `top:${entry || arch ? 300 : 416}px`),
          }}
        >
          <input
            type="checkbox"
            checked={dobEff(opening)}
            onChange={(e) => onChange({ dobor: e.target.checked, depth: opening.depth })}
          />
          <span className="chip__i">
            <IcCheck className="i" aria-hidden />
            <IcPlus className="i" aria-hidden />
          </span>
          <span className="chip__t">
            Добор
            <small>{depthNote(opening)}</small>
          </span>
        </label>
        ) : null}
        {!arch
          ? chip('sill', 'Порог', '', opening.sill, {
              position: 'absolute',
              left: '238px',
              transform: 'translateX(-50%)',
              top: '468px',
            })
          : null}
        <label className="hin hin--w">
          <span>Ширина, мм</span>
          <input
            type="number"
            inputMode="numeric"
            value={opening.w}
            placeholder="900"
            onChange={(e) => onChange({ w: e.target.value })}
          />
        </label>
        <label className="hin hin--h">
          <span>Высота</span>
          <input
            type="number"
            inputMode="numeric"
            value={opening.h}
            placeholder="2050"
            onChange={(e) => onChange({ h: e.target.value })}
          />
        </label>
        <label className="hin hin--d">
          <span>Глубина стены, мм</span>
          <input
            type="number"
            inputMode="numeric"
            value={opening.depth}
            placeholder="250"
            onChange={(e) => onChange({ depth: e.target.value, dobor: null })}
          />
        </label>
      </div>
    </div>
  );
}

function css(...parts: string[]) {
  const out: CSSProperties = {};
  parts.forEach((p) => {
    p.split(';').forEach((pair) => {
      const [k, v] = pair.split(':').map((s) => s.trim());
      if (k && v) (out as Record<string, string>)[k] = v;
    });
  });
  return out;
}

function MotionWrap({ children }: { children: ReactNode }) {
  return <div className="sv">{children}</div>;
}
