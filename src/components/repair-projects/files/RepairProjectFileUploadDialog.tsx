"use client";

import { useEffect, useState } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtDialog } from "@/components/repair-projects/RtDialog";
import { RepairProjectShowCustomerToggle } from "@/components/repair-projects/shared/RepairProjectShowCustomerToggle";

type Props = {
  open: boolean;
  busy?: boolean;
  onClose: () => void;
  onSubmit: (input: {
    file: File;
    name: string;
    kind: string;
    date: string;
    showToCustomer: boolean;
  }) => Promise<boolean>;
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function RepairProjectFileUploadDialog({ open, busy, onClose, onSubmit }: Props) {
  const [name, setName] = useState("");
  const [kind, setKind] = useState("Документ");
  const [date, setDate] = useState(todayIso());
  const [showToCustomer, setShowToCustomer] = useState(false);
  const [file, setFile] = useState<File | null>(null);

  useEffect(() => {
    if (open) {
      setName("");
      setKind("Документ");
      setDate(todayIso());
      setShowToCustomer(false);
      setFile(null);
    }
  }, [open]);

  return (
    <RtDialog open={open} title="Добавить файл" onClose={onClose} busy={busy}>
      <form
        className="stack rt-dialog"
        onSubmit={(e) => {
          e.preventDefault();
          if (!file || !name.trim()) return;
          void onSubmit({
            file,
            name: name.trim(),
            kind: kind.trim() || "Документ",
            date,
            showToCustomer,
          }).then((ok) => {
            if (ok) onClose();
          });
        }}
      >
        <label className="field">
          Файл
          <input
            type="file"
            required
            accept=".pdf,.docx,.xlsx,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              setFile(f);
              if (f && !name.trim()) setName(f.name);
            }}
            data-testid="rt-file-input"
          />
        </label>
        <label className="field">
          Название
          <input required value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="field">
          Тип
          <input value={kind} onChange={(e) => setKind(e.target.value)} placeholder="Документ" />
        </label>
        <label className="field">
          Дата
          <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <RepairProjectShowCustomerToggle
          checked={showToCustomer}
          onChange={setShowToCustomer}
        />
        <p className="small muted">
          Заказчик увидит файл, если отметить «Показать заказчику». До 10 МБ, PDF/DOCX/XLSX/JPEG/PNG.
        </p>
        <div className="row">
          <RtButton type="submit" variant="primary" disabled={busy || !file} data-testid="rt-file-save">
            Загрузить
          </RtButton>
          <RtButton type="button" variant="ghost" disabled={busy} onClick={onClose}>
            Отмена
          </RtButton>
        </div>
      </form>
    </RtDialog>
  );
}