"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  fetchReceivingAppealDetailWire,
  postReceivingProductQuestionAnswer,
  receivingDetailWireReadOnly,
  type ReceivingReadScope,
} from "@/lib/clients-parity/receiving-appeals-api";
import { ReceivingProductQuestionDetailView } from "./ReceivingProductQuestionDetailView";
import { productQuestionDetailFromWire } from "./product-question-detail-bridge";

type Phase = "loading" | "ready" | "missing" | "error";

export type ReceivingProductQuestionDetailHostProps = {
  appealId: string;
  readOnly?: boolean;
  readScope?: ReceivingReadScope | null;
  onBack: () => void;
  onAppealMutated?: () => void | Promise<void>;
};

export function ReceivingProductQuestionDetailHost({
  appealId,
  readOnly = false,
  readScope,
  onBack,
  onAppealMutated,
}: ReceivingProductQuestionDetailHostProps) {
  const [phase, setPhase] = useState<Phase>("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [model, setModel] = useState<ReturnType<typeof productQuestionDetailFromWire> | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const revisionRef = useRef(0);

  const load = useCallback(async () => {
    setPhase("loading");
    setLoadError(null);
    const res = await fetchReceivingAppealDetailWire(appealId, readScope);
    if (!res.ok) {
      setPhase(res.code === "NOT_FOUND" ? "missing" : "error");
      setLoadError(res.message);
      return;
    }
    const detailReadOnly =
      readOnly ||
      receivingDetailWireReadOnly(res.wire, { scopeAll: readScope?.branchScope === "all" });
    const mapped = productQuestionDetailFromWire(res.wire, { readOnly: detailReadOnly });
    if (!mapped) {
      setPhase("missing");
      setLoadError("Карточка не является вопросом по товару.");
      return;
    }
    revisionRef.current = mapped.revision;
    setModel(mapped);
    setPhase("ready");
  }, [appealId, readOnly, readScope]);

  useEffect(() => {
    void load();
  }, [load]);

  const submitAnswer = useCallback(
    async (text: string) => {
      if (!model?.canAnswer) return false;
      setBusy(true);
      setActionError(null);
      setNotice(null);
      const res = await postReceivingProductQuestionAnswer(appealId, { text });
      setBusy(false);
      if (!res.ok) {
        setActionError(res.message);
        return false;
      }
      // Бэкенд отвечает { ok, messageId }, а не карточкой: перечитываем её.
      const fresh = await fetchReceivingAppealDetailWire(appealId, readScope);
      if (fresh.ok) {
        const next = productQuestionDetailFromWire(fresh.wire, { readOnly });
        if (next) {
          revisionRef.current = next.revision;
          setModel(next);
        }
      }
      setNotice("Ответ отправлен клиенту");
      await onAppealMutated?.();
      return true;
    },
    [appealId, model?.canAnswer, onAppealMutated, readOnly, readScope],
  );

  if (phase === "loading") {
    return <p data-testid="ca-pq-detail-loading">Загрузка…</p>;
  }
  if (phase === "missing") {
    return (
      <section className="panel empty" data-testid="ca-pq-detail-missing">
        <h2>Вопрос не найден</h2>
        <p className="muted">{loadError ?? "Обращение отсутствует или недоступно."}</p>
        <button type="button" className="btn ghost" onClick={onBack}>
          К списку
        </button>
      </section>
    );
  }
  if (phase === "error" || !model) {
    return (
      <section className="panel" role="alert" data-testid="ca-pq-detail-error">
        <p>{loadError ?? "Не удалось загрузить вопрос."}</p>
        <button type="button" className="btn ghost" onClick={() => void load()}>
          Повторить
        </button>
      </section>
    );
  }

  return (
    <ReceivingProductQuestionDetailView
      clientName={model.clientName}
      productQuestion={model.productQuestion}
      history={model.history}
      readOnly={!model.canAnswer}
      canAnswer={model.canAnswer}
      busy={busy}
      notice={notice}
      error={actionError}
      onBack={onBack}
      onSubmitAnswer={submitAnswer}
    />
  );
}