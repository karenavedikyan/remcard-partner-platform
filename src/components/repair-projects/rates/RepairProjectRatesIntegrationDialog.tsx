"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtDialog } from "@/components/repair-projects/RtDialog";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RATES_INTEGRATION_OPTIONS } from "@/lib/repair-projects/rates-logic";
import type {
  PostRepairProjectRatesIntegrationBody,
  RepairRatesIntegrationProgram,
} from "@/lib/repair-projects/rates-types";

type Props = {
  open: boolean;
  initialProgram: RepairRatesIntegrationProgram;
  busy?: boolean;
  onClose: () => void;
  onSubmit: (body: PostRepairProjectRatesIntegrationBody) => void | Promise<void>;
};

export function RepairProjectRatesIntegrationDialog({
  open,
  initialProgram,
  busy,
  onClose,
  onSubmit,
}: Props) {
  const [program, setProgram] = useState<RepairRatesIntegrationProgram>(initialProgram);
  const [version, setVersion] = useState("");
  const [contact, setContact] = useState("");
  const [note, setNote] = useState("");
  const [syncRates, setSyncRates] = useState(true);
  const [syncGoods, setSyncGoods] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const programLabel = useMemo(
    () => RATES_INTEGRATION_OPTIONS.find((x) => x.id === program)?.label ?? program,
    [program],
  );

  const versionPlaceholder =
    program === "1c"
      ? "Например: 1С:УНФ 3.0"
      : program === "other"
        ? "Например: Битрикс24"
        : "Необязательно";

  useEffect(() => {
    if (!open) return;
    setProgram(initialProgram);
    setVersion("");
    setContact("");
    setNote("");
    setSyncRates(true);
    setSyncGoods(false);
    setErr(null);
  }, [open, initialProgram]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = contact.trim();
    if (!trimmed) {
      setErr("Укажите телефон или Telegram");
      return;
    }
    setErr(null);
    void onSubmit({
      program,
      programLabel,
      version: version.trim() || null,
      contact: trimmed,
      note: note.trim() || null,
      syncRates,
      syncGoods,
    });
  };

  return (
    <RtDialog
      open={open}
      title="Заявка на интеграцию"
      onClose={onClose}
      busy={busy}
      testId="rt-integ-dialog"
    >
      <form className="stack rt-dialog rt-integdlg" data-testid="rt-integ-form" onSubmit={submit}>
        <label className="field">
          <span>Программа</span>
          <select
            name="prog"
            value={program}
            onChange={(e) => setProgram(e.target.value as RepairRatesIntegrationProgram)}
          >
            {RATES_INTEGRATION_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Название и версия, если знаете</span>
          <input
            name="ver"
            maxLength={80}
            placeholder={versionPlaceholder}
            value={version}
            onChange={(e) => setVersion(e.target.value)}
            data-rt-autofocus
          />
        </label>
        <fieldset className="rt-assign-block">
          <legend>Что передавать в RemCard</legend>
          <label className="rt-check">
            <input type="checkbox" checked={syncRates} onChange={(e) => setSyncRates(e.target.checked)} />
            <span>Расценки на работы</span>
          </label>
          <label className="rt-check">
            <input type="checkbox" checked={syncGoods} onChange={(e) => setSyncGoods(e.target.checked)} />
            <span>Материалы и цены</span>
          </label>
        </fieldset>
        <label className="field">
          <span>Как с вами связаться</span>
          <input
            name="contact"
            required
            maxLength={80}
            placeholder="Телефон или Telegram"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            data-testid="rt-integ-contact"
          />
        </label>
        <label className="field">
          <span>Комментарий</span>
          <textarea
            name="note"
            rows={2}
            maxLength={300}
            placeholder="Что важно учесть"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>
        <small className="muted">
          Заявка бесплатная. Сроки и способ подключения менеджер RemCard согласует с вами после разбора.
        </small>
        {err ? (
          <p className="field-error" role="alert">
            {err}
          </p>
        ) : null}
        <div className="rt-dialog-foot">
          <RtButton type="button" variant="ghost" onClick={onClose}>
            Отмена
          </RtButton>
          <RtButton type="submit" variant="primary" disabled={busy} data-testid="rt-integ-save">
            <RtIconByName name="send" />
            Отправить заявку
          </RtButton>
        </div>
      </form>
    </RtDialog>
  );
}