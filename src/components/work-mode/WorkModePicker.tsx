"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { PartnerTaxonomyResponse } from "@/lib/types";
import {
  WORK_MODE_TURNKEY,
  WORK_MODE_TURNKEY_STAGES,
  WORK_MODE_TURNKEY_WORKS,
} from "@/lib/work-mode-core";
import {
  resolveCustomWorkKindId,
  serviceLabel,
  workModeCatalogSummary,
  workModeDraftFromServiceIds,
  workModeDraftIsValid,
  workModeDraftValidationError,
  workModeHomeHint,
  workModeKindChoices,
  workModeKindVisible,
  workModeKindsPrompt,
  workModeKindsSectionOpen,
  mergeWorkModeDraftFromServiceIds,
  workModeServiceIdsFromDraft,
  type WorkModeDraft,
} from "@/lib/work-mode-picker";
import { Button } from "@/components/ui/Button";
import styles from "./work-mode.module.css";

type Props = {
  taxonomy: PartnerTaxonomyResponse;
  serviceSpecializationIds: string[];
  onChange: (ids: string[]) => void;
  disabled?: boolean;
  showValidation?: boolean;
  testIdPrefix?: string;
  /** Подпись внизу экрана регистрации, как в прототипе. */
  registrationFootnote?: boolean;
  holdHeightRootRef?: React.RefObject<HTMLElement | null>;
};

function holdPageHeight(el: HTMLElement | null, root?: HTMLElement | null) {
  const hold = root ?? el?.closest("main");
  if (!hold || !(hold instanceof HTMLElement)) return;
  const slack = Math.max(
    0,
    document.documentElement.scrollHeight - (window.scrollY + window.innerHeight),
  );
  hold.style.alignContent = "start";
  hold.style.minHeight = `${Math.max(0, hold.getBoundingClientRect().height - slack)}px`;
}

function WmFold({
  open,
  children,
  testId,
}: {
  open: boolean;
  children: React.ReactNode;
  testId?: string;
}) {
  return (
    <div className={styles.wmFold} data-open={open || undefined} data-testid={testId}>
      <div className={styles.wmFoldIn}>{children}</div>
    </div>
  );
}

