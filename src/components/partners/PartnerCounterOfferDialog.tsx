"use client";

import { useEffect, useMemo, useState } from "react";
import { RemcardApiError, remcardFetch } from "@/lib/api-client";
import { displayCategoryLabel } from "@/lib/category-display";
import { categoryLabel } from "@/lib/partnership-labels";
import { parsePoolPercentInput } from "@/lib/parse-pool-percent";
import {
  inviteRowsToTerms,
  NO_WORKING_DIRECTIONS_MESSAGE,
  partnershipInviteTermsEmpty,
  type InviteTermRow,
  type PartnershipActionKind,
} from "@/lib/partnership-rules";
import type { Partnership } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/FormField";
import { WorkingDirectionsRequiredNotice } from "./WorkingDirectionsRequiredNotice";
import styles from "./PartnerInviteDialog.module.css";

type OrgLimitRow = {
  category: string;
  categoryLabel: string;
  poolPercent: number | null;
};

type PartnerCounterOfferDialogProps = {
  partnership: Partnership;
  patchAction: Extract<PartnershipActionKind, "counter_offer" | "counter_offer_back">;
  busy: boolean;
  onClose: () => void;
  onSent: () => void;
};

function rowsFromPartnershipTerms(partnership: Partnership): InviteTermRow[] {
  if (!partnership.terms.length) return [];
  return partnership.terms.map((t) => ({
    category: t.category,
    percent: t.isExcluded ? "" : String(t.storePercent),
    excluded: Boolean(t.isExcluded),
  }));
}

function rowsFromLimits(limits: OrgLimitRow[]): InviteTermRow[] {
  return limits
    .filter((l) => l.category && l.category !== "general" && l.category !== "all")
    .map((l) => ({
      category: l.category,
      percent: l.poolPercent == null ? "" : String(l.poolPercent),
      excluded: false,
    }));
}

export function PartnerCounterOfferDialog({
  partnership,
  patchAction,
  busy,
  onClose,
  onSent,
}: PartnerCounterOfferDialogProps) {
  const [rows, setRows] = useState<InviteTermRow[]>([]);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error" | "blocked">("loading");
  const [loadError, setLoadError] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const title =
    patchAction === "counter_offer_back"
      ? "Запросить другие условия"
      : partnership.status === "INVITED" && !partnershipInviteTermsEmpty(partnership)
        ? "Изменить и предложить"
        : "Предложение агенту";

  const pendingTerms = useMemo(() => rowsFromPartnershipTerms(partnership), [partnership]);

  useEffect(() => {
    let cancelled = false;
    setLoadState("loading");
    setLoadError("");

    if (
      (partnership.status === "PENDING" || partnership.status === "INVITED") &&
      pendingTerms.length > 0
    ) {
      setRows(pendingTerms);
      setLoadState("ready");
      return () => {
        cancelled = true;
      };
    }

    void remcardFetch<{ limits?: OrgLimitRow[] }>("/api/pro/limits/org")
      .then((data) => {
        if (cancelled) return;
        const fromOrg = rowsFromLimits(data.limits ?? []);
        if (fromOrg.length) {
          setRows(fromOrg);
          setLoadState("ready");
          return;
        }
        if (pendingTerms.length) {
          setRows(pendingTerms);
          setLoadState("ready");
          return;
        }
        setRows([]);
        setLoadState("blocked");
      })
      .catch((caught) => {
        if (cancelled) return;
        setLoadError(
          caught instanceof RemcardApiError ? caught.message : "Не удалось загрузить условия",
        );
        if (pendingTerms.length) {
          setRows(pendingTerms);
          setLoadState("ready");
        } else {
          setRows([]);
          setLoadState("error");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [partnership.status, pendingTerms]);

  async function submit() {
    setError("");
    const active = rows.filter((r) => !r.excluded && r.category && r.category !== "general");
    if (!active.length) {
      setError(NO_WORKING_DIRECTIONS_MESSAGE);
      return;
    }
    for (const row of active) {
      const parsed = parsePoolPercentInput(row.percent);
      if (!parsed.ok) {
        setError(parsed.error);
        return;
      }
    }
    setSending(true);
    try {
      await remcardFetch(`/api/partnership/${partnership.id}`, {
        method: "PATCH",
        body: {
          action: patchAction,
          terms: inviteRowsToTerms(active).map((term) => ({
            ...term,
            categoryLabel: categoryLabel(term.category),
          })),
        },
      });
      onSent();
      onClose();
    } catch (caught) {
      setError(caught instanceof RemcardApiError ? caught.message : "Не удалось отправить предложение");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className={styles.backdrop} role="presentation">
      <div className={styles.dialog} role="dialog" aria-labelledby="counter-offer-title">
        <h3 id="counter-offer-title">{title}</h3>
        <p className={styles.hint}>
          {patchAction === "counter_offer_back"
            ? "Скорректируйте предложенные категории и общий процент."
            : partnership.status === "INVITED" && !partnershipInviteTermsEmpty(partnership)
              ? "Форма предзаполнена условиями рекомендателя. Можно изменить и отправить свои."
              : "Укажите персональные категории и общий процент. Это не меняет опубликованные общие условия для агентов."}
        </p>
        {(partnership.status === "PENDING" || partnership.status === "INVITED") &&
        !partnershipInviteTermsEmpty(partnership) ? (
          <p className={styles.hint}>Текущее предложение предзаполнено из персональных условий.</p>
        ) : null}
        {loadState === "loading" ? <p className={styles.hint}>Загрузка…</p> : null}
        {loadError ? (
          <p className={styles.error} role="alert">
            {loadError}
          </p>
        ) : null}
        {loadState === "error" ? (
          <p className={styles.error} role="alert">
            Нельзя составить предложение без категорий.{" "}
            <button type="button" onClick={() => window.location.reload()}>
              Обновить
            </button>
          </p>
        ) : null}
        {loadState === "blocked" ? (
          <WorkingDirectionsRequiredNotice
            returnTo="/partners"
            testId="counter-offer-directions-required"
          />
        ) : null}
        {loadState === "ready" ? (
          <div className={styles.termsList}>
            {rows.map((row, index) => (
              <div key={`${row.category}-${index}`} className={styles.termRow}>
                <strong>{displayCategoryLabel(row.category)}</strong>
                <TextField
                  label="Общий %"
                  type="text"
                  inputMode="decimal"
                  value={row.percent}
                  onChange={(event) =>
                    setRows((prev) =>
                      prev.map((r, i) => (i === index ? { ...r, percent: event.target.value } : r)),
                    )
                  }
                />
              </div>
            ))}
          </div>
        ) : null}
        {error ? (
          <p className={styles.error} role="alert">
            {error}
          </p>
        ) : null}
        <div className={styles.actions}>
          <Button
            disabled={busy || sending || loadState !== "ready"}
            onClick={() => void submit()}
          >
            {sending ? "Отправка…" : "Отправить"}
          </Button>
          <Button variant="secondary" disabled={sending} onClick={onClose}>
            Отмена
          </Button>
        </div>
      </div>
    </div>
  );
}
