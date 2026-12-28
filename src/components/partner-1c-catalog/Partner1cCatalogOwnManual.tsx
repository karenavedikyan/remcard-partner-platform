"use client";

import { useId, useState, type FormEvent } from "react";
import { RemcardApiError } from "@/lib/api-client";
import { postPartnerOwnCatalogManual } from "@/lib/partner-catalog-own/api";
import {
  PARTNER_OWN_CATALOG_KINDS,
  type PartnerOwnCatalogKind,
} from "@/lib/partner-catalog-own/constants";
import type { PartnerOwnCatalogManualPayload } from "@/lib/partner-catalog-own/types";
import { PcIconArrowLeft } from "./Partner1cIcons";

type Props = {
  onBack: () => void;
  onSaved: () => void;
};

const emptyForm = (): PartnerOwnCatalogManualPayload => ({
  kind: PARTNER_OWN_CATALOG_KINDS[0],
  name: "",
  price: 0,
  color: "",
  coating: "",
});

function parsePrice(raw: string): number | null {
  const n = Number(String(raw).replace(/\s/g, "").replace(",", "."));
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.round(n);
}

export function Partner1cCatalogOwnManual({ onBack, onSaved }: Props) {
  const formId = useId();
  const [fields, setFields] = useState(emptyForm);
  const [priceInput, setPriceInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const name = fields.name.trim();
    if (!name) {
      setError("Введите название товара.");
      return;
    }
    const price = parsePrice(priceInput);
    if (price == null) {
      setError("Укажите цену больше нуля.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const payload: PartnerOwnCatalogManualPayload = {
        kind: fields.kind,
        name,
        price,
        color: fields.color.trim(),
        coating: fields.coating.trim(),
      };
      await postPartnerOwnCatalogManual(payload);
      onSaved();
    } catch (err) {
      if (err instanceof RemcardApiError && err.status === 400 && err.message.trim()) {
        setError(err.message.trim());
      } else {
        setError("Не удалось добавить товар.");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="panel stack" data-testid="pc-own-manual">
      <button type="button" className="linkbtn pc-back" data-testid="pc-own-back" onClick={onBack}>
        <PcIconArrowLeft />
        Назад
      </button>
      <h2>Добавить товар вручную</h2>
      <p className="muted small">
        Позиция появится в каталоге без привязки к 1С. Фото можно добавить позже, когда появится
        обмен.
      </p>
      <form className="stack" id={formId} onSubmit={(e) => void submit(e)}>
        <label className="field">
          Вид товара
          <select
            data-testid="pc-own-kind"
            value={fields.kind}
            onChange={(e) =>
              setFields((prev) => ({ ...prev, kind: e.target.value as PartnerOwnCatalogKind }))
            }
          >
            {PARTNER_OWN_CATALOG_KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {kind}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Название
          <input
            type="text"
            data-testid="pc-own-name"
            maxLength={200}
            value={fields.name}
            onChange={(e) => setFields((prev) => ({ ...prev, name: e.target.value }))}
            autoComplete="off"
          />
        </label>
        <label className="field">
          Цена, ₽
          <input
            type="text"
            inputMode="numeric"
            data-testid="pc-own-price"
            maxLength={9}
            value={priceInput}
            onChange={(e) => setPriceInput(e.target.value)}
            autoComplete="off"
          />
        </label>
        <label className="field">
          Цвет
          <input
            type="text"
            data-testid="pc-own-color"
            maxLength={120}
            value={fields.color}
            onChange={(e) => setFields((prev) => ({ ...prev, color: e.target.value }))}
            autoComplete="off"
          />
        </label>
        <label className="field">
          Покрытие
          <input
            type="text"
            data-testid="pc-own-coating"
            maxLength={120}
            value={fields.coating}
            onChange={(e) => setFields((prev) => ({ ...prev, coating: e.target.value }))}
            autoComplete="off"
          />
        </label>
        {error ? (
          <p className="notice accent" role="alert">
            {error}
          </p>
        ) : null}
        <div className="row">
          <button
            type="submit"
            className="btn primary"
            data-testid="pc-own-manual-save"
            disabled={busy}
          >
            {busy ? "Сохраняем…" : "Добавить в каталог"}
          </button>
        </div>
      </form>
    </section>
  );
}