"use client";

import { useCallback, useEffect, useMemo, useState, type RefObject } from "react";
import { fetchPartnerTrimKits, savePartnerTrimKit } from "@/lib/partner-catalog-trim/api";
import {
  initialTrimKitDoorSelection,
  linkedTrimDoorKeys,
  sortDoorsForKitEditor,
  sortTrimKitsForList,
  trimDoorLine,
  trimKitDoorSummary,
  trimKitItemsLine,
  trimKitPathLabel,
  trimKitPositionCountLabel,
  trimKitSourceLabel,
  trimKitStatusPresentation,
} from "@/lib/partner-catalog-trim/presentation";
import type { TrimCatalogDoorWire, TrimKitWire } from "@/lib/partner-catalog-trim/types";
import { PcIconArrowLeft } from "./Partner1cIcons";

type Props = {
  onOpenKit: (id: string) => void;
  openKitId: string;
  onCloseKit: () => void;
  scrollAnchorRef?: RefObject<HTMLElement | null>;
};

export function Partner1cTrimTab({ onOpenKit, openKitId, onCloseKit, scrollAnchorRef }: Props) {
  const [kits, setKits] = useState<TrimKitWire[]>([]);
  const [doors, setDoors] = useState<TrimCatalogDoorWire[]>([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [selectedDoors, setSelectedDoors] = useState<string[]>([]);

  const doorsByKey = useMemo(() => new Map(doors.map((d) => [d.key, d])), [doors]);

  const load = useCallback(async () => {
    setLoading(true);
    setListError(null);
    try {
      const res = await fetchPartnerTrimKits();
      setKits(res.kits);
      setDoors(res.doors);
    } catch {
      setListError("Не удалось загрузить комплекты погонажа.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openKit = useMemo(
    () => kits.find((k) => k.id === openKitId) ?? null,
    [kits, openKitId],
  );

  useEffect(() => {
    setSaveError(null);
    if (!openKit) {
      setSelectedDoors([]);
      return;
    }
    setSelectedDoors(initialTrimKitDoorSelection(openKit));
  }, [openKit?.id]);

  const sortedKits = useMemo(() => sortTrimKitsForList(kits), [kits]);
  const waitCount = kits.filter((k) => k.status === "check").length;
  const linkedKeys = useMemo(() => linkedTrimDoorKeys(kits), [kits]);
  const freeDoors = useMemo(
    () => doors.filter((d) => !linkedKeys.has(d.key)),
    [doors, linkedKeys],
  );

  const toggleDoor = (key: string) => {
    setSelectedDoors((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  };

  const handleSave = async () => {
    if (!openKit) return;
    setSaving(true);
    setSaveError(null);
    try {
      await savePartnerTrimKit(openKit.id, { doorKeys: selectedDoors });
      setSavedNotice("Сохранено. Следующий обмен эту привязку не изменит.");
      await load();
      onCloseKit();
      scrollAnchorRef?.current?.scrollIntoView?.({ behavior: "smooth", block: "start" });
    } catch {
      setSaveError("Не удалось сохранить привязку.");
    } finally {
      setSaving(false);
    }
  };

  if (openKit) {
    const selected = new Set(selectedDoors);
    const doorOrder = sortDoorsForKitEditor(doors, selected);
    return (
      <section className="panel pc-own" data-testid="pc-trim-kit">
        <button type="button" className="linkbtn pc-back" onClick={onCloseKit}>
          <PcIconArrowLeft /> Ко всем комплектам
        </button>
        <h2>{openKit.title}</h2>
        <p className="muted">{trimKitPathLabel(openKit.path)}</p>
        <p>{trimKitItemsLine(openKit)}</p>
        <h3>К каким дверям подходит</h3>
        <p className="muted">{openKit.why}.</p>
        <div className="pc-trim-doors">
          {doorOrder.map((d) => (
            <label key={d.key}>
              <input
                type="checkbox"
                data-trim-door={d.key}
                checked={selected.has(d.key)}
                onChange={() => toggleDoor(d.key)}
              />
              <span>
                {d.name}
                <small>{d.color}</small>
              </span>
            </label>
          ))}
        </div>
        {saveError ? (
          <p className="notice accent" role="alert" data-testid="pc-trim-save-error">
            {saveError}
          </p>
        ) : null}
        <button
          type="button"
          className="btn primary"
          data-testid="pc-trim-save"
          disabled={saving}
          onClick={() => void handleSave()}
        >
          Подтвердить
        </button>
      </section>
    );
  }

  return (
    <section className="panel pc-own pc-trim" data-testid="pc-trim">
      <h2>Погонаж к дверям</h2>
      {savedNotice ? (
        <p className="notice" data-testid="pc-trim-saved-notice">
          {savedNotice}
        </p>
      ) : null}
      <p className="muted">
        {waitCount
          ? `Проверьте комплекты: ${waitCount}.`
          : "Все комплекты проверены."}{" "}
        Дверей без погонажа: {freeDoors.length}.
      </p>

      {listError ? (
        <p className="notice accent" role="alert">
          {listError}{" "}
          <button type="button" className="btn pc-btn-sm" onClick={() => void load()}>
            Повторить
          </button>
        </p>
      ) : null}

      {loading ? <p className="muted">Загрузка…</p> : null}

      <ul className="pc-trim-list">
        {sortedKits.map((k) => {
          const status = trimKitStatusPresentation(k);
          const pillClass = status.tone ? `pill ${status.tone}` : "pill";
          return (
            <li key={k.id}>
              <button
                type="button"
                data-testid={`pc-trim-${k.id}`}
                onClick={() => onOpenKit(k.id)}
              >
                <span>
                  <b>{k.title}</b>
                  <small>
                    {trimKitSourceLabel(k.source)} · {trimKitPositionCountLabel(k.items.length)}
                  </small>
                  <small>{trimKitDoorSummary(k.doorKeys, doorsByKey)}</small>
                </span>
                <span className={pillClass}>{status.text}</span>
              </button>
            </li>
          );
        })}
      </ul>

      {freeDoors.length ? (
        <details>
          <summary>Двери без погонажа · {freeDoors.length}</summary>
          <p>{freeDoors.map((d) => trimDoorLine(d)).join("; ")}</p>
          <p className="muted">В расчёте погонаж для них выбирают вручную.</p>
        </details>
      ) : null}
    </section>
  );
}