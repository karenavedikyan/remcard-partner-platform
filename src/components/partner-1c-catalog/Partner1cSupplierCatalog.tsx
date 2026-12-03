"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  addSupplierListing,
  addSupplierListingsByCategory,
  batchAddSupplierListings,
  fetchSupplierCatalog,
  removeSupplierListing,
} from "@/lib/partner-catalog-suppliers/api";
import { BATCH_LIMIT, DEFAULT_MARKUP_PCT } from "@/lib/partner-catalog-suppliers/constants";
import { parseSupplierApiError } from "@/lib/partner-catalog-suppliers/errors";
import {
  conditionsRows,
  filterCatalogModels,
  sectionChipsFromModels,
  supplierCategoryDisplayLabel,
  supplierContactRows,
} from "@/lib/partner-catalog-suppliers/presentation";
import { catalogTilesByAddState } from "@/lib/partner-catalog-suppliers/stats";
import type {
  PartnerSupplierListItemWire,
  SupplierCatalogModelWire,
  SupplierPriceMode,
  SupplierStockMode,
} from "@/lib/partner-catalog-suppliers/types";
import { resolveCatalogMediaUrl } from "@/lib/partner-1c-catalog/catalog-media-url";
import { plural, rub } from "@/lib/partner-1c-catalog/text";
import { Partner1cSupplierAddDialog } from "./Partner1cSupplierAddDialog";
import { PcIconFactory } from "./Partner1cIcons";

type Props = {
  supplierOrganizationId: string;
  onBack: () => void;
};

/** Thumbnail for supplier catalog rows: absolute media URL + neutral placeholder on load error. */
export function SupplierCatalogModelThumb({ photoUrl }: { photoUrl?: string | null }) {
  const src = resolveCatalogMediaUrl(photoUrl);
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    setBroken(false);
  }, [src]);

  if (!src || broken) {
    return <span className="pc-thumb pc-thumb--none" aria-hidden data-testid="pc-sup-thumb-none" />;
  }

  return (
    <Image
      className="pc-thumb"
      src={src}
      alt=""
      width={48}
      height={48}
      unoptimized
      data-testid="pc-sup-thumb"
      onError={() => setBroken(true)}
    />
  );
}

