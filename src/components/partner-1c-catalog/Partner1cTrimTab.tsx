"use client";

import { useCallback, useEffect, useMemo, useState, type RefObject } from "react";
import { num } from "@/lib/partner-1c-catalog/text";
import { fetchPartnerTrimKits, savePartnerTrimKit } from "@/lib/partner-catalog-trim/api";
import {
  doorsWithoutOnecTrim,
  formatTrimOnecPrice,
  initialTrimKitDoorSelection,
  linkedTrimDoorKeys,
  oneCTrimDoorKeys,
  sortDoorsForKitEditor,
  sortTrimKitsForList,
  trimDoorLine,
  trimKitDoorSummary,
  trimKitItemsLine,
  trimKitPathLabel,
  trimKitPositionCountLabel,
  trimKitSourceLabel,
  trimKitStatusPresentation,
  trimOnecDoorItemCountLabel,
  trimOnecDoorTitle,
} from "@/lib/partner-catalog-trim/presentation";
import type {
  TrimCatalogDoorWire,
  TrimKitOnecDoorWire,
  TrimKitWire,
  TrimKitsOnecWire,
} from "@/lib/partner-catalog-trim/types";
import { PcIconArrowLeft } from "./Partner1cIcons";

type Props = {
  onOpenKit: (id: string) => void;
  openKitId: string;
  onCloseKit: () => void;
  scrollAnchorRef?: RefObject<HTMLElement | null>;
  refreshEpoch?: number;
};

export function Partner1cTrimTab({
  onOpenKit,
  openKitId,
  onCloseKit,
  scrollAnchorRef,
  refreshEpoch = 0,
}: Props) {
  const [kits, setKits] = useState<TrimKitWire[]>([]);
  const [doors, setDoors] = useState<TrimCatalogDoorWire[]>([]);
  const [oneC, setOneC] = useState<TrimKitsOnecWire | undefined>();
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [selectedDoors, setSelectedDoors] = useState<string[]>([]);
  const [openOnecDoorKey, setOpenOnecDoorKey] = useState("");

  const doorsByKey = useMemo(() => new Map(doors.map((d) => [d.key, d])), [doors]);
  const oneCKeys = useMemo(() => oneCTrimDoorKeys(oneC), [oneC]);
  const manualDoors = useMemo(() => doorsWithoutOnecTrim(doors, oneCKeys), [doors, oneCKeys]);

  const scrollTop = useCallback(() => {
    scrollAnchorRef?.current?.scrollIntoView?.({ behavior: "smooth", block: "start" });
  }, [scrollAnchorRef]);

  const load = useCallback(async () => {
    setLoading(true);
    setListError(null);
    try {
      const res = await fetchPartnerTrimKits();
      setKits(res.kits);
      setDoors(res.doors);
      setOneC(res.oneC);
    } catch {
      setListError("Не удалось загрузить комплекты погонажа.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, refreshEpoch]);

  const openKit = useMemo(
    () => kits.find((k) => k.id === openKitId) ?? null,
    [kits, openKitId],
  );

  const openOnecDoor = useMemo((): TrimKitOnecDoorWire | null => {
    if (!openOnecDoorKey || !oneC?.doors?.length) return null;
    return oneC.doors.find((d) => d.key === openOnecDoorKey) ?? null;
  }, [oneC, openOnecDoorKey]);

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
    () => manualDoors.filter((d) => !linkedKeys.has(d.key)),
    [manualDoors, linkedKeys],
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
      scrollTop();
    } catch {
      setSaveError("Не удалось сохранить привязку.");
    } finally {
      setSaving(false);
    }
  };

  if (openOnecDoor) {
    return (
      <section className="panel pc-own" data-testid="pc-trim-onec-door">
        <button
          type="button"
          className="linkbtn pc-back"
          onClick={() => {
            setOpenOnecDoorKey("");
            scrollTop();
          }}
        >
          <PcIconArrowLeft /> Назад к погонажу
        </button>
        <h2>{trimOnecDoorTitle(openOnecDoor)}</h2>
        <p>
          <span className="pill good">Из 1С</span>
        </p>
        <ul className="pc-trim-items">
          {openOnecDoor.items.map((item) => (
            <li key={item.name}>
              <span>{item.name}</span>
              <b>{formatTrimOnecPrice(item.price)}</b>
            </li>
          ))}
        </ul>
        <p className="muted">
          Состав берётся из 1С. Чтобы изменить, поправьте «Комплектующие» в 1С и загрузите выгрузку.
        </p>
      </section>
    );
  }

  if (openKit) {
    const selected = new Set(selectedDoors);
    const doorOrder = sortDoorsForKitEditor(manualDoors, selected);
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

  const onecDoors = oneC?.doors ?? [];
  const showManualBlock = kits.length > 0 || freeDoors.length > 0;

  return (
    <>
      {onecDoors.length ? (
        <section className="panel pc-own pc-trim" data-testid="pc-trim-onec">
          <h2>Погонаж из 1С</h2>
          <p className="muted">
            Комплект записан в 1С у {num(oneC?.doorsWithKit ?? 0)} из {num(oneC?.doorsTotal ?? 0)}{" "}
            дверей. Подтверждать не нужно.
          </p>
          <details>
            <summary>Посмотреть по дверям</summary>
            <ul className="pc-trim-list">
              {onecDoors.map((d) => (
                <li key={d.key}>
                  <button
                    type="button"
                    data-testid={`pc-trim-door-${d.key}`}
                    onClick={() => {
                      setOpenOnecDoorKey(d.key);
                      scrollTop();
                    }}
                  >
                    <span>
                      <b>{trimOnecDoorTitle(d)}</b>
                      <small>{trimOnecDoorItemCountLabel(d.items.length)}</small>
                    </span>
                    <span className="pill good">Из 1С</span>
                  </button>
                </li>
              ))}
            </ul>
            {onecDoors.length < (oneC?.doorsWithKit ?? 0) ? (
              <p className="muted">В списке показаны {onecDoors.length} дверей с комплектом из 1С.</p>
            ) : null}
          </details>
        </section>
      ) : null}

      {showManualBlock ? (
        <section className="panel pc-own pc-trim" data-testid="pc-trim">
          <h2>Двери без комплекта в 1С</h2>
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
      ) : loading ? (
        <p className="muted">Загрузка…</p>
      ) : listError ? (
        <p className="notice accent" role="alert">
          {listError}
        </p>
      ) : null}
    </>
  );
}