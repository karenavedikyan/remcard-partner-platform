"use client";

import { useRef, useState, type ChangeEvent } from "react";
import {
  CATALOG_IMAGE_ACCEPT,
  uploadCatalogImage,
  validateCatalogImageFile,
} from "@/lib/catalog-image-upload";
import { SUPPLIER_CARD_LIMITS } from "@/lib/partner-supplier-card/limits";
import type { SupplierCardFormFields } from "@/lib/partner-supplier-card/types";

type Props = {
  value: SupplierCardFormFields;
  onChange: (next: SupplierCardFormFields) => void;
  onCopyFromProfile: () => void;
  /** Название не редактируется в админке; в кабинете владельца — да. */
  nameReadOnly?: boolean;
  sectionNumber?: number;
};

function Field({
  label,
  name,
  value,
  onChange,
  placeholder,
  maxLength,
  readOnly,
}: {
  label: string;
  name: keyof SupplierCardFormFields;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  maxLength: number;
  readOnly?: boolean;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <input
        type="text"
        name={name}
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        autoComplete="off"
        readOnly={readOnly}
        data-testid={`pc-sme-${name}`}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

export function SupplierCardSection({
  value,
  onChange,
  onCopyFromProfile,
  nameReadOnly,
  sectionNumber = 2,
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const set = <K extends keyof SupplierCardFormFields>(key: K, v: SupplierCardFormFields[K]) => {
    onChange({ ...value, [key]: v });
  };

  const logoUrl = value.supplierLogoUrl.trim();
  const hasLogo = !!logoUrl;
  const letter = value.supplierDisplayName.trim().charAt(0) || "П";

  async function onPickImage(file: File | null) {
    if (!file) return;
    setUploadError("");
    const validationError = validateCatalogImageFile(file);
    if (validationError) {
      setUploadError(validationError);
      if (fileRef.current) fileRef.current.value = "";
      return;
    }
    setUploading(true);
    const result = await uploadCatalogImage(file);
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
    if (!result.ok) {
      setUploadError(result.error);
      return;
    }
    setUploadError("");
    set("supplierLogoUrl", result.url);
  }

  function onFileChange(event: ChangeEvent<HTMLInputElement>) {
    void onPickImage(event.target.files?.[0] ?? null);
  }

  function onRemoveLogo() {
    setUploadError("");
    set("supplierLogoUrl", "");
    if (fileRef.current) fileRef.current.value = "";
  }

  return (
    <section className="panel stack pc-me-sec" data-testid="pc-sme-card-section">
      <h3>
        <span className="pc-me-n">{sectionNumber}</span>
        Карточка поставщика
      </h3>
      <p className="notice pc-me-note">
        <span>
          Отдельная карточка: название, описание, контакты и склад партнёры видят только как поставщика.
          Данные профиля партнёра на сайте и в «Найти партнёра» не меняются, и название организации в
          карточке не показывается.
        </span>
      </p>
      {!nameReadOnly ? (
        <div className="row">
          <button
            type="button"
            className="linkbtn"
            data-testid="pc-sme-copy"
            onClick={onCopyFromProfile}
          >
            Взять из профиля партнёра
          </button>
        </div>
      ) : null}
      <div className="pc-me-two">
        <Field
          label="Название для партнёров"
          name="supplierDisplayName"
          value={value.supplierDisplayName}
          placeholder="Например: Тандор"
          maxLength={SUPPLIER_CARD_LIMITS.supplierDisplayName}
          readOnly={nameReadOnly}
          onChange={(v) => set("supplierDisplayName", v)}
        />
        <Field
          label="Город склада"
          name="supplierCity"
          value={value.supplierCity}
          placeholder="Краснодар"
          maxLength={SUPPLIER_CARD_LIMITS.supplierCity}
          onChange={(v) => set("supplierCity", v)}
        />
      </div>
      <label className="field">
        <span>Описание, до 300 знаков</span>
        <textarea
          name="supplierAbout"
          rows={3}
          maxLength={SUPPLIER_CARD_LIMITS.supplierAbout}
          value={value.supplierAbout}
          placeholder="Чем занимаетесь, что поставляете, чем удобны партнёрам"
          data-testid="pc-sme-about"
          onChange={(e) => set("supplierAbout", e.target.value)}
        />
      </label>
      <div className="pc-me-logo" data-testid="pc-sme-logo">
        <div className="pc-me-logo-main">
          <span className="pc-sup-ico pc-sup-ico--logo" aria-hidden data-testid="pc-sme-logo-thumb">
            {hasLogo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logoUrl} alt="" width={44} height={44} />
            ) : (
              letter
            )}
          </span>
          <span>
            <strong>Логотип</strong>
            <small>
              по желанию
              {hasLogo
                ? " · приложен"
                : " · без логотипа показывается первая буква названия"}
            </small>
          </span>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept={CATALOG_IMAGE_ACCEPT}
          className="pc-visually-hidden"
          data-testid="pc-sme-logo-input"
          disabled={uploading}
          onChange={onFileChange}
        />
        <div className="pc-me-logo-actions">
          <button
            type="button"
            className="btn pc-btn-sm"
            data-testid="pc-sme-logo-btn"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
          >
            {uploading ? "Загрузка…" : hasLogo ? "Заменить" : "Приложить"}
          </button>
          {hasLogo ? (
            <button
              type="button"
              className="btn pc-btn-sm"
              data-testid="pc-sme-logo-remove"
              disabled={uploading}
              onClick={onRemoveLogo}
            >
              Убрать
            </button>
          ) : null}
        </div>
        {uploadError ? (
          <p className="pc-me-logo-error" role="alert" data-testid="pc-sme-logo-error">
            {uploadError}
          </p>
        ) : null}
      </div>
      <fieldset className="pc-sup-modes">
        <legend>Контакты для партнёров · видны партнёрам сети в карточке</legend>
        <div className="pc-me-two">
          <Field
            label="Контактное лицо или отдел"
            name="supplierContactName"
            value={value.supplierContactName}
            placeholder="Отдел продаж"
            maxLength={SUPPLIER_CARD_LIMITS.supplierContactName}
            onChange={(v) => set("supplierContactName", v)}
          />
          <Field
            label="Телефон"
            name="supplierPhone"
            value={value.supplierPhone}
            placeholder="+7 …"
            maxLength={SUPPLIER_CARD_LIMITS.supplierPhone}
            onChange={(v) => set("supplierPhone", v)}
          />
          <Field
            label="Почта"
            name="supplierEmail"
            value={value.supplierEmail}
            placeholder="opt@…"
            maxLength={SUPPLIER_CARD_LIMITS.supplierEmail}
            onChange={(v) => set("supplierEmail", v)}
          />
          <Field
            label="Сайт"
            name="supplierSite"
            value={value.supplierSite}
            placeholder="tandoor.…"
            maxLength={SUPPLIER_CARD_LIMITS.supplierSite}
            onChange={(v) => set("supplierSite", v)}
          />
        </div>
      </fieldset>
      <fieldset className="pc-sup-modes">
        <legend>Склад и самовывоз</legend>
        <div className="pc-me-two">
          <Field
            label="Адрес склада"
            name="supplierAddress"
            value={value.supplierAddress}
            placeholder="Улица, дом, склад"
            maxLength={SUPPLIER_CARD_LIMITS.supplierAddress}
            onChange={(v) => set("supplierAddress", v)}
          />
          <Field
            label="Часы работы и отгрузки"
            name="supplierHours"
            value={value.supplierHours}
            placeholder="Пн–Пт 9:00–18:00"
            maxLength={SUPPLIER_CARD_LIMITS.supplierHours}
            onChange={(v) => set("supplierHours", v)}
          />
        </div>
      </fieldset>
      <fieldset className="pc-sup-modes">
        <legend>Реквизиты для счетов · видны партнёру только в его счёте</legend>
        <div className="pc-me-two">
          <Field
            label="Юридическое лицо"
            name="supplierLegalName"
            value={value.supplierLegalName}
            placeholder="ООО «…»"
            maxLength={SUPPLIER_CARD_LIMITS.supplierLegalName}
            onChange={(v) => set("supplierLegalName", v)}
          />
          <Field
            label="ИНН"
            name="supplierInn"
            value={value.supplierInn}
            placeholder="10 или 12 цифр"
            maxLength={SUPPLIER_CARD_LIMITS.supplierInn}
            onChange={(v) => set("supplierInn", v)}
          />
        </div>
        <label className="pc-check">
          <input
            type="radio"
            name="supplierVat"
            value="with"
            checked={value.supplierVat === "with"}
            onChange={() => set("supplierVat", "with")}
            data-testid="pc-sme-vat-with"
          />
          <span>
            <strong>Работаю с НДС</strong>
          </span>
        </label>
        <label className="pc-check">
          <input
            type="radio"
            name="supplierVat"
            value="without"
            checked={value.supplierVat === "without"}
            onChange={() => set("supplierVat", "without")}
            data-testid="pc-sme-vat-without"
          />
          <span>
            <strong>Без НДС</strong>
          </span>
        </label>
      </fieldset>
    </section>
  );
}
