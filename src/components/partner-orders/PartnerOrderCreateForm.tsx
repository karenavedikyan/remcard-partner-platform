"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import type { CabinetVariant } from "@/lib/cabinet-variants/types";
import type { CreatePartnerOrderBody, PartnerOrderVariantId } from "@/lib/partner-orders/types";
import styles from "./partner-orders.module.css";

type PartnerOrderCreateFormProps = {
  variant: CabinetVariant;
  variantId: PartnerOrderVariantId;
  onBack: () => void;
  /** Если задан, «К списку» ведёт на этот маршрут (например /orders с /orders/new). */
  backHref?: string;
  onSubmit: (body: CreatePartnerOrderBody) => Promise<void>;
};

export function PartnerOrderCreateForm({
  variant,
  variantId,
  onBack,
  backHref,
  onSubmit,
}: PartnerOrderCreateFormProps) {
  const [title, setTitle] = useState("");
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [address, setAddress] = useState("");
  const [sumRub, setSumRub] = useState("");
  const [visitAt, setVisitAt] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
  setBusy(true);
    try {
      const body: CreatePartnerOrderBody = {
        variantId,
        title: title.trim(),
        clientName: clientName.trim(),
        clientPhone: clientPhone.trim(),
        address: address.trim(),
      };
      if (sumRub.trim()) {
        const parsed = Number(sumRub.replace(/\s/g, ""));
        if (!Number.isInteger(parsed) || parsed < 0) {
          setError("Сумма должна быть целым неотрицательным числом в рублях.");
          return;
        }
        body.sumRub = parsed;
      }
      if (variant.week && visitAt.trim()) {
        body.visitAt = new Date(visitAt).toISOString();
      } else if (variant.week) {
        body.visitAt = null;
      }
      await onSubmit(body);
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "Не удалось создать заказ";
      setError(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className={styles.panel} onSubmit={handleSubmit} data-testid="partner-order-create">
      <div className={styles.backRow}>
        {backHref ? (
          <Link href={backHref} className={styles.backBtn} data-testid="partner-order-create-back">
            ← К списку
          </Link>
        ) : (
          <button type="button" className={styles.backBtn} onClick={onBack}>
            ← К списку
          </button>
        )}
      </div>
      <h2 data-step-heading tabIndex={-1}>
        {variant.main[1]}
      </h2>
      <p className={styles.mutedNote}>{variant.format}</p>

      <div className={styles.formGrid}>
        <div className={styles.field}>
          <label htmlFor="po-title">Название заказа</label>
          <input
            id="po-title"
            name="title"
            required
            maxLength={200}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            data-testid="partner-order-create-title"
          />
        </div>
        <div className={styles.field}>
          <label htmlFor="po-client">Клиент</label>
          <input
            id="po-client"
            name="clientName"
            required
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            data-testid="partner-order-create-client"
          />
        </div>
        <div className={styles.field}>
          <label htmlFor="po-phone">Телефон</label>
          <input
            id="po-phone"
            name="clientPhone"
            required
            autoComplete="tel"
            value={clientPhone}
            onChange={(e) => setClientPhone(e.target.value)}
            data-testid="partner-order-create-phone"
          />
        </div>
        <div className={styles.field}>
          <label htmlFor="po-address">Адрес</label>
          <textarea
            id="po-address"
            name="address"
            required
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            data-testid="partner-order-create-address"
          />
        </div>
        <div className={styles.field}>
          <label htmlFor="po-sum">Сумма, ₽</label>
          <input
            id="po-sum"
            name="sumRub"
            inputMode="numeric"
            value={sumRub}
            onChange={(e) => setSumRub(e.target.value)}
            data-testid="partner-order-create-sum"
          />
        </div>
        {variant.week ? (
          <div className={styles.field}>
            <label htmlFor="po-visit">Дата и время выезда</label>
            <input
              id="po-visit"
              name="visitAt"
              type="datetime-local"
              value={visitAt}
              onChange={(e) => setVisitAt(e.target.value)}
              data-testid="partner-order-create-visit"
            />
          </div>
        ) : null}
      </div>

      {error ? (
        <p className={styles.error} role="alert" data-testid="partner-order-create-error">
          {error}
        </p>
      ) : null}

      <div className={styles.actions}>
        <button type="submit" className={styles.primaryAction} disabled={busy} data-testid="partner-order-create-submit">
          Создать
        </button>
      </div>
    </form>
  );
}