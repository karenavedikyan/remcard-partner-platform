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
import { BATCH_LIMIT } from "@/lib/partner-catalog-suppliers/constants";
import { parseSupplierApiError } from "@/lib/partner-catalog-suppliers/errors";
import { catalogTilesByAddState, sectionChips } from "@/lib/partner-catalog-suppliers/stats";
import type {
  SupplierCatalogModel,
  SupplierPriceMode,
  SupplierStockMode,
} from "@/lib/partner-catalog-suppliers/types";
import { plural, rub } from "@/lib/partner-1c-catalog/text";
import { Partner1cSupplierAddDialog } from "./Partner1cSupplierAddDialog";
import { PcIconFactory } from "./Partner1cIcons";

type Props = {
  supplierId: string;
  onBack: () => void;
};

export function Partner1cSupplierCatalog({ supplierId, onBack }: Props) {
  const [section, setSection] = useState("");
  const [freshOnly, setFreshOnly] = useState(false);
  const [models, setModels] = useState<SupplierCatalogModel[]>([]);
  const [sections, setSections] = useState<{ id: string; label: string; count: number }[]>([]);
  const [supplierName, setSupplierName] = useState("Тандор");
  const [supplierRole, setSupplierRole] = useState("Производитель");
  const [picked, setPicked] = useState<Set<string>>(() => new Set());
  const [categoryNotice, setCategoryNotice] = useState<string | null>(null);
  const [categoryRemaining, setCategoryRemaining] = useState(0);
  const [sectionAddPending, setSectionAddPending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialogModels, setDialogModels] = useState<SupplierCatalogModel[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchSupplierCatalog(supplierId, { section: section || undefined, freshOnly });
      setModels(data.models);
      setSections(data.sections);
      setSupplierName(data.supplier.name);
      setSupplierRole(data.supplier.kind);
      setPicked((prev) => {
        const ids = new Set(data.models.map((m) => m.id));
        return new Set([...prev].filter((id) => ids.has(id)));
      });
    } catch (e) {
      setError(parseSupplierApiError(e));
    } finally {
      setLoading(false);
    }
  }, [supplierId, section, freshOnly]);

  useEffect(() => {
    void load();
  }, [load]);

  const tiles = useMemo(() => catalogTilesByAddState(models), [models]);
  const chips = useMemo(() => sectionChips(sections, section), [sections, section]);
  const free = models.filter((m) => m.addState === "free");
  const pickedFree = free.filter((m) => picked.has(m.id));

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
    const allOn = free.every((m) => picked.has(m.id));
    setPicked(allOn ? new Set() : new Set(free.map((m) => m.id)));
  };

  const runAdd = async (
    ids: string[],
    mode: SupplierPriceMode,
    markupPct: number,
    stockMode: SupplierStockMode,
  ) => {
    if (!ids.length) return;
    setError(null);
    try {
      if (ids.length === 1) {
        await addSupplierListing({
          supplierId,
          modelId: ids[0]!,
          priceMode: mode,
          markupPct,
          stockMode,
        });
      } else if (ids.length > BATCH_LIMIT) {
        setError(`Можно добавить не больше ${BATCH_LIMIT} моделей за раз`);
        return;
      } else {
        await batchAddSupplierListings({
          supplierId,
          modelIds: ids,
          priceMode: mode,
          markupPct,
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

  const addSection = async (mode: SupplierPriceMode, markupPct: number, stockMode: SupplierStockMode) => {
    if (!section) return;
    setError(null);
    setCategoryNotice(null);
    try {
      const res = await addSupplierListingsByCategory({
        supplierId,
        section,
        categoryId: "doors",
        priceMode: mode,
        markupPct,
        stockMode,
      });
      setCategoryNotice(`Добавлено ${res.created}, осталось ${res.remaining}`);
      setCategoryRemaining(res.remaining);
      await load();
    } catch (e) {
      setError(parseSupplierApiError(e));
    }
  };

  const openAddDialog = (ids: string[]) => {
    const rows = models.filter((m) => ids.includes(m.id) && m.addState === "free");
    if (!rows.length) return;
    setDialogModels(rows);
    setDialogOpen(true);
  };

  const removeRow = async (row: SupplierCatalogModel) => {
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
            <h2>{supplierName}</h2>
            <small>{supplierRole}</small>
          </div>
        </div>
        <p className="muted">Выберите модели и добавьте их в свой каталог — они появятся на вашей странице.</p>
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
          <em>{models.filter((m) => m.addState !== "own").length}</em>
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
              onClick={() => openAddDialog(free.map((m) => m.id))}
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
            checked={free.length > 0 && free.every((m) => picked.has(m.id))}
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
            onClick={() => openAddDialog(pickedFree.map((m) => m.id))}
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
                setDialogModels(free.slice(0, 1));
                setDialogOpen(true);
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
          {models.map((it) => {
            const rrc = it.representativeRrc ?? it.rrc;
            const purchase = it.partnerPurchase ?? it.dealer ?? null;
            const profit =
              it.unitProfit != null
                ? it.unitProfit
                : purchase != null
                  ? Math.max(0, rrc - purchase)
                  : null;
            const thumb = it.photoUrl ?? it.imageUrl;
            const variants = it.variantsCount ?? it.skuCount ?? 0;
            return (
              <article
                key={it.id}
                className={`pc-srow ${picked.has(it.id) ? "is-picked" : ""} ${it.addState === "own" ? "is-own" : ""}`}
                data-testid={`pc-sup-item-${it.id}`}
                data-status={it.addState}
              >
                {it.addState === "free" ? (
                  <label className="pc-pick">
                    <input
                      type="checkbox"
                      data-testid={`pc-sup-select-${it.id}`}
                      checked={picked.has(it.id)}
                      onChange={() => togglePick(it.id)}
                      aria-label={`Выбрать: ${it.name} ${it.variant}`}
                    />
                  </label>
                ) : (
                  <span className="pc-pick" aria-hidden />
                )}
                <div className="pc-srow-main">
                  {thumb ? (
                    <Image className="pc-thumb" src={thumb} alt="" width={48} height={48} />
                  ) : (
                    <span className="pc-thumb pc-thumb--none" aria-hidden />
                  )}
                  <span className="pc-row-title">
                    <strong>{it.name}</strong>
                    {it.variant ? <small>{it.variant}</small> : null}
                    <small className="pc-row-var">
                      {it.section}
                      {variants
                        ? ` · ${variants} ${plural(variants, "вариант", "варианта", "вариантов")}`
                        : ""}
                    </small>
                  </span>
                </div>
                <span className="pc-cell" data-label="РРЦ">
                  <strong>{rub(rrc)}</strong>
                  {it.unit ? <small>за {it.unit}</small> : null}
                </span>
                <span className="pc-cell" data-label="Закупка">
                  {purchase != null ? <strong>{rub(purchase)}</strong> : <span className="muted">—</span>}
                </span>
                <span className="pc-cell" data-label="Ваш доход">
                  {profit != null ? (
                    <strong className="pc-mk pc-mk--ok">{rub(profit)}</strong>
                  ) : (
                    <span className="muted">—</span>
                  )}
                </span>
                <span className="pc-cell" data-label="У поставщика">
                  <span>{it.stockAtSupplier ?? "Более 20"}</span>
                </span>
                <span className="pc-cell pc-cell--status">
                  <span className={`pc-sstat pc-sstat--${it.addState}`}>
                    {it.addStateLabel ??
                      (it.addState === "own"
                        ? "Уже в вашем каталоге"
                        : it.addState === "added"
                          ? "В вашем каталоге"
                          : "Можно добавить")}
                  </span>
                </span>
                <span className="pc-cell pc-cell--act">
                  {it.addState === "added" ? (
                    <button
                      type="button"
                      className="btn pc-btn-sm"
                      data-testid={`pc-sup-remove-${it.id}`}
                      disabled={!it.listingId}
                      title={!it.listingId ? "Идентификатор позиции появится после шага 4 бэкенда" : undefined}
                      onClick={() => void removeRow(it)}
                    >
                      Убрать
                    </button>
                  ) : it.addState === "free" ? (
                    <button
                      type="button"
                      className="btn pc-btn-sm"
                      data-testid={`pc-sup-add-${it.id}`}
                      onClick={() => openAddDialog([it.id])}
                    >
                      Добавить
                    </button>
                  ) : null}
                </span>
              </article>
            );
          })}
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
        onClose={() => setDialogOpen(false)}
        onConfirm={(mode, markupPct, stockMode) => {
          if (sectionAddPending) {
            setSectionAddPending(false);
            void addSection(mode, markupPct, stockMode);
            setDialogOpen(false);
            return;
          }
          void runAdd(dialogModels.map((m) => m.id), mode, markupPct, stockMode);
        }}
      />
    </div>
  );
}