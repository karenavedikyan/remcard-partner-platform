'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
} from '@/lib/doorCalculator';
import { buildOfferPayload, encodeOfferPayload } from '@/lib/doorCalculator/offer';
import {
  readDoorWizardSession,
  writeDoorWizardSession,
  type DoorWizardSessionPayload,
} from '@/lib/doorCalculator/wizardSession';
import { filterDoorCatalogForOpenings } from '@/lib/doorCalculator/partner-door-models';

let uid = 0;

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
    return catalog.find((x) => x.id === modelId) ?? null;
  }, [manual, modelId, catalog]);

  const catalogSettled = options?.catalogSettled ?? true;
  const accessoriesSettled = options?.accessoriesSettled ?? true;

  const doorsAndInstallGoods = calcMode === 'doors_and_install';

  const calcResult = useMemo(
    () => calcDoors(openings, curModel, share, doorsAndInstallGoods),
    [openings, curModel, share, doorsAndInstallGoods],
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

    const built = buildAccessoryDefaults(curModel, accessories, calcResult.rows);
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
    });
  }, [
    options?.persist,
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
  ]);

  useEffect(() => {
    if (calcMode !== 'install_only' || step !== 3) return;
    setStep(4);
  }, [calcMode, step]);

  const displayRows = useMemo(
    () => applyAccessoryRowNames(calcResult.rows, accessoryPicks),
    [calcResult.rows, accessoryPicks],
  );

  const calcTotals = useMemo(
    () => totals(displayRows, prices, disc),
    [displayRows, prices, disc],
  );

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
    };
  }, [openings, modelId, manual, prices, pricesFor, accessoryPicks]);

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
    );
    return `/doors-calculator/offer#${encodeOfferPayload(payload)}`;
  }, [openings, curModel, prices, disc, share, obj, accessoryPicks, doorsAndInstallGoods]);

  const setPriceKey = useCallback((pk: PriceKey, value: number | '') => {
    if (pk !== 'blade') {
      accessoryTouchedRef.current.add(pk as Exclude<PriceKey, 'blade'>);
    }
    setPrices((prev) => ({ ...prev, [pk]: value }));
  }, []);

  const pickAccessory = useCallback((pk: PriceKey, item: DoorAccessoryCatalogItem) => {
    if (pk === 'blade') return;
    accessoryTouchedRef.current.add(pk as Exclude<PriceKey, 'blade'>);
    setAccessoryPicks((prev) => {
      const next = { ...prev, [pk]: item.name };
      accessoryPicksRef.current = next;
      return next;
    });
    setPrices((prev) => ({ ...prev, [pk]: item.price }));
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

  const pickModel = (pick: 'manual' | string) => {
    if (pick === 'manual') {
      setManual({ on: true, name: '', maker: '' });
      setModelId(null);
    } else {
      setManual({ on: false, name: '', maker: '' });
      setModelId(pick);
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

  const formatRub = (n: number) =>
    `${Math.round(n).toLocaleString('ru-RU')} ₽`;

  const sumCell = (r: (typeof calcResult.rows)[0]) => {
    const p = priceOfRow(prices, r.pk);
    return p == null ? 'нет цены' : formatRub(p * r.q);
  };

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
    calcTotals,
    compareRows,
    offerHref,
    setOpeningCount,
    updateOpening,
    pickModel,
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
    installIncluded: calcMode !== 'doors_only',
    installOnly: calcMode === 'install_only',
  };
}

export type DoorWizardState = ReturnType<typeof useDoorWizard>;