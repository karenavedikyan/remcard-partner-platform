"use client";

import { FormEvent, useEffect, useState } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtDialog } from "@/components/repair-projects/RtDialog";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { remcardFetch } from "@/lib/api-client";
import { memberInitials } from "@/lib/repair-projects/team-logic";
import type { PostRepairProjectMemberBody } from "@/lib/repair-projects/team-types";
import type { PartnerSearchResult } from "@/lib/types";

type Props = {
  open: boolean;
  busy?: boolean;
  onClose: () => void;
  onSubmit: (body: PostRepairProjectMemberBody) => void | Promise<void>;
};

export function RepairProjectAddMemberDialog({ open, busy, onClose, onSubmit }: Props) {
  const [mode, setMode] = useState<"partner" | "link">("partner");
  const [linkName, setLinkName] = useState("");
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<PartnerSearchResult[]>([]);
  const [pick, setPick] = useState<PartnerSearchResult | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setMode("partner");
    setLinkName("");
    setQuery("");
    setHits([]);
    setPick(null);
    setErr(null);
  }, [open]);

  useEffect(() => {
    if (mode !== "partner" || query.trim().length < 2) {
      setHits([]);
      return;
    }
    const ac = new AbortController();
    const t = window.setTimeout(() => {
      void remcardFetch<{ partners: PartnerSearchResult[] }>(
        `/api/partnership/search?q=${encodeURIComponent(query.trim())}&limit=8`,
        { signal: ac.signal },
      )
        .then((data) => setHits(data.partners ?? []))
        .catch(() => {});
    }, 280);
    return () => {
      ac.abort();
      window.clearTimeout(t);
    };
  }, [mode, query]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (mode === "link") {
      const name = linkName.trim();
      if (!name) {
        setErr("Укажите имя мастера");
        return;
      }
      void onSubmit({ linkMaster: { displayName: name } });
      return;
    }
    if (!pick) {
      setErr("Выберите партнёра из поиска");
      return;
    }
    setErr(null);
    void onSubmit({ partnerPublicId: pick.id });
  };

  return (
    <RtDialog open={open} title="Добавить исполнителя" onClose={onClose} busy={busy}>
      <form className="stack rt-dialog" data-testid="rt-member-add-form" onSubmit={submit}>
        <div className="rt-works" role="radiogroup" aria-label="Способ добавления">
          <label className="rt-work">
            <input
              type="radio"
              name="add-mode"
              checked={mode === "partner"}
              onChange={() => setMode("partner")}
            />
            <span>Партнёр из RemCard</span>
          </label>
          <label className="rt-work">
            <input
              type="radio"
              name="add-mode"
              checked={mode === "link"}
              onChange={() => setMode("link")}
            />
            <span>Мастер по ссылке</span>
          </label>
        </div>
        {mode === "link" ? (
          <label className="field">
            Имя мастера
            <input
              value={linkName}
              onChange={(e) => setLinkName(e.target.value)}
              placeholder="Например, Сергей, плиточник"
              data-rt-autofocus
            />
          </label>
        ) : (
          <>
            <label className="field">
              Поиск
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPick(null);
                }}
                placeholder="Имя или город"
                data-rt-autofocus
              />
            </label>
            {hits.length ? (
              <div className="rt-who-list">
                {hits.map((p) => (
                  <label key={p.id} className="rt-who">
                    <input
                      type="radio"
                      name="partner"
                      checked={pick?.id === p.id}
                      onChange={() => setPick(p)}
                    />
                    <span className="rt-ava">{memberInitials(p.displayName)}</span>
                    <span className="rt-who-main">
                      <strong>{p.displayName}</strong>
                      <small>{p.city ?? "RemCard"}</small>
                    </span>
                  </label>
                ))}
              </div>
            ) : null}
          </>
        )}
        {err ? (
          <p className="field-error" role="alert">
            {err}
          </p>
        ) : null}
        <div className="rt-dialog-foot">
          <RtButton type="button" variant="ghost" onClick={onClose} disabled={busy}>
            Отмена
          </RtButton>
          <RtButton type="submit" variant="primary" disabled={busy}>
            <RtIconByName name="user-plus" />
            Добавить
          </RtButton>
        </div>
      </form>
    </RtDialog>
  );
}