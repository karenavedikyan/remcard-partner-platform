"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { RepairProjectPurchaseRow } from "@/components/repair-projects/purchases/RepairProjectPurchaseRow";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RtPill } from "@/components/repair-projects/RtPill";
import { materialRequestHasCompare } from "@/lib/repair-projects/material-reply-logic";
import {
  boardShowLabel,
  canMutatePurchasesLoose,
  materialRequestLive,
  MATERIAL_REQUEST_STATUS,
  purchaseApiMessage,
} from "@/lib/repair-projects/purchase-logic";
import type {
  PurchaseBoardGroup,
  PurchaseBoardPayload,
  PurchaseRow,
} from "@/lib/repair-projects/purchase-types";
import {
  fetchRepairProjectPurchasesBoard,
  fetchRepairProjectsPurchasesBoard,
  postRepairProjectStagePurchaseBought,
} from "@/lib/repair-projects/api";
import { formatRub } from "@/lib/repair-projects/format";
import {
  repairProjectMaterialRequestPath,
  repairProjectPath,
  repairProjectStagePath,
} from "@/lib/repair-projects/routes";
import type { RepairProjectCard } from "@/lib/repair-projects/types";

type Props = {
  mode: "all" | "project";
  projectId?: string;
  projectViewerRole?: RepairProjectCard["viewerRole"];
  projects?: RepairProjectCard[];
  stageFilter?: string;
  projectFilter?: string;
  onFiltersChange?: (next: { projectId?: string; stageL1Id?: string }) => void;
  onSay?: (message: string | null) => void;
};