export function Partner1cSupplierCatalog({ supplierOrganizationId, onBack }: Props) {
  const [section, setSection] = useState("");
  const [freshOnly, setFreshOnly] = useState(false);
  const [allModels, setAllModels] = useState<SupplierCatalogModelWire[]>([]);
  const [supplier, setSupplier] = useState<PartnerSupplierListItemWire | null>(null);
  const [picked, setPicked] = useState<Set<string>>(() => new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialogModels, setDialogModels] = useState<SupplierCatalogModelWire[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [categoryNotice, setCategoryNotice] = useState<string | null>(null);
  const [categoryRemaining, setCategoryRemaining] = useState(0);
  const [sectionAddPending, setSectionAddPending] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchSupplierCatalog(supplierOrganizationId);
      setAllModels(data.models);
      setSupplier(data.supplier);
      setPicked((prev) => {
        const ids = new Set(data.models.map((m) => m.modelId));
        return new Set([...prev].filter((id) => ids.has(id)));
      });
    } catch (e) {
      setError(parseSupplierApiError(e));
    } finally {
      setLoading(false);
    }
  }, [supplierOrganizationId]);

  useEffect(() => {
    void load();
  }, [load]);

  const models = useMemo(
    () => filterCatalogModels(allModels, { section: section || undefined, freshOnly }),
    [allModels, section, freshOnly],
  );

  const tiles = useMemo(() => catalogTilesByAddState(allModels), [allModels]);
  const chips = useMemo(() => sectionChipsFromModels(allModels, section), [allModels, section]);
  const free = models.filter((m) => m.addState === "free");
  const pickedFree = free.filter((m) => picked.has(m.modelId));
  const conditions = conditionsRows(supplier?.conditions);

  const togglePick = (id: string) => {
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    if (!free.length) return;
    const allOn = free.every((m) => picked.has(m.modelId));
    setPicked(allOn ? new Set() : new Set(free.map((m) => m.modelId)));
  };

  const runAdd = async (
    modelIds: string[],
    mode: SupplierPriceMode,
    markupPercent: number,
    stockMode: SupplierStockMode,
  ) => {
    if (!modelIds.length) return;
    setError(null);
    try {
      if (modelIds.length === 1) {
        await addSupplierListing({
          supplierOrganizationId,
          supplierModelId: modelIds[0]!,
          priceMode: mode,
          markupPercent,
          stockMode,
        });
      } else if (modelIds.length > BATCH_LIMIT) {
        setError(`Можно добавить не больше ${BATCH_LIMIT} моделей за раз`);
        return;
      } else {
        await batchAddSupplierListings({
          supplierOrganizationId,
          supplierModelIds: modelIds,
          priceMode: mode,
          markupPercent,
          stockMode,
        });
      }
      setDialogOpen(false);
      setPicked(new Set());
      await load();
    } catch (e) {
      setError(parseSupplierApiError(e));
    }
  };

  const addSection = async (
    mode: SupplierPriceMode,
    markupPercent: number,
    stockMode: SupplierStockMode,
  ) => {
    if (!section) return;
    setError(null);
    setCategoryNotice(null);
    try {
      const res = await addSupplierListingsByCategory({
        supplierOrganizationId,
        catalogSection: section,
        priceMode: mode,
        markupPercent,
        stockMode,
      });
      setCategoryNotice(`Добавлено ${res.created}, осталось ${res.remaining}`);
      setCategoryRemaining(res.remaining);
      await load();
    } catch (e) {
      setError(parseSupplierApiError(e));
    }
  };

  const openAddDialog = (rows: SupplierCatalogModelWire[]) => {
    if (!rows.length) return;
    setDialogModels(rows);
    setDialogOpen(true);
  };

  const removeRow = async (row: SupplierCatalogModelWire) => {
    if (!row.listingId) return;
    setError(null);
    try {
      await removeSupplierListing(row.listingId);
      await load();
    } catch (e) {
      setError(parseSupplierApiError(e));
    }
  };

  return (
    <div className="stack pc-section" data-testid="pc-supplier-view">
      <button type="button" className="linkbtn pc-back" data-testid="pc-sup-back" onClick={onBack}>
        ← Ко всем поставщикам
      </button>

      <section className="panel stack pc-supplier-head">
        <div className="pc-sup-h">
          <span className="pc-sup-ico" aria-hidden>
            <PcIconFactory width={22} height={22} />
          </span>
          <div>
            <h2>{supplier?.name ?? "Поставщик"}</h2>
            <small>{supplier?.supplierRoleLabel ?? ""}</small>
          </div>
        </div>
        {supplier?.description ? <p className="muted">{supplier.description}</p> : null}
        {supplier ? (
          (() => {
            const contacts = supplierContactRows(supplier);
            if (!contacts.length && !conditions.length) return null;
            return (
              <dl className="pc-dl" data-testid="pc-sup-card-public">
                {contacts.map((c) => (
                  <div key={c.key}>
                    <dt>{c.key}</dt>
                    <dd>{c.value}</dd>
                  </div>
                ))}
                {conditions.map((c) => (
                  <div key={c.key}>
                    <dt>{c.key}</dt>
                    <dd>{c.value}</dd>
                  </div>
                ))}
              </dl>
            );
          })()
        ) : null}
        {supplier?.approvedCategories?.length ? (
          <div className="row pc-sup-cats">
            {supplier.approvedCategories.map((c) => (
              <span className="pill" key={c}>
                {supplierCategoryDisplayLabel(c)}
              </span>
            ))}
          </div>
        ) : null}
      </section>

      {error ? (
        <p className="notice accent" role="alert">
          {error}
        </p>
      ) : null}

      <div className="stats pc-stats pc-stats--4">
        {tiles.map((t) => (
          <div className="stat" key={t.id}>
            <span className="small">{t.label}</span>
            <strong>{t.value}</strong>
            <small>{t.note}</small>
          </div>
        ))}
      </div>

      <div className="pc-quick" role="group" aria-label="Раздел каталога поставщика" data-testid="pc-sup-sections">
        {chips.map((chip) => (
          <button
            key={chip.id || "all"}
            type="button"
            className={chip.selected ? "selected" : ""}
            aria-pressed={Boolean(chip.selected)}
            onClick={() => setSection(chip.id)}
          >
            {chip.label}
            <em>{chip.count}</em>
          </button>
        ))}
        <button
          type="button"
          className={freshOnly ? "selected" : ""}
          data-testid="pc-sup-fresh"
          aria-pressed={freshOnly}
          onClick={() => setFreshOnly((v) => !v)}
        >
          Только новые для меня
          <em>{allModels.filter((m) => m.addState !== "own").length}</em>
        </button>
      </div>

      {categoryNotice ? (
        <p className="notice good" role="status" data-testid="pc-sup-category-notice">
          {categoryNotice}
          {categoryRemaining > 0 ? (
            <button
              type="button"
              className="btn pc-btn-sm"
              data-testid="pc-sup-add-more"
              onClick={() => openAddDialog(free)}
            >
              Добавить ещё
            </button>
          ) : null}
        </p>
      ) : null}

      <div className={`pc-toolbar ${pickedFree.length ? "is-bulk" : ""}`} data-testid="pc-sup-toolbar">
        <label className="pc-pick pc-pick--all">
          <input
            type="checkbox"
            data-testid="pc-sup-select-all"
            disabled={!free.length}
            checked={free.length > 0 && free.every((m) => picked.has(m.modelId))}
            onChange={toggleAll}
          />
          <span>
            {pickedFree.length
              ? `Выбрано ${pickedFree.length} из ${free.length}`
              : free.length
                ? `Выбрать все свободные · ${free.length} ${plural(free.length, "модель", "модели", "моделей")}`
                : "Свободных моделей в этом разделе нет"}
          </span>
        </label>
        <div className="pc-bulk">
          <button
            type="button"
            className={`btn pc-btn-sm ${pickedFree.length ? "primary" : ""}`}
            data-testid="pc-sup-add-picked"
            disabled={!pickedFree.length}
            onClick={() =>
              openAddDialog(models.filter((m) => picked.has(m.modelId) && m.addState === "free"))
            }
          >
            Добавить выбранные{pickedFree.length ? ` · ${pickedFree.length}` : ""}
          </button>
          {section ? (
            <button
              type="button"
              className="btn pc-btn-sm"
              data-testid="pc-sup-add-section"
              disabled={!free.length}
              onClick={() => {
                setSectionAddPending(true);
                openAddDialog(free.slice(0, 1));
              }}
            >
              Добавить раздел · {free.length}
            </button>
          ) : null}
        </div>
      </div>

      {loading ? <p className="muted">Загрузка…</p> : null}

      {!loading && models.length ? (
        <section className="pc-slist" aria-label="Ассортимент поставщика" data-testid="pc-sup-list">
          <div className="pc-srow pc-srow--head" aria-hidden="true">
            <span />
            <span>Модель</span>
            <span>РРЦ</span>
            <span>Закупка</span>
            <span>Ваш доход</span>
            <span>У поставщика</span>
            <span>Статус</span>
            <span />
          </div>
          {models.map((it) => (
            <article
              key={it.modelId}
              className={`pc-srow ${picked.has(it.modelId) ? "is-picked" : ""} ${it.addState === "own" ? "is-own" : ""}`}
              data-testid={`pc-sup-item-${it.modelId}`}
              data-status={it.addState}
            >
              {it.addState === "free" ? (
                <label className="pc-pick">
                  <input
                    type="checkbox"
                    data-testid={`pc-sup-select-${it.modelId}`}
                    checked={picked.has(it.modelId)}
                    onChange={() => togglePick(it.modelId)}
                    aria-label={`Выбрать: ${it.name} ${it.variantLabel ?? ""}`}
                  />
                </label>
              ) : (
                <span className="pc-pick" aria-hidden />
              )}
              <div className="pc-srow-main">
                <SupplierCatalogModelThumb photoUrl={it.photoUrl} />
                <span className="pc-row-title">
                  <strong>{it.name}</strong>
                  {it.variantLabel ? <small>{it.variantLabel}</small> : null}
                  <small className="pc-row-var">
                    {it.section}
                    {it.variantsCount
                      ? ` · ${it.variantsCount} ${plural(it.variantsCount, "вариант", "варианта", "вариантов")}`
                      : ""}
                  </small>
                </span>
              </div>
              <span className="pc-cell" data-label="РРЦ">
                <strong>{rub(it.representativeRrc)}</strong>
                {it.unit ? <small>за {it.unit}</small> : null}
              </span>
              <span className="pc-cell" data-label="Закупка">
                {it.partnerPurchase != null ? (
                  <strong>{rub(it.partnerPurchase)}</strong>
                ) : (
                  <span className="muted">—</span>
                )}
              </span>
              <span className="pc-cell" data-label="Ваш доход">
                {it.unitProfit != null ? (
                  <strong className="pc-mk pc-mk--ok">{rub(it.unitProfit)}</strong>
                ) : (
                  <span className="muted">—</span>
                )}
              </span>
              <span className="pc-cell" data-label="У поставщика">
                <span>{it.stockAtSupplier}</span>
              </span>
              <span className="pc-cell pc-cell--status">
                <span className={`pc-sstat pc-sstat--${it.addState}`}>{it.addStateLabel}</span>
              </span>
              <span className="pc-cell pc-cell--act">
                {it.addState === "added" ? (
                  <button
                    type="button"
                    className="btn pc-btn-sm"
                    data-testid={`pc-sup-remove-${it.modelId}`}
                    disabled={!it.listingId}
                    title={!it.listingId ? "Сейчас эту позицию убрать нельзя" : undefined}
                    onClick={() => void removeRow(it)}
                  >
                    Убрать
                  </button>
                ) : it.addState === "free" ? (
                  <button
                    type="button"
                    className="btn pc-btn-sm"
                    data-testid={`pc-sup-add-${it.modelId}`}
                    onClick={() => openAddDialog([it])}
                  >
                    Добавить
                  </button>
                ) : null}
              </span>
            </article>
          ))}
        </section>
      ) : null}

      <p className="small muted">
        РРЦ и закупка приходят от поставщика. Цену для клиента и публикацию задаёте вы; RemCard не пересчитывает
        суммы.
      </p>

      <Partner1cSupplierAddDialog
        open={dialogOpen}
        models={dialogModels}
        edit={false}
        onClose={() => {
          setDialogOpen(false);
          setSectionAddPending(false);
        }}
        onConfirm={(mode, markupPercent, stockMode) => {
          if (sectionAddPending) {
            setSectionAddPending(false);
            void addSection(mode, markupPercent, stockMode);
            setDialogOpen(false);
            return;
          }
          void runAdd(
            dialogModels.map((m) => m.modelId),
            mode,
            mode === "pct" ? markupPercent : DEFAULT_MARKUP_PCT,
            stockMode,
          );
        }}
      />
    </div>
  );
}