"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { RepairProjectPurchaseRow } from "@/components/repair-projects/purchases/RepairProjectPurchaseRow";
import { RepairProjectReqCard } from "@/components/repair-projects/purchases/RepairProjectReqCard";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName, RtIconPlus } from "@/components/repair-projects/RepairProjectIcons";
import type {
  RepairProjectRouteStage,
  RepairProjectViewer,
} from "@/lib/repair-projects/detail-types";
import {
  canEditMaterialRequest,
  canMutatePurchasesOnStage,
  purchaseApiMessage,
  purchaseRowsBySource,
} from "@/lib/repair-projects/purchase-logic";
import type {
  MaterialRequestDto,
  StagePurchasesPayload,
} from "@/lib/repair-projects/purchase-types";
import {
  deleteRepairProjectStagePurchase,
  fetchRepairProjectStagePurchases,
  patchRepairProjectStagePurchase,
  postRepairProjectStagePurchase,
  postRepairProjectStagePurchaseBought,
} from "@/lib/repair-projects/api";
import { formatRub } from "@/lib/repair-projects/format";
import { repairProjectMaterialRequestPath } from "@/lib/repair-projects/routes";

type Props = {
  projectId: string;
  stage: RepairProjectRouteStage;
  viewer: RepairProjectViewer;
  onSay: (message: string | null) => void;
  onOpenRequest: (view?: "replies") => void;
  /** Чужой этап в режиме только просмотр — без кнопок добавления. */
  hideActions?: boolean;
};

