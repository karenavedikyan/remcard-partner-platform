"use client";

import { useEffect, useState } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtDialog } from "@/components/repair-projects/RtDialog";

type Props = {
  open: boolean;
  busy?: boolean;
  onClose: () => void;
  onSubmit: (body: { sum: number; date: string; comment: string }) => Promise<boolean>;
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function RepairProjectCustomerPaymentDialog({ open, busy, onClose, onSubmit }: Props) {
  const [sum, setSum] = useState("");
  const [date, setDate] = useState(todayIso());
  const [comment, setComment] = useState("");

  useEffect(() => {
    if (open) {
      setSum("");
      setDate(todayIso());
      setComment("");
    }
  }, [open]);

  return (
    <RtDialog open={open} title="Отметить оплату" onClose={onClose} busy={busy}>
      <form
        className="stack rt-dialog"
        onSubmit={(e) => {
          e.preventDefault();
          const amount = Math.round(Number(sum.replace(/\s/g, "").replace(",", ".")) || 0);
          if (amount < 1) return;
          void onSubmit({ sum: amount, date, comment: comment.trim() }).then((ok) => {
            if (ok) onClose();
          });
        }}
      >
        <label className="field">
          Сумма, ₽
          <input
            className="rt-num"
            inputMode="numeric"
            required
            value={sum}
            onChange={(e) => setSum(e.target.value)}
            data-testid="rt-payment-sum"
          />
        </label>
        <label className="field">
          Дата
          <input
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            data-testid="rt-payment-date"
          />
        </label>
        <label className="field">
          Комментарий
          <textarea
            rows={2}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Необязательно"
          />
        </label>
        <p className="small muted">
          Вы вносите сумму и дату, заказчик видит запись у себя. RemCard деньги не проводит.
        </p>
        <div className="row">
          <RtButton type="submit" variant="primary" disabled={busy} data-testid="rt-payment-save">
            Сохранить
          </RtButton>
          <RtButton type="button" variant="ghost" disabled={busy} onClick={onClose}>
            Отмена
          </RtButton>
        </div>
      </form>
    </RtDialog>
  );
}