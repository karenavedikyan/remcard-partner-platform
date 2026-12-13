"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { RepairPathIcon } from "@/lib/repair-path/icons";
import { repairPathNameHit, repairPathSearchHit } from "@/lib/repair-path/search";
import {
  buildRepairPathIndex,
  repairPathItem,
  type RepairPathIndex,
  type RepairPathSet,
} from "@/lib/repair-path/taxonomy-index";
import {
  emitRepairPathChange,
  repairPathSelectionFromDraft,
  repairPathSelectionTotal,
  repairPathStageOrdinals,
  toggleRepairPathId,
  tryAddOwnDirection,
  type RepairPathChange,
  type RepairPathExtraItem,
} from "@/lib/repair-path/selection";
import { isOwnDirectionPending } from "@/lib/own-directions";
import type { OwnDirection, OwnDirectionKind, PartnerTaxonomyResponse } from "@/lib/types";
import "./repair-path.global.css";

const SET_LABELS: Record<RepairPathSet, string> = {
  services: "Услуги",
  products: "Товары",
};

function ownFieldCopy(
  multi: boolean,
  kind: OwnDirectionKind,
): [label: string, placeholder: string, inputLabel: string] {
  if (kind === "PRODUCT") {
    return [
      "Нет вашего товара?",
      "Напишите свой, например: лепнина",
      "Свой товар",
    ];
  }
  if (multi) {
    return [
      "Нет вашей услуги?",
      "Напишите свою, например: монтаж перегородок",
      "Своя услуга",
    ];
  }
  return [
    "Нет вашей специальности?",
    "Напишите свою, например: мастер по бассейнам",
    "Своя специальность",
  ];
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

function FindIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden>
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}

export type RepairPathPickerProps = {
  taxonomy: PartnerTaxonomyResponse;
  sets?: RepairPathSet[];
  productCategoryIds: string[];
  serviceSpecializationIds: string[];
  ownDirections: OwnDirection[];
  extra?: RepairPathExtraItem[];
  disabled?: boolean;
  offStageIds?: string[];
  ownMark?: string;
  onChange: (change: RepairPathChange) => void;
  actionLabel?: string;
  onAction?: () => void;
  testIdPrefix?: string;
};

