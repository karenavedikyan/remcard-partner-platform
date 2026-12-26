'use client';

import { useCallback, useEffect, useState } from 'react';
import type { DoorRateItem } from '@/lib/doorCalculator/partner-door-rates';
import { savePartnerDoorRates } from '@/lib/doorCalculator/partner-door-rates';

type Props = {
  items: DoorRateItem[];
  canEdit: boolean;
  onBack: () => void;
  onSaved: (items: DoorRateItem[], canEdit: boolean) => void;
};

export function DoorOrganizationRates({ items, canEdit, onBack, onSaved }: Props) {
  const [draft, setDraft] = useState(() => items.map((i) => ({ ...i })));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDraft(items.map((i) => ({ ...i })));
  }, [items]);

  const save = useCallback(async () => {
    if (!canEdit) return;
    setSaving(true);
    setError(null);
    try {
      const next = await savePartnerDoorRates(
        draft.map((row) => ({
          code: row.code,
          price: row.price,
        })),
      );
      onSaved(next.items, next.canEdit);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось сохранить');
    } finally {
      setSaving(false);
    }
  }, [canEdit, draft, onSaved]);

  return (
    <section className="scr" data-testid="door-rates-screen">
      <span className="eyebrow">Калькулятор дверей</span>
      <h1>Мои расценки</h1>
      <p className="lead">Это ваши цены для клиента. Исполнитель их не видит.</p>
      <br />
      <div className="card">
        <div className="shead rates-head">
          <span>Работа</span>
          <span>Единица</span>
          <span>Цена</span>
        </div>
        {draft.map((row) => (
          <div key={row.code} className="rates-row">
            <span>{row.name}</span>
            <span className="muted">{row.unit}</span>
            {canEdit ? (
              <input
                type="number"
                inputMode="decimal"
                placeholder="—"
                value={row.price ?? ''}
                onChange={(e) => {
                  const raw = e.target.value.trim();
                  setDraft((rows) =>
                    rows.map((r) =>
                      r.code === row.code
                        ? {
                            ...r,
                            price: raw ? parseFloat(raw.replace(',', '.')) : null,
                          }
                        : r,
                    ),
                  );
                }}
              />
            ) : (
              <span>{row.price != null ? `${row.price.toLocaleString('ru-RU')} ₽` : '—'}</span>
            )}
          </div>
        ))}
      </div>
      {error ? <p className="note note--warn">{error}</p> : null}
      <div className="rates-bar">
        <button type="button" className="btn btn--ghost btn--lg" onClick={onBack}>
          Назад
        </button>
        {canEdit ? (
          <button
            type="button"
            className="btn btn--primary btn--lg"
            disabled={saving}
            onClick={() => void save()}
          >
            Сохранить
          </button>
        ) : null}
      </div>
    </section>
  );
}