export function WorkModePicker({
  taxonomy,
  serviceSpecializationIds,
  onChange,
  disabled,
  showValidation = false,
  testIdPrefix = "wm",
  registrationFootnote = false,
  holdHeightRootRef,
}: Props) {
  const ownAddId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState<WorkModeDraft>(() =>
    workModeDraftFromServiceIds(serviceSpecializationIds),
  );

  useEffect(() => {
    setDraft((prev) => mergeWorkModeDraftFromServiceIds(prev, serviceSpecializationIds));
  }, [serviceSpecializationIds]);

  const publish = useCallback(
    (next: WorkModeDraft) => {
      setDraft(next);
      onChange(workModeServiceIdsFromDraft(next));
    },
    [onChange],
  );

  useLayoutEffect(() => {
    holdPageHeight(rootRef.current, holdHeightRootRef?.current ?? null);
  }, [
    draft.turnkey,
    draft.kindsOpen,
    draft.kinds.length,
    draft.q,
    draft.ownError,
    showValidation,
    holdHeightRootRef,
  ]);

  const kindsOn = workModeKindsSectionOpen(draft);
  const allKinds = useMemo(() => workModeKindChoices(taxonomy), [taxonomy]);
  const visibleKinds = useMemo(
    () => allKinds.filter((item) => workModeKindVisible(draft, item)),
    [allKinds, draft],
  );

  const turnkeyWorks = useMemo(
    () =>
      WORK_MODE_TURNKEY_WORKS.map((id) => serviceLabel(taxonomy.services, id)).filter(
        Boolean,
      ),
    [taxonomy.services],
  );
  const turnkeyStages = useMemo(
    () =>
      WORK_MODE_TURNKEY_STAGES.map(
        (id) => taxonomy.stages.find((x) => x.id === id)?.label ?? "",
      ).filter(Boolean),
    [taxonomy.stages],
  );

  const summary = workModeCatalogSummary(
    workModeServiceIdsFromDraft(draft),
    taxonomy,
    4,
  );
  const validationError = showValidation ? workModeDraftValidationError(draft) : "";

  const toggleTurnkey = () => {
    if (disabled) return;
    publish({ ...draft, turnkey: !draft.turnkey });
  };

  const toggleKindsSection = () => {
    if (disabled) return;
    const nextOpen = !kindsOn;
    publish({
      ...draft,
      kindsOpen: nextOpen,
      kinds: nextOpen ? draft.kinds : [],
      q: nextOpen ? draft.q : "",
      own: nextOpen ? draft.own : "",
      ownError: nextOpen ? "" : draft.ownError,
    });
  };

  const toggleKind = (id: string, checked: boolean) => {
    if (disabled) return;
    const kinds = checked
      ? [...new Set([...draft.kinds, id])]
      : draft.kinds.filter((x) => x !== id);
    publish({ ...draft, kinds });
  };

  const addOwn = () => {
    if (disabled) return;
    const res = resolveCustomWorkKindId(taxonomy, draft.own);
    if (!res.ok) {
      publish({ ...draft, ownError: res.error });
      return;
    }
    publish({
      ...draft,
      kinds: [...new Set([...draft.kinds, res.id])],
      own: "",
      ownError: "",
      q: "",
      kindsOpen: true,
    });
  };

  return (
    <div className={styles.wm} ref={rootRef} data-testid={`${testIdPrefix}-picker`}>
      <label
        className={`${styles.wmOpt} ${draft.turnkey ? styles.wmOptOn : ""}`}
        data-testid={`${testIdPrefix}-opt-turnkey`}
      >
        <input
          type="checkbox"
          checked={draft.turnkey}
          disabled={disabled}
          data-testid={`${testIdPrefix}-turnkey`}
          onChange={toggleTurnkey}
        />
        <span>
          <strong>Ремонт под ключ — от А до Я</strong>
          <small>
            Веду объект целиком. Все ремонтные работы и этапы отметим за вас.
          </small>
        </span>
      </label>

      <WmFold open={draft.turnkey} testId={`${testIdPrefix}-auto-fold`}>
        <div className={styles.wmAuto} data-testid={`${testIdPrefix}-auto`}>
          <p className={styles.wmLabel}>
            Отмечено автоматически: {turnkeyWorks.length} работ и {turnkeyStages.length}{" "}
            этапов
          </p>
          <details className={styles.wmDetails}>
            <summary>Что входит</summary>
            <div className={styles.wmTags}>
              {turnkeyWorks.map((w) => (
                <span key={w}>{w}</span>
              ))}
            </div>
            <p className={styles.wmSmall}>Этапы: {turnkeyStages.join(", ")}.</p>
          </details>
          <p className={styles.wmSmall}>
            Вас найдут по любой из этих работ и на любом этапе. Отмечать их по одной не
            нужно.
          </p>
        </div>
      </WmFold>

      <label
        className={`${styles.wmOpt} ${kindsOn ? styles.wmOptOn : ""}`}
        data-testid={`${testIdPrefix}-opt-kinds`}
      >
        <input
          type="checkbox"
          checked={kindsOn}
          disabled={disabled}
          data-testid={`${testIdPrefix}-kinds`}
          onChange={toggleKindsSection}
        />
        <span>
          <strong>Отдельные виды работ</strong>
          <small>
            Делаю свою часть: например, ставлю двери. Один вид или несколько.
          </small>
        </span>
      </label>

      <WmFold open={kindsOn} testId={`${testIdPrefix}-kinds-fold`}>
        <div className={styles.wmKinds} data-testid={`${testIdPrefix}-list`}>
          <div className={styles.wmKindsHead}>
            <p className={styles.wmLabel}>{workModeKindsPrompt(draft)}</p>
            <input
              type="search"
              className={styles.wmSearch}
              value={draft.q}
              disabled={disabled}
              placeholder="Найти: двери, плитка…"
              aria-label="Найти вид работ"
              onChange={(e) => {
                const next = { ...draft, q: e.target.value };
                setDraft(next);
                onChange(workModeServiceIdsFromDraft(next));
              }}
            />
          </div>
          <div className={styles.wmChips}>
            {allKinds.map((item) => {
              const visible = workModeKindVisible(draft, item);
              const checked = draft.kinds.includes(item.id);
              return (
                <label
                  key={item.id}
                  className={`${styles.wmChip} ${visible ? "" : styles.wmChipHidden}`}
                  data-wm-chip={item.id}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={disabled}
                    onChange={(e) => toggleKind(item.id, e.target.checked)}
                  />
                  <span>{item.label}</span>
                </label>
              );
            })}
          </div>
          {visibleKinds.length === 0 ? (
            <p className={styles.wmSmall}>
              Ничего не найдено. Добавьте свой вариант ниже.
            </p>
          ) : null}
          <div className={styles.wmOwn}>
            <input
              type="text"
              maxLength={80}
              value={draft.own}
              disabled={disabled}
              placeholder="Свой вариант: например, монтаж перегородок"
              aria-label="Свой вариант вида работ"
              onChange={(e) => {
                const next = { ...draft, own: e.target.value, ownError: "" };
                setDraft(next);
                onChange(workModeServiceIdsFromDraft(next));
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addOwn();
                }
              }}
            />
            <Button
              type="button"
              variant="secondary"
              disabled={disabled}
              data-testid={`${testIdPrefix}-own-add`}
              id={ownAddId}
              onClick={addOwn}
            >
              Добавить
            </Button>
          </div>
          {draft.ownError ? (
            <p className={styles.fieldError} role="alert">
              {draft.ownError}
            </p>
          ) : null}
        </div>
      </WmFold>

      <WmFold open={summary.has} testId={`${testIdPrefix}-result-fold`}>
        <div
          className={styles.wmResult}
          data-testid={`${testIdPrefix}-preview`}
          aria-live="polite"
        >
          <p className={styles.wmLabel}>Так вас увидят в каталоге клиенты и партнёры</p>
          <strong>{summary.short}</strong>
          {summary.extra ? <span>{summary.extra}</span> : null}
          <small>Главная в кабинете: {workModeHomeHint(draft)}.</small>
        </div>
      </WmFold>

      {validationError ? (
        <p
          className={`${styles.fieldError} ${styles.wmError}`}
          role="alert"
          data-testid={`${testIdPrefix}-error`}
        >
          {validationError}
        </p>
      ) : null}

      {registrationFootnote ? (
        <p className={styles.registrationFootnote}>
          Ответ можно изменить позже: Профиль → «Как вы работаете».
        </p>
      ) : null}
    </div>
  );
}

export function workModePickerReady(draftIds: string[]): boolean {
  return workModeDraftIsValid(workModeDraftFromServiceIds(draftIds));
}