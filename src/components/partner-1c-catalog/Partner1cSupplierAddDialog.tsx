"use client";

import { useEffect, useMemo, useState } from "react";
import { DEFAULT_MARKUP_PCT } from "@/lib/partner-catalog-suppliers/constants";
import { clientPriceFromMode, validateMarkup } from "@/lib/partner-catalog-suppliers/markup";
import type {
  SupplierCatalogModelWire,
  SupplierPriceMode,
  SupplierStockMode,
} from "@/lib/partner-catalog-suppliers/types";
import { rub } from "@/lib/partner-1c-catalog/text";

type Props = {
  open: boolean;
  models: SupplierCatalogModelWire[];
  edit: boolean;
  onClose: () => void;
  onConfirm: (mode: SupplierPriceMode, markupPct: number, stockMode: SupplierStockMode) => void;
};

export function Partner1cSupplierAddDialog({ open, models, edit, onClose, onConfirm }: Props) {
  const sample = models[0] ?? null;
  const [mode, setMode] = useState<SupplierPriceMode>("rrc");
  const [stockMode, setStockMode] = useState<SupplierStockMode>("SUPPLIER");
  const [pctRaw, setPctRaw] = useState(String(DEFAULT_MARKUP_PCT));
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setMode("rrc");
    setStockMode("SUPPLIER");
    setPctRaw(String(DEFAULT_MARKUP_PCT));
    setErr(null);
  }, [open, sample?.modelId]);

  const purchase = sample?.partnerPurchase ?? null;
  const rrc = sample?.representativeRrc ?? 0;

  const sampleLine = useMemo(() => {
    if (!sample || purchase == null) return null;
    const pct = validateMarkup(pctRaw);
    const markup = pct.ok ? pct.value : DEFAULT_MARKUP_PCT;
    const client = clientPriceFromMode(purchase, rrc, mode, markup);
    const income = client - purchase;
    return { client, income, belowRrc: client < rrc };
  }, [sample, purchase, rrc, mode, pctRaw]);

  if (!open || !sample) return null;

  const title = edit
    ? `Цена клиенту: ${sample.name}`
    : models.length === 1
      ? `Добавить в каталог: ${sample.name}`
      : `Добавить в каталог: ${models.length} моделей`;

  return (
    <div className="pc-dialog-backdrop" role="presentation">
    <div className="pc-dialog" role="dialog" aria-modal="true" data-testid="pc-sup-add-dialog">
      <div className="stack pc-sup-dlg">
        <h2>{title}</h2>
        <p className="muted">
          {edit
            ? "Цена, по которой клиенты видят товар на вашей странице."
            : `Модел${models.length === 1 ? "ь появится" : "и появятся"} в ваших «Товарах» и на странице remcard.ru как товар под заказ от поставщика «Тандор».`}
        </p>
        <fieldset className="pc-sup-modes">
          <legend>Цена клиенту</legend>
          <label className="pc-check">
            <input
              type="radio"
              name="pc-sup-mode"
              value="rrc"
              checked={mode === "rrc"}
              data-testid="pc-sup-mode-rrc"
              onChange={() => setMode("rrc")}
            />
            <span>
              <strong>РРЦ поставщика</strong>
              <small>Как рекомендует производитель; меняется вместе с его прайсом</small>
            </span>
          </label>
          <label className="pc-check">
            <input
              type="radio"
              name="pc-sup-mode"
              value="pct"
              checked={mode === "pct"}
              data-testid="pc-sup-mode-pct"
              onChange={() => setMode("pct")}
            />
            <span>
              <strong>Закупка плюс наценка, %</strong>
              <small>Цена считается от закупки и округляется до 10 ₽</small>
            </span>
          </label>
          <label className="pc-sup-pct">
            <span>Наценка, %</span>
            <input
              type="text"
              inputMode="numeric"
              name="pc-sup-pct"
              value={pctRaw}
              maxLength={3}
              autoComplete="off"
              data-testid="pc-sup-pct"
              disabled={mode !== "pct"}
              onChange={(e) => setPctRaw(e.target.value)}
            />
          </label>
        </fieldset>
        <fieldset className="pc-sup-modes">
          <legend>Остаток</legend>
          <label className="pc-check">
            <input
              type="radio"
              name="pc-sup-stock"
              value="SUPPLIER"
              checked={stockMode === "SUPPLIER"}
              data-testid="pc-sup-stock-supplier"
              onChange={() => setStockMode("SUPPLIER")}
            />
            <span>
              <strong>Остаток поставщика</strong>
              <small>На сайте показывается наличие у поставщика</small>
            </span>
          </label>
          <label className="pc-check">
            <input
              type="radio"
              name="pc-sup-stock"
              value="OWN"
              checked={stockMode === "OWN"}
              data-testid="pc-sup-stock-own"
              onChange={() => setStockMode("OWN")}
            />
            <span>
              <strong>Свой остаток</strong>
              <small>Количество задаёте позже в карточке модели</small>
            </span>
          </label>
        </fieldset>
        {sampleLine ? (
          <div className="pc-sup-sample" data-testid="pc-sup-sample">
            <strong>
              {sample.name}
              {sample.variantLabel ? ` · ${sample.variantLabel}` : ""}
            </strong>
            <span>
              закупка {rub(purchase!)} → клиенту <b>{rub(sampleLine.client)}</b> · ваш доход{" "}
              <b className={sampleLine.income < 0 ? "pc-brloss" : ""}>
                {sampleLine.income < 0 ? "−" : ""}
                {rub(Math.abs(sampleLine.income))}
              </b>{" "}
              с единицы
            </span>
            {sampleLine.belowRrc ? (
              <small className="pc-sup-below">
                Цена ниже РРЦ поставщика на {rub(rrc - sampleLine.client)}.
              </small>
            ) : null}
            {models.length > 1 ? (
              <small>пример по первой из {models.length} моделей; для остальных цена считается так же</small>
            ) : null}
          </div>
        ) : null}
        {err ? (
          <p className="rco-err pc-sup-err" role="alert">
            {err}
          </p>
        ) : null}
        <div className="row">
          <button
            type="button"
            className="btn primary"
            data-testid="pc-sup-add-ok"
            onClick={() => {
              if (mode === "pct") {
                const v = validateMarkup(pctRaw);
                if (!v.ok) {
                  setErr(v.message);
                  return;
                }
                onConfirm(mode, v.value, stockMode);
                return;
              }
              onConfirm(mode, DEFAULT_MARKUP_PCT, stockMode);
            }}
          >
            {edit ? "Сохранить" : "Добавить и опубликовать"}
          </button>
          <button type="button" className="btn" onClick={onClose}>
            Отмена
          </button>
        </div>
        <p className="small">
          {edit ? "" : "Товар будет представлен во всех филиалах; филиалы можно изменить в карточке товара. "}
          Клиент видит только цену и срок поставки — закупка ему не показывается.
        </p>
      </div>
    </div>
    </div>
  );
}