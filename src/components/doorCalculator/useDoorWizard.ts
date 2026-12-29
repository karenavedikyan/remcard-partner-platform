'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import {
  MAX_COMPARE_VARIANTS,
  PRICE_LABELS,
  accessoriesCatalogSignature,
  applyAccessoryRowNames,
  buildAccessoryDefaults,
  calcDoors,
  calcRowPriceKeysSignature,
  compareVariants,
  mergeAccessoryDefaults,
  newOpening,
  priceOfRow,
  totals,
  type DoorAccessoryCatalogItem,
  type DoorAccessoryPicks,
  type DoorCatalogModel,
  type DoorCalcMode,
  type DoorOpening,
  type DoorPrices,
  type ModelVariantSnapshot,
  type PriceKey,
  normalizeDoorOpening,
  doorRatesByCode,
  buildDoorServiceRows,
  doorServicesTotals,
  applyRatesToOverrides,
  openingMeasureGaps,
  buildHeightSurchargeDetail,
  serviceRowBaseSum,
  bumpCustomLineUidFromSaved,
  doorServiceUnitPrice,
  type DoorRateItem,
  type DoorCustomServiceLine,
  type DoorServiceAddons,
  type DoorServiceAdjMode,
  type DoorServicePriceOverrides,
} from '@/lib/doorCalculator';
import {
  accessoryKindHasCatalog,
  itemsForPriceKey,
  type DoorAccessoryKind,
} from '@/lib/doorCalculator/door-accessories';
import type { AccessoryPickerSeq } from '@/components/doorCalculator/DoorAccessoryPicker';
import { buildOfferPayload, encodeOfferPayload } from '@/lib/doorCalculator/offer';
import {
  readDoorWizardSession,
  writeDoorWizardSession,
  type DoorWizardSessionPayload,
} from '@/lib/doorCalculator/wizardSession';
import { filterDoorCatalogForOpenings } from '@/lib/doorCalculator/partner-door-models';

let uid = 0;
let customLineUid = 0;

const defaultServiceAddons = (): DoorServiceAddons => ({
  measure: false,
  trip: false,
  lift: false,
  liftFloors: 1,
});

function bumpUidFromOpenings(ops: DoorOpening[]) {
  for (const o of ops) {
    if (o.id > uid) uid = o.id;
  }
}

export type WizardObj = { client: string; phone: string; address: string };

type DoorWizardOptions = {
  persist?: boolean;
  catalogSettled?: boolean;
  accessories?: DoorAccessoryCatalogItem[];
  accessoriesSettled?: boolean;
  doorRates?: DoorRateItem[];
  doorRatesSettled?: boolean;
  doorRatesStatus?: 'loading' | 'ready' | 'error';
  doorRatesErrorMessage?: string;
};

function initialFromSession(): DoorWizardSessionPayload | null {
  if (typeof window === 'undefined') return null;
  return readDoorWizardSession();
}