export function RepairProjectPurchasesBoard({
  mode,
  projectId,
  projectViewerRole,
  projects = [],
  stageFilter = "",
  projectFilter = "",
  onFiltersChange,
  onSay,
}: Props) {
  const [show, setShow] = useState<"todo" | "done">("todo");
  const [board, setBoard] = useState<PurchaseBoardPayload | null>(null);
  const [loadState, setLoadState] = useState<"loading" | "loaded" | "error">("loading");
  const [openKeys, setOpenKeys] = useState<Record<string, boolean>>({});

  const roleByProject = useMemo(() => {
    const m = new Map<string, RepairProjectCard["viewerRole"]>();
    for (const p of projects) m.set(p.id, p.viewerRole);
    return m;
  }, [projects]);

  const load = useCallback(async () => {
    setLoadState("loading");
    try {
      const res =
        mode === "project" && projectId
          ? await fetchRepairProjectPurchasesBoard(projectId, {
              show,
              stageL1Id: stageFilter || null,
            })
          : await fetchRepairProjectsPurchasesBoard({
              show,
              projectId: projectFilter || null,
              stageL1Id: stageFilter || null,
            });
      setBoard(res.board);
      setLoadState("loaded");
    } catch (caught) {
      onSay?.(purchaseApiMessage(caught));
      setLoadState("error");
    }
  }, [mode, projectId, show, stageFilter, projectFilter, onSay]);

  useEffect(() => {
    void load();
  }, [load]);

  const groups = board?.groups ?? [];
  const filtered = Boolean(
    mode === "all" && (projectFilter || stageFilter),
  );
  const nTodo = groups.reduce((a, g) => a + g.items.filter((i) => !i.bought).length, 0);
  const nDone = groups.reduce((a, g) => a + g.items.filter((i) => i.bought).length, 0);
  const money = groups.reduce((a, g) => a + g.summary.calcMaterialSum, 0);

  const stageOptions = useMemo(() => {
    const ids = new Set(groups.map((g) => g.stageL1Id));
    return [...ids].map((id) => {
      const g = groups.find((x) => x.stageL1Id === id);
      return { id, name: g?.stageName ?? id };
    });
  }, [groups]);

  const onBought = async (group: PurchaseBoardGroup, row: PurchaseRow, bought: boolean) => {
    const role =
      mode === "project"
        ? (projectViewerRole ?? projects[0]?.viewerRole)
        : roleByProject.get(group.projectId);
    const viewerRole = role ?? "observer";
    if (!canMutatePurchasesLoose(viewerRole, group.stageStatus === "done")) {
      onSay?.("Недостаточно прав");
      return;
    }
    try {
      await postRepairProjectStagePurchaseBought(group.projectId, group.stageId, {
        key: row.key,
        bought,
      });
      await load();
    } catch (caught) {
      onSay?.(purchaseApiMessage(caught));
    }
  };

  const emptyMessage = !groups.length
    ? "Покупок пока нет. Сделайте расчёт этапа — материалы с количеством и суммой попадут сюда сами."
    : show === "todo"
      ? filtered
        ? "По этому фильтру всё куплено."
        : "Всё куплено."
      : filtered
        ? "По этому фильтру купленного пока нет."
        : "Купленного пока нет. Отмечайте позиции галочкой — они перейдут сюда.";

  let lastProjectId = "";

  return (
    <>
      <div className="rt-toolbar rt-taskbar">
        <div className="rt-chips" role="group" aria-label="Что показать">
          {(
            [
              ["todo", "Купить", nTodo],
              ["done", "Куплено", nDone],
            ] as const
          ).map(([k, label, n]) => (
            <button
              key={k}
              type="button"
              className="rt-chip"
              aria-pressed={show === k}
              data-testid={`rt-buys-${k}`}
              onClick={() => setShow(k)}
            >
              {label} <b>{n}</b>
            </button>
          ))}
        </div>
        {mode === "all" ? (
          <div className="rt-taskfilters" data-testid="rt-buys-filters">
            <select
              aria-label="Объект"
              value={projectFilter}
              onChange={(e) =>
                onFiltersChange?.({ projectId: e.target.value, stageL1Id: stageFilter })
              }
            >
              <option value="">Все объекты</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Этап"
              value={stageFilter}
              onChange={(e) =>
                onFiltersChange?.({ projectId: projectFilter, stageL1Id: e.target.value })
              }
            >
              <option value="">Все этапы</option>
              {stageOptions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            {filtered ? (
              <RtButton
                type="button"
                variant="ghost"
                className="rt-btn-sm"
                data-testid="rt-buys-reset"
                onClick={() => onFiltersChange?.({ projectId: "", stageL1Id: "" })}
              >
                <RtIconByName name="x" />
                Сбросить
              </RtButton>
            ) : null}
          </div>
        ) : null}
      </div>

      <section className="panel stack" data-testid="rt-buys">
        <div className="rt-tasks-top">
          <div>
            <h3>{show === "todo" ? "Нужно купить" : "Куплено"}</h3>
            <small data-testid="rt-buys-sum">
              {board
                ? boardShowLabel(show, nTodo, nDone, money, filtered)
                : loadState === "loading"
                  ? "Загрузка…"
                  : "—"}
            </small>
          </div>
        </div>

        {loadState === "loaded" && groups.length === 0 ? (
          <p className="muted">{emptyMessage}</p>
        ) : null}

        {groups.map((g, index) => {
          const key = `${g.projectId}:${g.stageL1Id}`;
          const open = openKeys[key] ?? g.defaultOpen;
          const role =
            mode === "project"
              ? (projectViewerRole ?? projects[0]?.viewerRole ?? "observer")
              : (roleByProject.get(g.projectId) ?? "observer");
          const canMutate = canMutatePurchasesLoose(role, g.stageStatus === "done");
          const req = g.materialRequest;
          const reqLive = materialRequestLive(req);
          const todoInGroup = g.items.filter((i) => !i.bought).length;
          const showReqOpen = reqLive && req;
          const showReqCompare =
            showReqOpen &&
            materialRequestHasCompare(req.status) &&
            req.replies.some((r) => !r.declined);
          const showReqCreate =
            !reqLive && todoInGroup > 0 && g.stageStatus !== "done" && role === "lead";

          const projectHeader =
            mode === "all" && (index === 0 || lastProjectId !== g.projectId) ? (
              <div className="rt-bp" data-testid="rt-buys-proj">
                <strong>{g.projectName}</strong>
                <Link href={repairProjectPath(g.projectId, "buy")} className="linkbtn">
                  Покупки проекта
                </Link>
              </div>
            ) : null;
          lastProjectId = g.projectId;

          const subMain =
            show === "todo"
              ? `Купить ${g.items.length} из ${g.summary.total}`
              : `Куплено ${g.items.length} из ${g.summary.total}`;

          return (
            <div key={key}>
              {projectHeader}
              <details
                className="rt-tg rt-bg"
                data-testid="rt-buys-stage"
                open={open}
                onToggle={(e) => {
                  const el = e.currentTarget;
                  setOpenKeys((prev) => ({ ...prev, [key]: el.open }));
                }}
              >
                <summary className="rt-tg-head">
                  <span className="rt-ico">
                    <RtIconByName name="layers" />
                  </span>
                  <div className="rt-tg-title">
                    <strong>{g.stageName}</strong>
                    <small>
                      {subMain}
                      {show === "todo" && g.summary.calcMaterialSum ? (
                        <>
                          {" "}
                          · <span className="rt-nw">по расчётам {formatRub(g.summary.calcMaterialSum)}</span>
                        </>
                      ) : null}
                    </small>
                  </div>
                  {reqLive && req ? (
                    <span className="rt-bg-pill">
                      <RtPill tone={MATERIAL_REQUEST_STATUS[req.status][1]}>
                        {MATERIAL_REQUEST_STATUS[req.status][0]}
                      </RtPill>
                    </span>
                  ) : null}
                  <RtIconByName name="chevron-down" />
                </summary>
                <div className="rt-tasks">
                  {g.items.map((row) => (
                    <RepairProjectPurchaseRow
                      key={row.key}
                      row={row}
                      locked={g.stageStatus === "done"}
                      canMutate={canMutate}
                      onToggleBought={(k, bought) => void onBought(g, row, bought)}
                    />
                  ))}
                </div>
                <div className="rt-bg-foot">
                  {showReqCompare ? (
                    <RtButton
                      type="button"
                      className="rt-btn-sm"
                      variant="primary"
                      data-testid="rt-buys-req-compare"
                      onClick={() => {
                        window.location.href = repairProjectMaterialRequestPath(
                          g.projectId,
                          g.stageL1Id,
                          { view: "replies" },
                        );
                      }}
                    >
                      <RtIconByName name="scale" />
                      Сравнить ответы · {req.replies.filter((r) => !r.declined).length}
                    </RtButton>
                  ) : showReqOpen ? (
                    <RtButton
                      type="button"
                      className="rt-btn-sm"
                      data-testid="rt-buys-req"
                      onClick={() => {
                        window.location.href = repairProjectMaterialRequestPath(
                          g.projectId,
                          g.stageL1Id,
                        );
                      }}
                    >
                      <RtIconByName name="eye" />
                      Открыть заявку
                    </RtButton>
                  ) : showReqCreate ? (
                    <RtButton
                      type="button"
                      className="rt-btn-sm"
                      data-testid="rt-buys-req"
                      onClick={() => {
                        window.location.href = repairProjectMaterialRequestPath(
                          g.projectId,
                          g.stageL1Id,
                        );
                      }}
                    >
                      <RtIconByName name="file-plus-2" />
                      Сформировать заявку
                    </RtButton>
                  ) : null}
                  <RtButton
                    type="button"
                    variant="ghost"
                    className="rt-btn-sm"
                    data-testid="rt-buys-stage-open"
                    onClick={() => {
                      window.location.href = repairProjectStagePath(
                        g.projectId,
                        g.stageL1Id,
                        "buy",
                      );
                    }}
                  >
                    <span>Открыть этап</span>
                    <RtIconByName name="arrow-right" />
                  </RtButton>
                </div>
              </details>
            </div>
          );
        })}
      </section>

      <p className="rt-listnote">
        Список собирается сам из расчётов{" "}
        {mode === "project" ? "этапов" : "по всем проектам"}. Свою позицию и памятку навигатора
        добавляйте внутри этапа. Заказчик покупки не видит.
      </p>
    </>
  );
}