export function RepairPathPicker({
  taxonomy,
  sets: setsProp,
  productCategoryIds,
  serviceSpecializationIds,
  ownDirections,
  extra = [],
  disabled,
  offStageIds = [],
  ownMark = "на проверке",
  onChange,
  actionLabel,
  onAction,
  testIdPrefix = "rp",
}: RepairPathPickerProps) {
  const sets = useMemo(
    () => setsProp ?? (["services"] as RepairPathSet[]),
    [setsProp],
  );
  const multi = sets.length > 1;
  const index = useMemo(() => buildRepairPathIndex(taxonomy), [taxonomy]);
  const selection = useMemo(
    () =>
      repairPathSelectionFromDraft({
        productCategoryIds,
        serviceSpecializationIds,
        ownDirections,
        extra,
      }),
    [productCategoryIds, serviceSpecializationIds, ownDirections, extra],
  );

  const [tab, setTab] = useState<RepairPathSet>(sets[0]!);
  const [ownKind, setOwnKind] = useState<OwnDirectionKind>(
    sets[0] === "products" ? "PRODUCT" : "SERVICE",
  );
  const [curStageId, setCurStageId] = useState("");
  const [openBlockId, setOpenBlockId] = useState("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [peekStages, setPeekStages] = useState<string[]>([]);
  const [statusMsg, setStatusMsg] = useState("");
  const [statusErr, setStatusErr] = useState(false);
  const [ownInput, setOwnInput] = useState("");
  const panelRef = useRef<HTMLElement>(null);
  const findId = useId();

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(search), 450);
    return () => window.clearTimeout(t);
  }, [search]);

  const isFind = debouncedSearch.trim().length > 0;
  const flat = isFind || curStageId !== "";

  const copy = multi
    ? {
        title: "На каких этапах вы нужны?",
        sub: "Отметьте товары и услуги, этапы загорятся",
        hint: "Откройте раздел и отметьте, что предлагаете. Можно несколько.",
        none: "Такого в списке нет.",
        fill: "Добавить своё",
        need: "Отметьте хотя бы один товар или услугу.",
      }
    : {
        title: "Где вы работаете?",
        sub: "Выберите специальность, этапы загорятся",
        hint: "Откройте раздел и отметьте свою специальность. Можно несколько.",
        none: "Такой специальности в списке нет.",
        fill: "Добавить свою",
        need: "Выберите хотя бы одну специальность.",
      };

  const stageHitCounts = useMemo(() => {
    const hb: Record<string, number> = {};
    if (!isFind) return hb;
    const q = debouncedSearch;
    for (const row of index.items.values()) {
      if (!repairPathSearchHit(row.searchText, q)) continue;
      for (const sid of row.stageIds) hb[sid] = (hb[sid] ?? 0) + 1;
    }
    return hb;
  }, [debouncedSearch, index.items, isFind]);

  const selectedStageCounts = useMemo(() => {
    const mine: Record<string, number> = {};
    for (const id of selection.serviceSpecializationIds) {
      const row = repairPathItem(index, "services", id);
      row?.stageIds.forEach((sid) => {
        mine[sid] = (mine[sid] ?? 0) + 1;
      });
    }
    for (const id of selection.productCategoryIds) {
      const row = repairPathItem(index, "products", id);
      row?.stageIds.forEach((sid) => {
        mine[sid] = (mine[sid] ?? 0) + 1;
      });
    }
    return mine;
  }, [index, selection.productCategoryIds, selection.serviceSpecializationIds]);

  const navigatedStages = Object.keys(selectedStageCounts).length;
  const stageCount = index.stages.length;

  const applySelection = useCallback(
    (next: typeof selection, message?: string, isErr = false) => {
      onChange(emitRepairPathChange(index, next));
      setStatusMsg(message ?? "");
      setStatusErr(isErr);
    },
    [index, onChange],
  );

  const chipSelected = (set: RepairPathSet, id: string) =>
    set === "products"
      ? selection.productCategoryIds.includes(id)
      : selection.serviceSpecializationIds.includes(id);

  const toggleChip = (set: RepairPathSet, id: string) => {
    if (disabled) return;
    const next = { ...selection, ownDirections: [...selection.ownDirections], extra: [...selection.extra] };
    if (set === "products") {
      next.productCategoryIds = toggleRepairPathId(selection.productCategoryIds, id);
    } else {
      next.serviceSpecializationIds = toggleRepairPathId(selection.serviceSpecializationIds, id);
    }
    applySelection(next);
  };

  const headerTitle = useMemo(() => {
    if (!navigatedStages) return copy.title;
    if (navigatedStages === stageCount) {
      return multi ? "Вы нужны на всех этапах" : "Вы работаете на всех этапах";
    }
    return `Ваши этапы: ${navigatedStages} из ${stageCount}`;
  }, [copy.title, multi, navigatedStages, stageCount]);

  const headerSub = useMemo(() => {
    if (isFind) {
      const hits = [...index.items.values()].filter((row) =>
        repairPathSearchHit(row.searchText, debouncedSearch),
      ).length;
      return hits ? `Найдено: ${hits}. Этапы подсвечены` : "Ничего не найдено";
    }
    if (navigatedStages) return `Выбрано: ${repairPathSelectionTotal(selection)}`;
    return copy.sub;
  }, [copy.sub, debouncedSearch, index.items, isFind, navigatedStages, selection]);

  const statusLine = useMemo(() => {
    if (statusMsg) return statusMsg;
    const total = repairPathSelectionTotal(selection);
    if (!total) return copy.hint;
    const st = emitRepairPathChange(index, selection).navigatorStageIds;
    const ordinals = repairPathStageOrdinals(index, st);
    return `Выбрано: ${total}${ordinals.length ? ` · этапы ${ordinals.join(", ")}` : ""}`;
  }, [copy.hint, index, selection, statusMsg]);

  const ownCopy = ownFieldCopy(multi, ownKind);

  const stageFlatItemCount = useMemo(() => {
    if (!curStageId) return 0;
    let count = 0;
    for (const set of sets) {
      for (const block of index.blocksBySet[set]) {
        for (const itemId of block.itemIds) {
          const row = repairPathItem(index, set, itemId);
          if (row?.stageIds.includes(curStageId)) count += 1;
        }
      }
    }
    return count;
  }, [curStageId, index, sets]);

  const onStageClick = (stageId: string) => {
    if (disabled) return;
    setCurStageId((prev) => (prev === stageId ? "" : stageId));
    setSearch("");
    setDebouncedSearch("");
    panelRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const addOwn = () => {
    if (disabled) return;
    const res = tryAddOwnDirection({
      index,
      selection,
      name: ownInput,
      kind: ownKind,
      stageId: curStageId,
    });
    if (!res.ok) {
      setStatusMsg(res.error);
      setStatusErr(true);
      return;
    }
    setOwnInput("");
    setSearch("");
    setDebouncedSearch("");
    applySelection(res.selection, res.message);
  };

  const fillOwnFromSearch = () => {
    setOwnInput(search.replace(/\s+/g, " ").trim().slice(0, 60));
  };

  const chipSearchHit = (set: RepairPathSet, id: string) => {
    if (!isFind) return false;
    const row = repairPathItem(index, set, id);
    return row ? repairPathSearchHit(row.searchText, debouncedSearch) : false;
  };

  const chipAway = (set: RepairPathSet, id: string) => {
    if (!curStageId) return false;
    const row = repairPathItem(index, set, id);
    return row ? !row.stageIds.includes(curStageId) : true;
  };

  const onChipPeek = (set: RepairPathSet, id: string | null) => {
    if (!id) {
      setPeekStages([]);
      return;
    }
    const row = repairPathItem(index, set, id);
    setPeekStages(row?.stageIds ?? []);
  };

  const hitsVisible = [...index.items.values()].some((row) =>
    sets.includes(row.set) ? chipSearchHit(row.set, row.item.id) : false,
  );

  const currentStage = index.stages.find((s) => s.id === curStageId);

  return (
    <div
      className={`repair-path-host rm rm--pick rm--path${multi ? " rm--multi" : ""}${isFind ? " is-find" : ""}`}
      data-testid={`${testIdPrefix}-picker`}
    >
      <div className={`rp-top${peekStages.length ? " is-peeking" : ""}`}>
        <label className="rm-find" htmlFor={findId}>
          <FindIcon />
          <input
            id={findId}
            type="search"
            className="rm-search"
            aria-label={multi ? "Найти товар или услугу" : "Найти специальность"}
            placeholder={multi ? "Найти: двери, плитка, электрик" : "Найти: электрик, плитка, двери"}
            autoComplete="off"
            disabled={disabled}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setDebouncedSearch(e.target.value);
              if (e.target.value.trim()) setCurStageId("");
            }}
          />
        </label>
        <MotionHeader
          title={headerTitle}
          sub={headerSub}
          stages={index.stages}
          selectedStageCounts={selectedStageCounts}
          stageHitCounts={stageHitCounts}
          curStageId={curStageId}
          isFind={isFind}
          onStageClick={onStageClick}
          offStageIds={offStageIds}
          peekStages={peekStages}
        />
      </div>

      <section
        ref={panelRef}
        className={`rp-panel${flat ? " is-flat" : ""}`}
        aria-label={multi ? "Товары и услуги" : "Специальности"}
      >
        {multi ? (
          <div className="rp-tabs" role="group" aria-label="Что вы предлагаете">
            {sets.map((set) => {
              const on =
                selection[set === "products" ? "productCategoryIds" : "serviceSpecializationIds"].length +
                selection.ownDirections.filter((o) => (set === "products" ? o.kind === "PRODUCT" : o.kind === "SERVICE")).length +
                (set === "services" ? selection.extra.length : 0);
              return (
                <button
                  key={set}
                  type="button"
                  className="rp-tab"
                  data-testid={`${testIdPrefix}-tab-${set}`}
                  aria-pressed={tab === set}
                  disabled={disabled}
                  onClick={() => {
                    setTab(set);
                    setOwnKind(set === "products" ? "PRODUCT" : "SERVICE");
                    setOpenBlockId("");
                  }}
                >
                  {SET_LABELS[set]}
                  <i hidden={!on}>{on || ""}</i>
                </button>
              );
            })}
          </div>
        ) : null}

        <header className="rp-ph" hidden={!currentStage}>
          <span className="rm-n">{currentStage?.n ?? currentStage?.ordinal ?? ""}</span>
          <span className="rp-pt">
            <strong>{currentStage?.label ?? ""}</strong>
            <small>
              {[currentStage?.subtitle, stageFlatItemCount ? String(stageFlatItemCount) : ""]
                .filter(Boolean)
                .join(" · ")}
            </small>
          </span>
          <button type="button" className="rp-reset" disabled={disabled} onClick={() => setCurStageId("")}>
            Показать все
          </button>
        </header>

        {sets.map((set) => (
          <PathSetPanel
            key={set}
            set={set}
            active={tab === set}
            flat={flat}
            openBlockId={openBlockId}
            onOpenBlock={setOpenBlockId}
            blocks={index.blocksBySet[set]}
            index={index}
            disabled={disabled}
            testIdPrefix={testIdPrefix}
            chipSelected={chipSelected}
            chipAway={chipAway}
            chipSearchHit={chipSearchHit}
            isFind={isFind}
            debouncedSearch={debouncedSearch}
            onToggle={toggleChip}
            onPeek={onChipPeek}
          />
        ))}
      </section>

      <p className="rm-none" hidden={!isFind || hitsVisible}>
        <span>{copy.none}</span>
        <button type="button" data-testid="rm-own-fill" disabled={disabled} onClick={fillOwnFromSearch}>
          {copy.fill}
        </button>
      </p>

      <div className="rm-own">
        <div className="rm-own-top">
          <p className="rm-label">{ownCopy[0]}</p>
          {multi ? (
            <span className="rm-own-g" role="group" aria-label="Что добавить">
              {sets.map((set) => {
                const kind: OwnDirectionKind = set === "products" ? "PRODUCT" : "SERVICE";
                return (
                  <button
                    key={set}
                    type="button"
                    disabled={disabled}
                    aria-pressed={ownKind === kind}
                    onClick={() => setOwnKind(kind)}
                  >
                    {set === "products" ? "Товар" : "Услуга"}
                  </button>
                );
              })}
            </span>
          ) : null}
        </div>
        <div className="rm-own-row">
          <input
            type="text"
            maxLength={60}
            data-testid="rm-own-input"
            disabled={disabled}
            placeholder={ownCopy[1]}
            aria-label={ownCopy[2]}
            value={ownInput}
            onChange={(e) => setOwnInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addOwn();
              }
            }}
          />
          <button type="button" data-testid="rm-own-add" disabled={disabled} onClick={addOwn}>
            Добавить
          </button>
        </div>
      </div>

      <div className="rm-bar">
        <p className={`rm-msg${statusErr ? " is-err" : ""}`} role="status" aria-live="polite">
          {statusLine}
        </p>
        <div className="rm-row">
          <MotionPicked
            selection={selection}
            index={index}
            ownMark={ownMark}
            disabled={disabled}
            onRemoveProduct={(id) => toggleChip("products", id)}
            onRemoveService={(id) => toggleChip("services", id)}
            onRemoveOwn={(i) => {
              const next = {
                ...selection,
                ownDirections: selection.ownDirections.filter((_, k) => k !== i),
              };
              applySelection(next);
            }}
            onRemoveExtra={(i) => {
              const next = { ...selection, extra: selection.extra.filter((_, k) => k !== i) };
              applySelection(next);
            }}
          />
          {actionLabel ? (
            <button
              type="button"
              className="rm-go"
              disabled={disabled}
              onClick={() => {
                if (!repairPathSelectionTotal(selection)) {
                  setStatusMsg(copy.need);
                  setStatusErr(true);
                  return;
                }
                onAction?.();
              }}
            >
              {actionLabel}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

type MotionHeaderProps = {
  title: string;
  sub: string;
  stages: RepairPathIndex["stages"];
  selectedStageCounts: Record<string, number>;
  stageHitCounts: Record<string, number>;
  curStageId: string;
  isFind: boolean;
  offStageIds: string[];
  peekStages: string[];
  onStageClick: (id: string) => void;
};

function motionHeader(props: MotionHeaderProps) {
  const {
    title,
    sub,
    stages,
    selectedStageCounts,
    stageHitCounts,
    curStageId,
    isFind,
    offStageIds,
    peekStages,
    onStageClick,
  } = props;
  return (
    <>
      <div className="rp-head">
        <span className="rp-eyebrow">
          <RepairPathIcon name="route" />
          Путь ремонта
        </span>
        <strong data-rp-title="">{title}</strong>
        <MotionSegs stages={stages} selectedStageCounts={selectedStageCounts} stageHitCounts={stageHitCounts} isFind={isFind} />
        <small data-rp-sub="">{sub}</small>
      </div>
      <nav className="rp-nav" aria-label="Этапы ремонта">
        <ol className="rp-path">
          {stages.map((stage) => {
            const off = offStageIds.includes(stage.id);
            const hasSel = !!selectedStageCounts[stage.id];
            const isCurrent = curStageId === stage.id;
            const isHit = isFind && !!stageHitCounts[stage.id];
            const isPeek = peekStages.includes(stage.id);
            return (
              <li
                key={stage.id}
                className={`rp-step${hasSel ? " has-sel" : ""}${isCurrent ? " is-current" : ""}${isHit ? " is-hit" : ""}${isPeek ? " is-peek" : ""}${off ? " is-off" : ""}`}
              >
                <button
                  type="button"
                  className="rp-item"
                  data-rp-stage={stage.id}
                  aria-pressed={isCurrent}
                  onClick={() => onStageClick(stage.id)}
                >
                  <span className="rp-node">
                    <RepairPathIcon name={stage.icon} />
                    <i>{stage.ordinal}</i>
                  </span>
                  <span className="rp-text">
                    <b>{stage.label}</b>
                  </span>
                  <small hidden={!(isFind && stageHitCounts[stage.id])}>
                    {stageHitCounts[stage.id] ?? ""}
                  </small>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}

const MotionHeader = motionHeader;

function motionSegs({
  stages,
  selectedStageCounts,
  stageHitCounts,
  isFind,
}: {
  stages: MotionHeaderProps["stages"];
  selectedStageCounts: Record<string, number>;
  stageHitCounts: Record<string, number>;
  isFind: boolean;
}) {
  return (
    <div className="rp-segs" aria-hidden>
      {stages.map((s) => (
        <i
          key={s.id}
          data-rp-seg={s.id}
          className={`${selectedStageCounts[s.id] ? "is-on" : ""}${isFind && stageHitCounts[s.id] ? " is-hit" : ""}`}
        />
      ))}
    </div>
  );
}

const MotionSegs = motionSegs;

type PathSetPanelProps = {
  set: RepairPathSet;
  active: boolean;
  flat: boolean;
  openBlockId: string;
  onOpenBlock: (id: string) => void;
  blocks: RepairPathIndex["blocksBySet"][RepairPathSet];
  index: RepairPathIndex;
  disabled?: boolean;
  testIdPrefix: string;
  chipSelected: (set: RepairPathSet, id: string) => boolean;
  chipAway: (set: RepairPathSet, id: string) => boolean;
  chipSearchHit: (set: RepairPathSet, id: string) => boolean;
  isFind: boolean;
  debouncedSearch: string;
  onToggle: (set: RepairPathSet, id: string) => void;
  onPeek: (set: RepairPathSet, id: string | null) => void;
};

function PathSetPanel(props: PathSetPanelProps) {
  const {
    set,
    active,
    flat,
    openBlockId,
    onOpenBlock,
    blocks,
    index,
    disabled,
    testIdPrefix,
    chipSelected,
    chipAway,
    chipSearchHit,
    isFind,
    debouncedSearch,
    onToggle,
    onPeek,
  } = props;

  const visibleChips = blocks.flatMap((b) => b.itemIds).filter((id) => {
    if (chipAway(set, id)) return false;
    if (flat && isFind && !chipSearchHit(set, id)) return false;
    if (flat && !isFind && chipAway(set, id)) return false;
    return true;
  });

  const isEmpty = flat && visibleChips.length === 0;

  return (
    <div className={`rp-set${active || flat ? " is-active" : ""}${isEmpty ? " is-empty" : ""}`} data-rp-set={set}>
      <p className="rp-sl">{SET_LABELS[set]}</p>
      <div className="rm-chips rp-blocks">
        {blocks.map((block) => {
          const blockKey = `${set}-${block.id}`;
          const selectedInBlock = block.itemIds.filter((id) => chipSelected(set, id)).length;
          const open = openBlockId === blockKey;
          return (
            <section
              key={blockKey}
              className={`rp-block${selectedInBlock ? " has-sel" : ""}${open ? " is-open" : ""}`}
              data-rp-block={blockKey}
            >
              <button
                type="button"
                className="rp-bh"
                data-testid="rp-block"
                aria-expanded={open}
                disabled={disabled}
                onClick={() => onOpenBlock(open ? "" : blockKey)}
              >
                <span className="rp-bi">
                  <RepairPathIcon name={block.icon} />
                </span>
                <span className="rp-bc">
                  <i className="rp-bn" hidden={!selectedInBlock}>
                    <CheckIcon />
                    {selectedInBlock || ""}
                  </i>
                  <small>{block.itemIds.length}</small>
                </span>
                <b>{block.label}</b>
              </button>
              <div className="rp-bb" role="group" aria-label={block.label}>
                {block.itemIds.map((id) => (
                  <PathChip
                    key={id}
                    id={id}
                    set={set}
                    label={repairPathItem(index, set, id)?.labelPlain ?? id}
                    disabled={disabled}
                    selected={chipSelected(set, id)}
                    away={chipAway(set, id)}
                    hit={chipSearchHit(set, id)}
                    nameHit={
                      isFind &&
                      repairPathNameHit(repairPathItem(index, set, id)?.labelPlain ?? id, debouncedSearch)
                    }
                    onToggle={() => onToggle(set, id)}
                    onPeekStart={() => onPeek(set, id)}
                    onPeekEnd={() => onPeek(set, null)}
                    testIdPrefix={testIdPrefix}
                  />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

type PathChipProps = {
  id: string;
  set: RepairPathSet;
  label: string;
  disabled?: boolean;
  selected: boolean;
  away: boolean;
  hit: boolean;
  nameHit: boolean;
  onToggle: () => void;
  onPeekStart: () => void;
  onPeekEnd: () => void;
  testIdPrefix: string;
};

function PathChip({
  id,
  set,
  label,
  disabled,
  selected,
  away,
  hit,
  nameHit,
  onToggle,
  onPeekStart,
  onPeekEnd,
  testIdPrefix,
}: PathChipProps) {
  return (
    <button
      type="button"
      className={`rm-chip${hit ? " is-hit" : ""}${away ? " is-away" : ""}`}
      style={nameHit ? { order: -1 } : undefined}
      data-rm-id={set === "services" ? id : undefined}
      data-rm-g={set === "products" ? id : undefined}
      data-testid={`${testIdPrefix}-chip-${set}-${id}`}
      aria-pressed={selected}
      disabled={disabled}
      onClick={onToggle}
      onMouseEnter={onPeekStart}
      onMouseLeave={onPeekEnd}
      onFocus={onPeekStart}
      onBlur={onPeekEnd}
    >
      <span className="rm-ck">
        <CheckIcon />
      </span>
      {label}
    </button>
  );
}

type MotionPickedProps = {
  selection: ReturnType<typeof repairPathSelectionFromDraft>;
  index: RepairPathIndex;
  ownMark: string;
  disabled?: boolean;
  onRemoveProduct: (id: string) => void;
  onRemoveService: (id: string) => void;
  onRemoveOwn: (index: number) => void;
  onRemoveExtra: (index: number) => void;
};

function motionPicked({
  selection,
  index,
  ownMark,
  disabled,
  onRemoveProduct,
  onRemoveService,
  onRemoveOwn,
  onRemoveExtra,
}: MotionPickedProps) {
  return (
    <div className="rm-picked">
      {selection.productCategoryIds.map((id) => {
        const label = repairPathItem(index, "products", id)?.labelPlain ?? id;
        return (
          <span key={`g-${id}`} className="rm-tag" data-testid="rm-goods-tag">
            {label}
            <button type="button" disabled={disabled} aria-label={`Убрать: ${label}`} onClick={() => onRemoveProduct(id)}>
              <CloseIcon />
            </button>
          </span>
        );
      })}
      {selection.serviceSpecializationIds.map((id) => {
        const label = repairPathItem(index, "services", id)?.labelPlain ?? id;
        return (
          <span key={`s-${id}`} className="rm-tag">
            {label}
            <button type="button" disabled={disabled} aria-label={`Убрать: ${label}`} onClick={() => onRemoveService(id)}>
              <CloseIcon />
            </button>
          </span>
        );
      })}
      {selection.extra.map((x, k) => (
        <span key={`e-${k}`} className="rm-tag" data-testid="rm-extra-tag">
          {x.label}
          <button type="button" disabled={disabled} aria-label={`Убрать: ${x.label}`} onClick={() => onRemoveExtra(k)}>
            <CloseIcon />
          </button>
        </span>
      ))}
      {selection.ownDirections.map((x, k) => (
        <span key={`o-${k}`} className="rm-tag rm-tag--own" data-testid="rm-own-tag">
          {x.name}
          {isOwnDirectionPending(x.status) ? (
            <em className="own-rev" title="Название проверяет администратор">
              {ownMark}
            </em>
          ) : null}
          <button type="button" disabled={disabled} aria-label={`Убрать: ${x.name}`} onClick={() => onRemoveOwn(k)}>
            <CloseIcon />
          </button>
        </span>
      ))}
    </div>
  );
}

const MotionPicked = motionPicked;