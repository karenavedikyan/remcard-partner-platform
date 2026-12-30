"use client";

import { useEffect, useId, useRef, useState } from "react";
import { IcCheck, IcInfo } from "@/components/doorCalculator/DoorWizardIcons";
import { Button } from "@/components/ui/Button";
import { canonicalizeRuContactPhone, formatPhoneInput } from "@/lib/contact-phone-display";
import {
  parseDoorOrderTotalInput,
  DOOR_ORDER_FORM_CREATE_LATER_HINT,
  validateDoorOrderForm,
  type DoorOrderFormFields,
} from "@/lib/organization-door-quotes/order-logic";
import { DoorOrderDialogClose } from "./DoorOrderDialogClose";
import styles from "./door-quotes-desk.module.css";

type Props = {
  open: boolean;
  mode: "create" | "edit";
  orderNo: number | null;
  initial: DoorOrderFormFields;
  clientSuggestions: string[];
  saving?: boolean;
  serverError?: string | null;
  onClose: () => void;
  onSubmit: (body: { client: string; phone: string; title: string; total: number }) => void;
};

export function DoorOrderFormDialog({
  open,
  mode,
  orderNo,
  initial,
  clientSuggestions,
  saving,
  serverError,
  onClose,
  onSubmit,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const listId = useId();
  const [fields, setFields] = useState<DoorOrderFormFields>(initial);
  const [contactError, setContactError] = useState<string | null>(null);
  const [titleError, setTitleError] = useState<string | null>(null);
  const [totalError, setTotalError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setFields(initial);
    setContactError(null);
    setTitleError(null);
    setTotalError(null);
  }, [open, initial]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
    }
    if (!open && dialog.open) {
      if (typeof dialog.close === "function") dialog.close();
      else dialog.removeAttribute("open");
    }
  }, [open]);

  const heading =
    mode === "create" ? "Новый заказ" : orderNo != null ? `Заказ № ${orderNo}` : "Заказ";
  const submitLabel = mode === "create" ? "Создать заказ" : "Сохранить";

  return (
    <dialog
      ref={dialogRef}
      className={styles.orderDialog}
      aria-labelledby={titleId}
      data-testid="ch-o-order-form"
      onClose={onClose}
    >
      <form
        className={styles.orderDialogBody}
        onSubmit={(e) => {
          e.preventDefault();
          const errors = validateDoorOrderForm(fields);
          setContactError(errors.contact ?? null);
          setTitleError(errors.title ?? null);
          if (errors.contact || errors.title) return;
          const total = parseDoorOrderTotalInput(fields.total);
          if (Number.isNaN(total)) {
            setTotalError("Сумма должна быть неотрицательным числом.");
            return;
          }
          setTotalError(null);
          const phoneRaw = fields.phone.trim();
          const phone = phoneRaw ? canonicalizeRuContactPhone(phoneRaw) || phoneRaw : "";
          onSubmit({
            client: fields.client.trim(),
            phone,
            title: fields.title.trim(),
            total,
          });
        }}
      >
        <header className={styles.orderDialogHead}>
          <h2 id={titleId}>{heading}</h2>
          <DoorOrderDialogClose onClick={onClose} />
        </header>
        <label className={styles.orderField}>
          <span>Клиент</span>
          <input
            list={listId}
            value={fields.client}
            placeholder="Имя"
            autoComplete="name"
            disabled={saving}
            data-testid="ch-o-form-client"
            onChange={(e) => setFields((prev) => ({ ...prev, client: e.target.value }))}
          />
          <datalist id={listId}>
            {clientSuggestions.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </label>
        <label className={styles.orderField}>
          <span>Телефон</span>
          <input
            value={fields.phone}
            placeholder="+7"
            autoComplete="tel"
            inputMode="tel"
            disabled={saving}
            data-testid="ch-o-form-phone"
            onChange={(e) =>
              setFields((prev) => ({ ...prev, phone: formatPhoneInput(e.target.value) }))
            }
          />
        </label>
        {contactError ? (
          <p className={styles.orderFormError} role="alert" data-testid="ch-o-form-contact-error">
            {contactError}
          </p>
        ) : null}
        <label className={styles.orderField}>
          <span>Что делаем</span>
          <input
            type="text"
            value={fields.title}
            placeholder="Например, двери с установкой"
            disabled={saving}
            data-testid="ch-o-form-title"
            onChange={(e) => setFields((prev) => ({ ...prev, title: e.target.value }))}
          />
        </label>
        {titleError ? (
          <p className={styles.orderFormError} role="alert" data-testid="ch-o-form-title-error">
            {titleError}
          </p>
        ) : null}
        <label className={styles.orderField}>
          <span>Сумма, ₽</span>
          <input
            value={fields.total}
            inputMode="numeric"
            placeholder="Можно указать позже"
            disabled={saving}
            data-testid="ch-o-form-total"
            onChange={(e) => setFields((prev) => ({ ...prev, total: e.target.value }))}
          />
        </label>
        {totalError ? (
          <p className={styles.orderFormError} role="alert">
            {totalError}
          </p>
        ) : null}
        {serverError ? (
          <p className={styles.orderFormError} role="alert" data-testid="ch-o-form-server-error">
            {serverError}
          </p>
        ) : null}
        {mode === "create" ? (
          <p className={styles.orderFormHint} data-testid="ch-o-form-later-hint">
            <IcInfo className="i" aria-hidden />
            <span>{DOOR_ORDER_FORM_CREATE_LATER_HINT}</span>
          </p>
        ) : null}
        <div className={styles.orderDialogFoot}>
          <Button
            type="submit"
            variant="primary"
            className={styles.newOrder}
            disabled={saving}
            data-testid="ch-o-form-submit"
          >
            <IcCheck width={20} height={20} aria-hidden />
            {submitLabel}
          </Button>
        </div>
      </form>
    </dialog>
  );
}