export function RepairProjectStagePurchasesTab({
  projectId,
  stage,
  viewer,
  onSay,
  onOpenRequest,
  hideActions = false,
}: Props) {
  const [purchases, setPurchases] = useState<StagePurchasesPayload | null>(null);
  const [materialRequest, setMaterialRequest] = useState<MaterialRequestDto | null>(null);
  const [memoOpen, setMemoOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const showQuoteAmounts = viewer.canViewQuotes;
  const locked = stage.status === "done" || purchases?.locked === true;
  const canMutate = canMutatePurchasesOnStage(viewer, stage) && !hideActions;
  const canReq = canEditMaterialRequest(viewer);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchRepairProjectStagePurchases(projectId, stage.id);
      setPurchases(res.purchases);
      setMaterialRequest(res.materialRequest);
      if (!res.purchases.items.length) setMemoOpen(true);
    } catch (caught) {
      onSay(purchaseApiMessage(caught));
    } finally {
      setLoading(false);
    }
  }, [projectId, stage.id, onSay]);

  useEffect(() => {
    void load();
  }, [load]);

  const applyPurchases = (next: StagePurchasesPayload) => {
    setPurchases(next);
  };

  const onToggleBought = async (key: string, bought: boolean) => {
    try {
      const res = await postRepairProjectStagePurchaseBought(projectId, stage.id, { key, bought });
      applyPurchases(res.purchases);
    } catch (caught) {
      onSay(purchaseApiMessage(caught));
    }
  };

  const onPatchQty = async (row: { id: string | null; key: string }, qty: string) => {
    if (!row.id) return;
    try {
      const res = await patchRepairProjectStagePurchase(projectId, stage.id, row.id, { qty });
      applyPurchases(res.purchases);
    } catch (caught) {
      onSay(purchaseApiMessage(caught));
    }
  };

  const onDelete = async (row: { id: string | null }) => {
    if (!row.id) return;
    try {
      const res = await deleteRepairProjectStagePurchase(projectId, stage.id, row.id);
      applyPurchases(res.purchases);
    } catch (caught) {
      onSay(purchaseApiMessage(caught));
    }
  };

  const onAdd = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const title = String(fd.get("name") ?? "").trim();
    const qty = String(fd.get("qty") ?? "").trim();
    if (!title) {
      onSay("Укажите, что купить");
      return;
    }
    try {
      const res = await postRepairProjectStagePurchase(projectId, stage.id, {
        title,
        qty: qty || undefined,
      });
      applyPurchases(res.purchases);
      e.currentTarget.reset();
    } catch (caught) {
      onSay(purchaseApiMessage(caught));
    }
  };

  const onMemoAdd = async (memoMaterialId: string) => {
    try {
      const res = await postRepairProjectStagePurchase(projectId, stage.id, { memoMaterialId });
      applyPurchases(res.purchases);
    } catch (caught) {
      onSay(purchaseApiMessage(caught));
    }
  };

  if (loading && !purchases) {
    return (
      <section className="panel stack" data-testid="rt-stage-body-buy">
        <p className="muted">Загрузка покупок…</p>
      </section>
    );
  }

  const payload = purchases ?? {
    items: [],
    summary: { total: 0, bought: 0, todo: 0, calcMaterialSum: 0 },
    locked: locked,
    memo: [],
  };
  const { calc, own } = purchaseRowsBySource(payload);
  const { summary } = payload;

  return (
    <section className="panel stack" data-testid="rt-stage-body-buy">
      <RepairProjectReqCard
        request={materialRequest}
        todoLeft={summary.todo}
        stageDone={stage.status === "done"}
        canOpen={canReq}
        onOpen={() => onOpenRequest()}
        onCompare={() => onOpenRequest("replies")}
      />

      <div className="rt-tasks-head" data-testid="rt-buy-head">
        <span>
          {summary.total
            ? `Куплено ${summary.bought} из ${summary.total}`
            : "Список пока пуст"}
        </span>
        <span>
          {showQuoteAmounts && summary.calcMaterialSum ? (
            <>
              Материалы по расчётам: <strong>{formatRub(summary.calcMaterialSum)}</strong>
            </>
          ) : null}
        </span>
      </div>

      {calc.length ? (
        <div className="rt-buy-group" data-testid="rt-buy-calc">
          <p className="rt-label">Из расчётов этапа · {calc.length}</p>
          <div className="rt-tasks">
            {calc.map((row) => (
              <RepairProjectPurchaseRow
                key={row.key}
                row={row}
                locked={locked}
                canMutate={canMutate}
                onToggleBought={onToggleBought}
              />
            ))}
          </div>
          <small>Количество и цены меняются в расчёте — список обновится сам.</small>
        </div>
      ) : (
        <p className="notice rt-note">
          <RtIconByName name="calculator" />
          <span>
            Расчётов с материалами по этому этапу пока нет. Сделайте расчёт — материалы с количеством
            и суммой попадут сюда сами.
          </span>
        </p>
      )}

      {own.length ? (
        <div className="rt-buy-group" data-testid="rt-buy-own">
          <p className="rt-label">Добавлено вручную · {own.length}</p>
          <div className="rt-tasks">
            {own.map((row) => (
              <RepairProjectPurchaseRow
                key={row.key}
                row={row}
                locked={locked}
                canMutate={canMutate}
                onToggleBought={onToggleBought}
                onPatchQty={onPatchQty}
                onDelete={onDelete}
              />
            ))}
          </div>
        </div>
      ) : null}

      {payload.memo.length ? (
        <details
          className="rt-step rt-memo"
          data-testid="rt-buy-memo"
          open={memoOpen}
          onToggle={(e) => setMemoOpen(e.currentTarget.open)}
        >
          <summary>
            <span className="rt-step-n">
              <RtIconByName name="lightbulb" />
            </span>
            <span className="rt-step-title">
              <strong>Памятка навигатора: что обычно покупают</strong>
              <small>
                {payload.memo.length} позиций · тот же список, что видит клиент на сайте
              </small>
            </span>
            <RtIconByName name="chevron-down" />
          </summary>
          {memoOpen ? (
            <div className="rt-step-body">
              <div className="rt-tasks">
                {payload.memo.map((m) => (
                  <div key={m.id} className="rt-buy rt-buy--memo">
                    <span className="rt-buy-main">
                      <strong>
                        {m.name} <em>· {m.unit}</em>
                      </strong>
                      {m.hint ? <small>{m.hint}</small> : null}
                    </span>
                    {m.inList ? (
                      <span className="rt-buy-in">
                        <RtIconByName name="check" /> В списке
                      </span>
                    ) : locked || !canMutate ? null : (
                      <RtButton
                        type="button"
                        className="rt-btn-sm rt-buy-memo-add"
                        data-testid="rt-buy-memo-add"
                        onClick={() => void onMemoAdd(m.id)}
                      >
                        <RtIconPlus /> В список
                      </RtButton>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </details>
      ) : null}

      {!locked && canMutate ? (
        <div className="row">
          <RtButton
            type="button"
            variant="ghost"
            className="rt-buy-catalog"
            data-testid="rt-buy-catalog"
            onClick={() => {
              window.open("https://remcard.ru", "_blank", "noopener,noreferrer");
            }}
          >
            <RtIconByName name="package" />
            Найти товары в каталоге
          </RtButton>
        </div>
      ) : null}

      {!locked && canMutate ? (
        <form className="rt-add" onSubmit={(e) => void onAdd(e)}>
          <input name="name" placeholder="Что купить" aria-label="Что купить" />
          <input name="qty" placeholder="Сколько" aria-label="Сколько" className="rt-num" />
          <RtButton type="submit">
            <RtIconPlus /> Добавить
          </RtButton>
        </form>
      ) : null}

      <small>
        Список видите вы и исполнители этапа, заказчик его не видит. Что купили — внесите во вкладку
        «Расходы», чтобы сумма попала в «Деньги».
      </small>
    </section>
  );
}