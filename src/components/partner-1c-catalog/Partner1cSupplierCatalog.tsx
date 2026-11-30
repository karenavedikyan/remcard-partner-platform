"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  addSupplierListing,
  batchAddSupplierListings,
  fetchSupplierCatalog,
  removeSupplierListing,
} from "@/lib/partner-catalog-suppliers/api";
import { BATCH_LIMIT } from "@/lib/partner-catalog-suppliers/constants";
import { parseSupplierApiError } from "@/lib/partner-catalog-suppliers/errors";
import { catalogTilesByAddState, sectionChips } from "@/lib/partner-catalog-suppliers/stats";
import type { SupplierCatalogModel, SupplierPriceMode } from "@/lib/partner-catalog-suppliers/types";
import { num, plural, rub } from "@/lib/partner-1c-catalog/text";
import { Partner1cSupplierAddDialog } from "./Partner1cSupplierAddDialog";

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
  const [connection, setConnection] = useState<"none" | "pending" | "active">("active");
  const [picked, setPicked] = useState<Set<string>>(() => new Set());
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
      setConnection(data.connectionStatus);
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
  const active = connection === "active";
  const free = models.filter((m) => m.addState === "free");
  const pickedFree = free.filter((m) => picked.has(m.id));

  const togglePick = (id: string) => {
    if (!active) return;
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    if (!active || !free.length) return;
    const allOn = free.every((m) => picked.has(m.id));
    setPicked(allOn ? new Set() : new Set(free.map((m) => m.id)));
  };

  const runAdd = async (ids: string[], mode: SupplierPriceMode, markupPct: number) => {
    if (!ids.length) return;
    setError(null);
    try {
      if (ids.length === 1) {
        await addSupplierListing({ supplierId, modelId: ids[0]!, priceMode: mode, markupPct });
      } else if (ids.length > BATCH_LIMIT) {
        setError(`Можно добавить не больше ${BATCH_LIMIT} моделей за раз`);
        return;
      } else {
        await batchAddSupplierListings({
          supplierId,
          modelIds: ids,
          priceMode: mode,
          markupPct,
        });
      }
      setDialogOpen(false);
      setPicked(new Set());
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
            🏭
          </span>
          <div>
            <h2>{supplierName}</h2>
            <small>Производитель · Краснодар · каталог из 1С поставщика</small>
          </div>
          <span className="pill good pc-status">
            {connection === "active" ? "Сотрудничаете" : connection === "pending" ? "Запрос отправлен" : "Не подключён"}
          </span>
        </div>
        {connection === "active" ? (
          <p className="notice pc-sup-ok">
            <span>
              <strong>Сотрудничество подтверждено.</strong> Вам доступны дилерские цены. Выберите модели и
              добавьте их в свой каталог.
            </span>
          </p>
        ) : (
          <p className="muted">
            Дилерские цены и добавление моделей откроются после подтверждения сотрудничества.
          </p>
        )}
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

      <div className={`pc-toolbar ${pickedFree.length ? "is-bulk" : ""}`} data-testid="pc-sup-toolbar">
        <label className="pc-pick pc-pick--all">
          <input
            type="checkbox"
            data-testid="pc-sup-select-all"
            disabled={!active || !free.length}
            checked={free.length > 0 && free.every((m) => picked.has(m.id))}
            onChange={toggleAll}
          />
          <span>
            {pickedFree.length
              ? `Выбрано ${pickedFree.length} из ${free.length}`
              : active
                ? free.length
                  ? `Выбрать все новые · ${free.length} ${plural(free.length, "модель", "модели", "моделей")}`
                  : "Новых моделей в этом разделе нет"
                : "Выбор — после подтверждения сотрудничества"}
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
          <button
            type="button"
            className="btn pc-btn-sm"
            data-testid="pc-sup-add-all"
            disabled={!active || !free.length}
            onClick={() => openAddDialog(free.map((m) => m.id))}
          >
            Добавить весь ассортимент · {free.length}
          </button>
        </div>
      </div>

      {loading ? <p className="muted">Загрузка…</p> : null}

      {!loading && models.length ? (
        <section
          className={`pc-slist ${active ? "" : "is-locked"}`}
          aria-label="Ассортимент поставщика"
          data-testid="pc-sup-list"
        >
          <div className="pc-srow pc-srow--head" aria-hidden="true">
            <span />
            <span>Модель</span>
            <span>РРЦ</span>
            <span>Дилерская цена</span>
            <span>Ваш доход</span>
            <span>У поставщика</span>
            <span>Статус</span>
            <span />
          </div>
          {models.map((it) => {
            const income = it.dealer != null ? it.rrc - it.dealer : null;
            return (
              <article
                key={it.id}
                className={`pc-srow ${picked.has(it.id) ? "is-picked" : ""} ${it.addState === "own" ? "is-own" : ""}`}
                data-testid={`pc-sup-item-${it.id}`}
                data-status={it.addState}
              >
                {it.addState === "free" && active ? (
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
                  {it.imageUrl ? (
                    <Image className="pc-thumb" src={it.imageUrl} alt="" width={48} height={48} />
                  ) : (
                    <span className="pc-thumb pc-thumb--none" aria-hidden />
                  )}
                  <span className="pc-row-title">
                    <strong>{it.name}</strong>
                    <small>{it.variant}</small>
                    <small className="pc-row-var">
                      {it.section} · {it.skuCount}{" "}
                      {plural(it.skuCount, "вариант", "варианта", "вариантов")}
                    </small>
                  </span>
                </div>
                <span className="pc-cell" data-label="РРЦ">
                  <strong>{rub(it.rrc)}</strong>
                  <small>за {it.unit}</small>
                </span>
                <span className="pc-cell" data-label="Дилерская цена">
                  {active && it.dealer != null ? (
                    <>
                      <strong>{rub(it.dealer)}</strong>
                      <small>−{Math.round((1 - it.dealer / it.rrc) * 100)} % от РРЦ</small>
                    </>
                  ) : (
                    <span className="pc-slock">после подтверждения</span>
                  )}
                </span>
                <span className="pc-cell" data-label="Ваш доход">
                  {active && income != null ? (
                    <>
                      <strong className="pc-mk pc-mk--ok">{rub(income)}</strong>
                      <small>с единицы по РРЦ</small>
                    </>
                  ) : (
                    <span className="muted">—</span>
                  )}
                </span>
                <span className="pc-cell" data-label="У поставщика">
                  <span>{num(it.stock)} шт</span>
                  <small>поставка 3–5 дней</small>
                </span>
                <span className="pc-cell pc-cell--status">
                  {it.addState === "own" ? (
                    <span className="pc-sstat pc-sstat--own">Уже в вашем каталоге</span>
                  ) : it.addState === "added" ? (
                    <span className="pc-sstat pc-sstat--added">В вашем каталоге</span>
                  ) : (
                    <span className="pc-sstat">Можно добавить</span>
                  )}
                </span>
                <span className="pc-cell pc-cell--act">
                  {it.addState === "added" ? (
                    <button
                      type="button"
                      className="btn pc-btn-sm"
                      data-testid={`pc-sup-remove-${it.id}`}
                      disabled={!it.listingId}
                      onClick={() => void removeRow(it)}
                    >
                      Убрать
                    </button>
                  ) : it.addState === "free" ? (
                    <button
                      type="button"
                      className="btn pc-btn-sm"
                      data-testid={`pc-sup-add-${it.id}`}
                      disabled={!active}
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

      <Partner1cSupplierAddDialog
        open={dialogOpen}
        models={dialogModels}
        edit={false}
        onClose={() => setDialogOpen(false)}
        onConfirm={(mode, markupPct) => void runAdd(dialogModels.map((m) => m.id), mode, markupPct)}
      />
    </div>
  );
}