export function useDoorWizard(
  catalog: DoorCatalogModel[],
  options?: DoorWizardOptions,
) {
  const accessories = options?.accessories ?? [];
  const saved = options?.persist ? initialFromSession() : null;
  if (saved?.openings?.length) bumpUidFromOpenings(saved.openings);
  if (saved?.services?.customLines?.length) {
    customLineUid = Math.max(
      customLineUid,
      bumpCustomLineUidFromSaved(saved.services.customLines.map((c) => c.id)),
    );
  }

  const [openings, setOpenings] = useState<DoorOpening[]>(() => {
    if (saved?.openings?.length) {
      return saved.openings.map(normalizeDoorOpening);
    }
    return [newOpening(++uid)];
  });
  const [calcMode, setCalcMode] = useState<DoorCalcMode>(() => saved?.calcMode ?? 'doors_only');
  const [step, setStep] = useState(() => saved?.step ?? 1);
  const [cur, setCur] = useState(() => saved?.cur ?? 0);
  const [modelId, setModelId] = useState<string | null>(() => saved?.modelId ?? null);
  const [catalogColor, setCatalogColor] = useState<string | null>(() => saved?.catalogColor ?? null);
  const [doorPicker, setDoorPicker] = useState<{
    openingId: number;
    advanceToStep4: boolean;
  } | null>(null);
  const [manual, setManual] = useState(() => saved?.manual ?? { on: false, name: '', maker: '' });
  const [prices, setPrices] = useState<DoorPrices>(() => saved?.prices ?? {});
  const [pricesFor, setPricesFor] = useState<string | null>(() => saved?.pricesFor ?? null);
  const [accessoryPicks, setAccessoryPicks] = useState<DoorAccessoryPicks>(
    () => saved?.accessoryPicks ?? {},
  );
  const accessoryCatalogSigRef = useRef('');
  const calcRowSigRef = useRef('');
  const accessoryTouchedRef = useRef(new Set<Exclude<PriceKey, 'blade'>>());
  const accessoryPicksRef = useRef(accessoryPicks);
  accessoryPicksRef.current = accessoryPicks;
  const variantLoadMergeRef = useRef(false);
  const skipAccessoryInitOnceRef = useRef(
    Boolean(
      saved?.pricesFor &&
        (saved.prices?.blade != null || Object.keys(saved.accessoryPicks ?? {}).length > 0),
    ),
  );
  const [disc, setDisc] = useState(() => saved?.disc ?? '');
  const [share, setShare] = useState(() => saved?.share ?? true);
  const [obj, setObj] = useState<WizardObj>(() => saved?.obj ?? { client: '', phone: '', address: '' });
  const [variants, setVariants] = useState<ModelVariantSnapshot[]>(() => saved?.variants ?? []);
  const [vi, setVi] = useState(() => saved?.vi ?? 0);
  const [adding, setAdding] = useState(false);
  const [prevVi, setPrevVi] = useState(0);
  const [cmpOpen, setCmpOpen] = useState(
    typeof window !== 'undefined' ? window.innerWidth > 860 : true
  );
  const [subView, setSubView] = useState<'calc' | 'rates'>('calc');
  const savedSvc = saved?.services;
  const [svcAddons, setSvcAddons] = useState<DoorServiceAddons>(
    () => savedSvc?.addons ?? defaultServiceAddons(),
  );
  const [svcCustom, setSvcCustom] = useState<DoorCustomServiceLine[]>(
    () => savedSvc?.customLines ?? [],
  );
  const [svcOverrides, setSvcOverrides] = useState<DoorServicePriceOverrides>(
    () => savedSvc?.priceOverrides ?? {},
  );
  const svcTouchedRef = useRef(new Set<string>(savedSvc?.priceTouched ?? []));
  const [svcAdjMode, setSvcAdjMode] = useState<DoorServiceAdjMode>(
    () => savedSvc?.adjMode ?? 'discount',
  );
  const [svcAdjPct, setSvcAdjPct] = useState(() => savedSvc?.adjPct ?? '');
  const [svcAdjShowSeparate, setSvcAdjShowSeparate] = useState(
    () => savedSvc?.adjShowSeparate ?? true,
  );
  const [accessoryPicker, setAccessoryPicker] = useState<{
    rowKey: string;
    query: string;
    allCatalog: boolean;
    seq: AccessoryPickerSeq | null;
  } | null>(null);
  const accessoryPickerRef = useRef(accessoryPicker);
  accessoryPickerRef.current = accessoryPicker;
  const [accessoryPickNote, setAccessoryPickNote] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [accessoryPickFlashKey, setAccessoryPickFlashKey] = useState<string | null>(null);
  const [accessoryPickFocusPk, setAccessoryPickFocusPk] = useState<PriceKey | null>(null);
  const [accessoryScrollSpecTop, setAccessoryScrollSpecTop] = useState(false);

  const curModel = useMemo((): DoorCatalogModel | null => {
    if (manual.on) {
      return {
        id: 'manual',
        manual: true,
        name: manual.name || 'Модель вне каталога',
        maker: manual.maker || 'Производитель не указан',
        price: 0,
        blades: null,
      };
    }
    const base = catalog.find((x) => x.id === modelId) ?? null;
    if (!base) return null;
    if (catalogColor) return { ...base, color: catalogColor };
    return base;
  }, [manual, modelId, catalog, catalogColor]);

  const catalogSettled = options?.catalogSettled ?? true;
  const accessoriesSettled = options?.accessoriesSettled ?? true;
  const doorRates = options?.doorRates ?? [];
  const doorRatesSettled = options?.doorRatesSettled ?? true;
  const doorRatesStatus = options?.doorRatesStatus ?? 'ready';
  const doorRatesErrorMessage = options?.doorRatesErrorMessage;
  const doorRatesReady =
    doorRatesSettled && doorRatesStatus === 'ready' && doorRates.length > 0;

  const doorsAndInstallGoods = calcMode === 'doors_and_install';
  const installIncluded = calcMode !== 'doors_only';

  const calcResult = useMemo(
    () =>
      calcDoors(openings, curModel, share, doorsAndInstallGoods, calcMode !== 'install_only'),
    [openings, curModel, share, doorsAndInstallGoods, calcMode],
  );

  const calcRowSig = useMemo(
    () => calcRowPriceKeysSignature(calcResult.rows),
    [calcResult.rows],
  );

  useEffect(() => {
    if (!curModel && !manual.on && modelId) {
      return;
    }
    if (!catalogSettled || !accessoriesSettled) return;
    const modelKey = curModel ? curModel.id : 'none';
    const accSig = accessories.length ? accessoriesCatalogSignature(accessories) : 'empty';
    if (skipAccessoryInitOnceRef.current && pricesFor === modelKey) {
      skipAccessoryInitOnceRef.current = false;
      accessoryCatalogSigRef.current = accSig;
      calcRowSigRef.current = calcRowSig;
      return;
    }
    const modelChanged = pricesFor !== modelKey;
    const accessoriesChanged = accessoryCatalogSigRef.current !== accSig;
    const rowsChanged = calcRowSigRef.current !== calcRowSig;
    const variantLoadMerge = variantLoadMergeRef.current;
    if (!modelChanged && !accessoriesChanged && !rowsChanged && !variantLoadMerge) {
      return;
    }

    const built = buildAccessoryDefaults(curModel, accessories, calcResult.rows, openings);
    if (modelChanged) {
      accessoryTouchedRef.current = new Set();
      setPricesFor(modelKey);
      setPrices(built.prices);
      setAccessoryPicks(built.picks);
      accessoryPicksRef.current = built.picks;
    } else {
      setPrices((prevPrices) => {
        const merged = mergeAccessoryDefaults(
          prevPrices,
          accessoryPicksRef.current,
          built,
          calcResult.rows,
          accessoryTouchedRef.current,
        );
        accessoryPicksRef.current = merged.picks;
        setAccessoryPicks(merged.picks);
        return merged.prices;
      });
    }
    accessoryCatalogSigRef.current = accSig;
    calcRowSigRef.current = calcRowSig;
    variantLoadMergeRef.current = false;
  }, [
    curModel,
    pricesFor,
    manual.on,
    modelId,
    catalogSettled,
    accessoriesSettled,
    accessories,
    calcResult.rows,
    calcRowSig,
    openings,
  ]);

  useEffect(() => {
    if (!catalogSettled) return;

    const allowedIds = new Set(
      filterDoorCatalogForOpenings(catalog, openings).map((m) => m.id),
    );
    const catalogHas = (id: string) => catalog.some((m) => m.id === id);

    if (modelId && !manual.on && catalogHas(modelId) && !allowedIds.has(modelId)) {
      setModelId(null);
      setPrices({});
      setPricesFor(null);
      setAccessoryPicks({});
    }

    setVariants((prev) => {
      const keepVariant = (v: ModelVariantSnapshot) => {
        if (v.manual.on) return true;
        if (!v.modelId) return false;
        if (!catalogHas(v.modelId)) return true;
        return allowedIds.has(v.modelId);
      };
      const next = prev.filter(keepVariant);
      if (next.length !== prev.length) {
        setVi((i) => (next.length ? Math.min(i, next.length - 1) : 0));
      }
      return next.length === prev.length ? prev : next;
    });
  }, [catalog, openings, catalogSettled, modelId, manual.on]);

  useEffect(() => {
    if (!options?.persist) return;
    writeDoorWizardSession({
      v: 1,
      openings,
      step,
      cur,
      modelId,
      catalogColor,
      manual,
      prices,
      pricesFor,
      accessoryPicks,
      disc,
      share,
      obj,
      variants,
      vi,
      calcMode,
      services: installIncluded
        ? {
            addons: svcAddons,
            customLines: svcCustom,
            priceOverrides: svcOverrides,
            priceTouched: [...svcTouchedRef.current],
            adjMode: svcAdjMode,
            adjPct: svcAdjPct,
            adjShowSeparate: svcAdjShowSeparate,
          }
        : undefined,
    });
  }, [
    options?.persist,
    openings,
    step,
    cur,
    modelId,
    catalogColor,
    manual,
    prices,
    pricesFor,
    accessoryPicks,
    disc,
    share,
    obj,
    variants,
    vi,
    calcMode,
    installIncluded,
    svcAddons,
    svcCustom,
    svcOverrides,
    svcAdjMode,
    svcAdjPct,
    svcAdjShowSeparate,
  ]);

  useEffect(() => {
    if (calcMode !== 'install_only' || step !== 3) return;
    setStep(4);
  }, [calcMode, step]);

  const displayRows = useMemo(
    () => applyAccessoryRowNames(calcResult.rows, accessoryPicks),
    [calcResult.rows, accessoryPicks],
  );

  const catalogHasAccessories = accessories.length > 0;

  const missedAccessoryRowKeys = useMemo(() => {
    if (!catalogHasAccessories) return [];
    return calcResult.rows
      .filter((r) => {
        if (r.pk === 'blade' || r.pk === 'entry' || r.pk === 'coupe') return false;
        if (!accessoryKindHasCatalog(r.pk as DoorAccessoryKind, accessories)) {
          return false;
        }
        const pk = r.pk as Exclude<PriceKey, 'blade'>;
        if (accessoryPicks[pk]) return false;
        return priceOfRow(prices, r.pk) == null;
      })
      .map((r) => r.k);
  }, [calcResult.rows, accessories, accessoryPicks, prices, catalogHasAccessories]);

  const calcTotals = useMemo(
    () => totals(displayRows, prices, disc),
    [displayRows, prices, disc],
  );

  const ratesMap = useMemo(() => doorRatesByCode(doorRates), [doorRates]);

  const serviceRows = useMemo(() => {
    if (!installIncluded || !doorRatesReady) return [];
    return buildDoorServiceRows(openings, ratesMap, svcAddons, svcCustom);
  }, [installIncluded, doorRatesReady, openings, ratesMap, svcAddons, svcCustom]);

  useEffect(() => {
    if (!installIncluded || !doorRatesSettled || !doorRates.length) return;
    setSvcOverrides((prev) =>
      applyRatesToOverrides(serviceRows, ratesMap, prev, svcTouchedRef.current),
    );
  }, [doorRates, doorRatesSettled, installIncluded, ratesMap, serviceRows]);

  const svcTotals = useMemo(() => {
    if (!installIncluded) {
      return { sum: 0, none: 0, adjPct: 0, adjAmount: 0, total: 0 };
    }
    return doorServicesTotals(
      serviceRows,
      openings,
      ratesMap,
      svcOverrides,
      svcAdjMode,
      svcAdjPct,
      svcAdjShowSeparate,
    );
  }, [
    installIncluded,
    serviceRows,
    openings,
    ratesMap,
    svcOverrides,
    svcAdjMode,
    svcAdjPct,
    svcAdjShowSeparate,
  ]);

  const measureGaps = useMemo(
    () => (installIncluded ? openingMeasureGaps(openings) : []),
    [installIncluded, openings],
  );

  const goodsTotalForGrand = calcMode === 'install_only' ? 0 : calcTotals.total;
  const goodsNoneForGrand = calcMode === 'install_only' ? 0 : calcTotals.none;
  const grandTotal = goodsTotalForGrand + svcTotals.total;
  const grandNone = goodsNoneForGrand + svcTotals.none;

  const snap = useCallback((): ModelVariantSnapshot => {
    const bl: Record<number, string> = {};
    openings.forEach((o) => {
      bl[o.id] = o.blade;
    });
    return {
      modelId,
      manual: { ...manual },
      prices: { ...prices },
      pricesFor,
      accessoryPicks: { ...accessoryPicks },
      bl,
      catalogColor: catalogColor ?? null,
    };
  }, [openings, modelId, manual, prices, pricesFor, accessoryPicks, catalogColor]);

  const load = useCallback((v: ModelVariantSnapshot) => {
    const touched = new Set<Exclude<PriceKey, 'blade'>>();
    for (const [k, val] of Object.entries(v.prices)) {
      if (val === '') touched.add(k as Exclude<PriceKey, 'blade'>);
    }
    for (const k of Object.keys(v.accessoryPicks ?? {})) {
      touched.add(k as Exclude<PriceKey, 'blade'>);
    }
    accessoryTouchedRef.current = touched;
    variantLoadMergeRef.current = true;
    setModelId(v.modelId);
    setManual({ ...v.manual });
    setPrices({ ...v.prices });
    setPricesFor(v.pricesFor);
    const picks = { ...(v.accessoryPicks ?? {}) };
    accessoryPicksRef.current = picks;
    setAccessoryPicks(picks);
    setOpenings((ops) =>
      ops.map((o) => ({ ...o, blade: v.bl[o.id] || '' }))
    );
    setCatalogColor(v.catalogColor ?? null);
  }, []);

  const saveVariant = useCallback(() => {
    setVariants((vars) => {
      const next = [...vars];
      next[vi] = snap();
      return next;
    });
  }, [snap, vi]);

  const compareRows = useMemo(() => {
    if (variants.length < 2) return [];
    const filled = variants.map((v, i) => (i === vi ? snap() : v));
    return compareVariants(
      openings,
      filled,
      catalog,
      disc,
      share,
      accessories,
      doorsAndInstallGoods,
    );
  }, [variants, openings, catalog, disc, share, accessories, vi, snap, doorsAndInstallGoods]);

  const offerHref = useMemo(() => {
    const payload = buildOfferPayload(
      openings,
      curModel,
      prices,
      disc,
      share,
      obj,
      accessoryPicks,
      doorsAndInstallGoods,
      calcMode === 'install_only',
      doorRates,
      installIncluded && doorRatesReady
        ? {
            addons: svcAddons,
            customLines: svcCustom,
            overrides: svcOverrides,
            adjMode: svcAdjMode,
            adjPct: svcAdjPct,
            adjShowSeparate: svcAdjShowSeparate,
          }
        : null,
    );
    return `/doors-calculator/offer#${encodeOfferPayload(payload)}`;
  }, [
    openings,
    curModel,
    prices,
    disc,
    share,
    obj,
    accessoryPicks,
    doorsAndInstallGoods,
    calcMode,
    doorRates,
    installIncluded,
    svcAddons,
    svcCustom,
    svcOverrides,
    svcAdjMode,
    svcAdjPct,
    svcAdjShowSeparate,
    doorRatesReady,
  ]);

  const setPriceKey = useCallback((pk: PriceKey, value: number | '') => {
    if (pk !== 'blade' && pk !== 'entry') {
      accessoryTouchedRef.current.add(pk as Exclude<PriceKey, 'blade' | 'entry'>);
    }
    setPrices((prev) => ({ ...prev, [pk]: value }));
  }, []);

  const pickAccessory = useCallback((pk: PriceKey, item: DoorAccessoryCatalogItem) => {
    if (pk === 'blade' || pk === 'entry') return;
    accessoryTouchedRef.current.add(pk as Exclude<PriceKey, 'blade'>);
    setAccessoryPicks((prev) => {
      const next = { ...prev, [pk]: item.name };
      accessoryPicksRef.current = next;
      return next;
    });
    setPrices((prev) => ({ ...prev, [pk]: item.price }));
  }, []);

  const openAccessoryPicker = useCallback(
    (rowKey: string, seq?: AccessoryPickerSeq | null) => {
      const row = calcResult.rows.find((r) => r.k === rowKey);
      if (
        !row ||
        row.pk === 'blade' ||
        row.pk === 'entry' ||
        row.pk === 'coupe' ||
        !catalogHasAccessories
      )
        return;
      const own = itemsForPriceKey(row.pk as PriceKey, accessories, curModel);
      setAccessoryPicker({
        rowKey,
        query: '',
        allCatalog: !own.length,
        seq: seq ?? null,
      });
    },
    [calcResult.rows, accessories, curModel, catalogHasAccessories],
  );

  const closeAccessoryPicker = useCallback(() => {
    setAccessoryPicker(null);
  }, []);

  const setAccessoryPickerQuery = useCallback((query: string) => {
    setAccessoryPicker((prev) => (prev ? { ...prev, query } : prev));
  }, []);

  const setAccessoryPickerAllCatalog = useCallback((allCatalog: boolean) => {
    setAccessoryPicker((prev) => (prev ? { ...prev, allCatalog } : prev));
  }, []);

  const advanceAccessoryPicker = useCallback(
    (done: boolean) => {
      const ak = accessoryPickerRef.current;
      if (!ak) return;
      const row = calcResult.rows.find((r) => r.k === ak.rowKey);
      if (ak.seq) {
        const picked = done ? ak.seq.picked + 1 : ak.seq.picked;
        const nextI = ak.seq.i + 1;
        if (nextI < ak.seq.keys.length) {
          const nextKey = ak.seq.keys[nextI]!;
          const nextRow = calcResult.rows.find((r) => r.k === nextKey);
          const own = nextRow
            ? itemsForPriceKey(nextRow.pk as PriceKey, accessories, curModel)
            : [];
          setAccessoryPicker({
            rowKey: nextKey,
            query: '',
            allCatalog: !own.length,
            seq: { ...ak.seq, i: nextI, picked },
          });
          return;
        }
        if (picked > 0) {
          setAccessoryPickNote({
            ok: true,
            text: `Подобрано: ${picked} из ${ak.seq.keys.length}`,
          });
        }
        setAccessoryScrollSpecTop(true);
      } else if (row && done) {
        setAccessoryPickFlashKey(row.k);
      }
      setAccessoryPicker(null);
    },
    [calcResult.rows, accessories, curModel],
  );

  const selectAccessoryFromPicker = useCallback(
    (item: DoorAccessoryCatalogItem) => {
      const ak = accessoryPickerRef.current;
      if (!ak) return;
      const row = calcResult.rows.find((r) => r.k === ak.rowKey);
      if (row && row.pk !== 'blade' && row.pk !== 'entry') {
        flushSync(() => pickAccessory(row.pk, item));
      }
      advanceAccessoryPicker(true);
    },
    [calcResult.rows, pickAccessory, advanceAccessoryPicker],
  );

  const manualAccessoryFromPicker = useCallback(() => {
    const ak = accessoryPickerRef.current;
    if (!ak || ak.seq) return;
    const row = calcResult.rows.find((r) => r.k === ak.rowKey);
    if (!row || row.pk === 'blade' || row.pk === 'entry') return;
    const pk = row.pk as Exclude<PriceKey, 'blade' | 'entry'>;
    accessoryTouchedRef.current.add(pk);
    setAccessoryPicks((prev) => {
      const next = { ...prev, [pk]: '' };
      accessoryPicksRef.current = next;
      return next;
    });
    setPrices((prev) => {
      const next = { ...prev };
      delete next[pk];
      return next;
    });
    if (!ak.seq) setAccessoryPickFlashKey(row.k);
    setAccessoryPickFocusPk(row.pk);
    setAccessoryPicker(null);
  }, [calcResult.rows]);

  const skipAccessoryPicker = useCallback(() => {
    advanceAccessoryPicker(false);
  }, [advanceAccessoryPicker]);

  const startAccessoryPickSequence = useCallback(() => {
    const keys = missedAccessoryRowKeys;
    if (!keys.length) return;
    openAccessoryPicker(keys[0]!, { keys, i: 0, picked: 0 });
  }, [missedAccessoryRowKeys, openAccessoryPicker]);

  const consumeAccessoryPickNote = useCallback(() => {
    setAccessoryPickNote(null);
  }, []);

  const clearAccessoryPickFlash = useCallback(() => {
    setAccessoryPickFlashKey(null);
  }, []);

  const clearAccessoryScrollSpecTop = useCallback(() => {
    setAccessoryScrollSpecTop(false);
  }, []);

  const resetCompareVariants = useCallback(() => {
    setVariants([]);
    setVi(0);
  }, []);

  const setOpeningCount = (n: number) => {
    resetCompareVariants();
    setOpenings((ops) => {
      const next = [...ops];
      while (next.length < n) next.push(newOpening(++uid));
      while (next.length > n) next.pop();
      return next;
    });
  };

  const setCalcModeSafe = (mode: DoorCalcMode) => {
    resetCompareVariants();
    setCalcMode(mode);
    if (mode === 'install_only' && step === 3) setStep(4);
  };

  const updateOpening = (id: number, patch: Partial<DoorOpening>) => {
    setOpenings((ops) => ops.map((o) => (o.id === id ? { ...o, ...patch } : o)));
  };

  const pickModel = (pick: 'manual' | string, color?: string) => {
    if (pick === 'manual') {
      setManual({ on: true, name: '', maker: '' });
      setModelId(null);
      setCatalogColor(null);
    } else {
      setManual({ on: false, name: '', maker: '' });
      setModelId(pick);
      setCatalogColor(color?.trim() ? color : null);
    }
    setOpenings((ops) => ops.map((o) => ({ ...o, blade: '' })));
    setPrices({});
    setPricesFor(null);
    setAccessoryPicks({});
    accessoryPicksRef.current = {};
    accessoryTouchedRef.current = new Set();
    accessoryCatalogSigRef.current = '';
    calcRowSigRef.current = '';
  };

  const takenIds = () =>
    variants
      .filter((v, i) => i !== vi && !v.manual.on && v.modelId)
      .map((v) => v.modelId as string);

  const openDoorPicker = (openingId: number, opts?: { advanceToStep4?: boolean }) => {
    setDoorPicker({ openingId, advanceToStep4: opts?.advanceToStep4 ?? false });
  };

  const closeDoorPicker = () => setDoorPicker(null);

  const selectDoorFromPicker = (modelIdPick: string, color: string) => {
    const advance = doorPicker?.advanceToStep4 ?? false;
    pickModel(modelIdPick, color);
    setDoorPicker(null);
    if (advance) setStep(4);
  };

  const manualDoorFromPicker = () => {
    const advance = doorPicker?.advanceToStep4 ?? false;
    pickModel('manual');
    setDoorPicker(null);
    if (advance) setStep(4);
  };

  const formatRub = (n: number) =>
    `${Math.round(n).toLocaleString('ru-RU')} ₽`;

  const sumCell = (r: (typeof calcResult.rows)[0]) => {
    const p = r.billable === false ? null : priceOfRow(prices, r.pk);
    return p == null ? 'нет цены' : formatRub(p * r.q);
  };

  const setSvcPrice = useCallback((rowId: string, value: number | '') => {
    svcTouchedRef.current.add(rowId);
    setSvcOverrides((prev) => ({ ...prev, [rowId]: value }));
  }, []);

  const addSvcAddon = useCallback((key: 'measure' | 'trip' | 'lift') => {
    setSvcAddons((prev) => ({
      ...prev,
      [key]: true,
      liftFloors: key === 'lift' ? Math.max(1, prev.liftFloors) : prev.liftFloors,
    }));
  }, []);

  const removeSvcRow = useCallback((rowId: string) => {
    if (rowId === 'measure' || rowId === 'trip' || rowId === 'lift') {
      setSvcAddons((prev) => ({
        ...prev,
        measure: rowId === 'measure' ? false : prev.measure,
        trip: rowId === 'trip' ? false : prev.trip,
        lift: rowId === 'lift' ? false : prev.lift,
      }));
      svcTouchedRef.current.delete(rowId);
      setSvcOverrides((prev) => {
        const next = { ...prev };
        delete next[rowId];
        return next;
      });
      return;
    }
    if (rowId.startsWith('custom:')) {
      const id = rowId.slice('custom:'.length);
      setSvcCustom((rows) => rows.filter((r) => r.id !== id));
      svcTouchedRef.current.delete(rowId);
      setSvcOverrides((prev) => {
        const next = { ...prev };
        delete next[rowId];
        return next;
      });
    }
  }, []);

  const addCustomSvcLine = useCallback(() => {
    const id = `c${++customLineUid}`;
    setSvcCustom((rows) => [...rows, { id, name: '', qty: 1 }]);
  }, []);

  const updateCustomSvcLine = useCallback(
    (id: string, patch: Partial<DoorCustomServiceLine>) => {
      setSvcCustom((rows) => rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    },
    [],
  );

  const setLiftFloors = useCallback((floors: number) => {
    setSvcAddons((prev) => ({ ...prev, liftFloors: Math.max(1, floors) }));
  }, []);

  const serviceSumLabel = useCallback(
    (rowId: string) => {
      const row = serviceRows.find((r) => r.id === rowId);
      if (!row) return '—';
      const sum = serviceRowBaseSum(row, openings, ratesMap, svcOverrides);
      return sum == null ? 'нет цены' : formatRub(sum);
    },
    [serviceRows, openings, ratesMap, svcOverrides, formatRub],
  );

  const serviceUnitLabel = useCallback(
    (rowId: string) => {
      const row = serviceRows.find((r) => r.id === rowId);
      if (!row) return '—';
      if (row.kind === 'height_surcharge') return row.priceHint ?? '—';
      const p = doorServiceUnitPrice(row, ratesMap, svcOverrides);
      return p == null ? 'нет цены' : formatRub(p);
    },
    [serviceRows, ratesMap, svcOverrides, formatRub],
  );

  const heightSurchargeDetail = useMemo(
    () => buildHeightSurchargeDetail(openings),
    [openings],
  );

  const buildSessionSnapshot = useCallback((): DoorWizardSessionPayload => {
    return {
      v: 1,
      openings,
      step,
      cur,
      modelId,
      manual,
      prices,
      pricesFor,
      accessoryPicks,
      disc,
      share,
      obj,
      variants,
      vi,
      calcMode,
      services: installIncluded
        ? {
            addons: svcAddons,
            customLines: svcCustom,
            priceOverrides: svcOverrides,
            priceTouched: [...svcTouchedRef.current],
            adjMode: svcAdjMode,
            adjPct: svcAdjPct,
            adjShowSeparate: svcAdjShowSeparate,
          }
        : undefined,
    };
  }, [
    openings,
    step,
    cur,
    modelId,
    manual,
    prices,
    pricesFor,
    accessoryPicks,
    disc,
    share,
    obj,
    variants,
    vi,
    calcMode,
    installIncluded,
    svcAddons,
    svcCustom,
    svcOverrides,
    svcAdjMode,
    svcAdjPct,
    svcAdjShowSeparate,
  ]);

  const applySessionSnapshot = useCallback((payload: DoorWizardSessionPayload) => {
    if (payload.openings?.length) bumpUidFromOpenings(payload.openings);
    if (payload.services?.customLines?.length) {
      customLineUid = Math.max(
        customLineUid,
        bumpCustomLineUidFromSaved(payload.services.customLines.map((c) => c.id)),
      );
    }
    accessoryTouchedRef.current = new Set();
    svcTouchedRef.current = new Set(payload.services?.priceTouched ?? []);
    accessoryCatalogSigRef.current = '';
    calcRowSigRef.current = '';
    skipAccessoryInitOnceRef.current = Boolean(
      payload.pricesFor &&
        (payload.prices?.blade != null || Object.keys(payload.accessoryPicks ?? {}).length > 0),
    );
    variantLoadMergeRef.current = false;
    setOpenings(payload.openings.map(normalizeDoorOpening));
    setCalcMode(payload.calcMode ?? 'doors_only');
    setStep(payload.step);
    setCur(payload.cur);
    setModelId(payload.modelId);
    setManual({ ...payload.manual });
    setPrices({ ...payload.prices });
    setPricesFor(payload.pricesFor ?? null);
    const picks = { ...(payload.accessoryPicks ?? {}) };
    accessoryPicksRef.current = picks;
    setAccessoryPicks(picks);
    setDisc(payload.disc ?? '');
    setShare(payload.share ?? true);
    setObj({ ...payload.obj });
    setVariants(payload.variants ?? []);
    setVi(payload.vi ?? 0);
    setAdding(false);
    setAccessoryPicker(null);
    const svc = payload.services;
    setSvcAddons(svc?.addons ?? defaultServiceAddons());
    setSvcCustom(svc?.customLines ?? []);
    setSvcOverrides(svc?.priceOverrides ?? {});
    setSvcAdjMode(svc?.adjMode ?? 'discount');
    setSvcAdjPct(svc?.adjPct ?? '');
    setSvcAdjShowSeparate(svc?.adjShowSeparate ?? true);
  }, []);

  const resetWizard = useCallback(() => {
    uid = 0;
    customLineUid = 0;
    accessoryTouchedRef.current = new Set();
    svcTouchedRef.current = new Set();
    accessoryCatalogSigRef.current = '';
    calcRowSigRef.current = '';
    skipAccessoryInitOnceRef.current = false;
    variantLoadMergeRef.current = false;
    setOpenings([newOpening(++uid)]);
    setCalcMode('doors_only');
    setStep(1);
    setCur(0);
    setModelId(null);
    setManual({ on: false, name: '', maker: '' });
    setPrices({});
    setPricesFor(null);
    setAccessoryPicks({});
    accessoryPicksRef.current = {};
    setDisc('');
    setShare(true);
    setObj({ client: '', phone: '', address: '' });
    setVariants([]);
    setVi(0);
    setAdding(false);
    setAccessoryPicker(null);
    setDoorPicker(null);
    setCatalogColor(null);
    setSvcAddons(defaultServiceAddons());
    setSvcCustom([]);
    setSvcOverrides({});
    setSvcAdjMode('discount');
    setSvcAdjPct('');
    setSvcAdjShowSeparate(true);
    setSubView('calc');
  }, []);

  return {
    openings,
    setOpenings,
    step,
    setStep,
    cur,
    setCur,
    modelId,
    manual,
    setManual,
    prices,
    setPrices,
    setPriceKey,
    disc,
    setDisc,
    share,
    setShare,
    obj,
    setObj,
    variants,
    setVariants,
    vi,
    setVi,
    adding,
    setAdding,
    prevVi,
    setPrevVi,
    cmpOpen,
    setCmpOpen,
    curModel,
    catalog,
    calcResult,
    displayRows,
    accessoryPicks,
    pickAccessory,
    accessories,
    catalogHasAccessories,
    missedAccessoryRowKeys,
    accessoryPicker,
    openAccessoryPicker,
    closeAccessoryPicker,
    setAccessoryPickerQuery,
    setAccessoryPickerAllCatalog,
    selectAccessoryFromPicker,
    manualAccessoryFromPicker,
    skipAccessoryPicker,
    startAccessoryPickSequence,
    accessoryPickNote,
    consumeAccessoryPickNote,
    accessoryPickFlashKey,
    clearAccessoryPickFlash,
    accessoryPickFocusPk,
    setAccessoryPickFocusPk,
    accessoryScrollSpecTop,
    clearAccessoryScrollSpecTop,
    calcTotals,
    compareRows,
    offerHref,
    setOpeningCount,
    updateOpening,
    pickModel,
    catalogColor,
    doorPicker,
    openDoorPicker,
    closeDoorPicker,
    selectDoorFromPicker,
    manualDoorFromPicker,
    snap,
    load,
    saveVariant,
    takenIds,
    formatRub,
    sumCell,
    maxVariants: MAX_COMPARE_VARIANTS,
    priceLabels: PRICE_LABELS,
    hasCatalog: catalog.length > 0,
    resetCompareVariants,
    calcMode,
    setCalcMode: setCalcModeSafe,
    installIncluded,
    installOnly: calcMode === 'install_only',
    subView,
    setSubView,
    doorRates,
    serviceRows,
    svcTotals,
    svcAddons,
    svcCustom,
    svcAdjMode,
    setSvcAdjMode,
    svcAdjPct,
    setSvcAdjPct,
    svcAdjShowSeparate,
    setSvcAdjShowSeparate,
    svcOverrides,
    setSvcPrice,
    addSvcAddon,
    removeSvcRow,
    addCustomSvcLine,
    updateCustomSvcLine,
    setLiftFloors,
    measureGaps,
    grandTotal,
    grandNone,
    serviceSumLabel,
    serviceUnitLabel,
    heightSurchargeDetail,
    doorRatesReady,
    doorRatesLoading: installIncluded && doorRatesStatus === 'loading',
    doorRatesError:
      installIncluded && doorRatesStatus === 'error'
        ? doorRatesErrorMessage ?? 'Не удалось загрузить расценки'
        : null,
    buildSessionSnapshot,
    applySessionSnapshot,
    resetWizard,
  };
}

export type DoorWizardState = ReturnType<typeof useDoorWizard>;