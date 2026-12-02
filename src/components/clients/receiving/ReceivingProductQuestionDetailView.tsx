"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { formatObserverDateTime } from "@/lib/clients-parity/observer-display";
import {
  PRODUCT_QUESTION_ANSWER_MAX,
  PRODUCT_QUESTION_STATUS_LABELS,
  type ProductQuestionWire,
} from "@/lib/clients-parity/product-question-contract";
import { ReceivingAppealHistory } from "./ReceivingAppealHistory";
import type { ReceivingAppealHistoryEntry } from "./ReceivingAppealHistory";
import { ReceivingSubpageHead } from "./ReceivingSubpageHead";
import styles from "./receiving.module.css";

export type ReceivingProductQuestionDetailProps = {
  clientName: string;
  productQuestion: ProductQuestionWire;
  history: ReceivingAppealHistoryEntry[];
  readOnly?: boolean;
  canAnswer?: boolean;
  busy?: boolean;
  notice?: string | null;
  error?: string | null;
  onBack: () => void;
  onSubmitAnswer?: (text: string) => Promise<boolean>;
};

const NOTIFICATIONS_SETTINGS_HREF = "/notifications";

export function ReceivingProductQuestionDetailView({
  clientName,
  productQuestion,
  history,
  readOnly = false,
  canAnswer = false,
  busy = false,
  notice,
  error,
  onBack,
  onSubmitAnswer,
}: ReceivingProductQuestionDetailProps) {
  const [draft, setDraft] = useState("");
  const statusLabel = PRODUCT_QUESTION_STATUS_LABELS[productQuestion.status];

  const botCopy = useMemo(() => {
    const bot = productQuestion.bot;
    if (bot?.connected) {
      const ch = bot.channel === "max" ? "MAX" : "Telegram";
      return `О новых вопросах вам пишет бот: ${ch} подключён.`;
    }
    return null;
  }, [productQuestion.bot]);

  async function sendAnswer() {
    const text = draft.trim();
    if (!text || !onSubmitAnswer) return;
    const ok = await onSubmitAnswer(text);
    if (ok) setDraft("");
  }

  return (
    <section className="ca-section" data-testid="ca-product-question-detail">
      <ReceivingSubpageHead title="Вопрос по товару" onBack={onBack} />
      {notice ? (
        <p className="notice" role="status" data-testid="ca-pq-notice">
          {notice}
        </p>
      ) : null}
      {error ? (
        <p className="notice" role="alert" data-testid="ca-pq-error">
          {error}
        </p>
      ) : null}

      <div className={`ca-detail-layout ${styles.pqDetailLayout}`}>
        <div className="ca-detail-main">
          <div className="ca-detail-main-inner">
            <section className="panel" data-testid="ca-pq-status-panel">
              <div className="row wrap">
                <span
                  className={`pill ${
                    productQuestion.status === "new" ? styles.pqStatusNew : styles.pqStatusAnswered
                  }`}
                  data-testid="ca-pq-status-pill"
                >
                  {statusLabel}
                </span>
              </div>
              <p className="muted small" style={{ marginTop: "0.75rem" }}>
                Вопрос по товару с сайта remcard.ru. Суммы, оплата и этапы продажи для вопроса не
                ведутся.
              </p>
            </section>

            <section className="panel" data-testid="ca-pq-thread-panel">
              <h2 className="h3">Переписка</h2>
              <div className={styles.pqThread} role="list">
                {productQuestion.thread.map((msg) => (
                  <article
                    key={msg.id}
                    role="listitem"
                    className={
                      msg.side === "client" ? styles.pqMsgClient : styles.pqMsgPartner
                    }
                    data-testid={`ca-pq-msg-${msg.side}`}
                  >
                    <p className={styles.pqMsgText}>{msg.text}</p>
                    <p className={`small muted ${styles.pqMsgMeta}`}>
                      {msg.authorLabel} · {formatObserverDateTime(msg.at)}
                    </p>
                  </article>
                ))}
              </div>
            </section>

            <section className="panel" data-testid="ca-pq-answer-panel">
              <h2 className="h3">Ответ клиенту</h2>
              {readOnly || !canAnswer ? (
                <p className="notice muted">Только просмотр: отвечать нельзя.</p>
              ) : (
                <>
                  <label className="field stack">
                    <span className="visually-hidden">Текст ответа</span>
                    <textarea
                      rows={5}
                      maxLength={PRODUCT_QUESTION_ANSWER_MAX}
                      value={draft}
                      disabled={busy}
                      data-testid="ca-pq-answer-input"
                      onChange={(e) => setDraft(e.target.value)}
                    />
                  </label>
                  <p className="small muted">
                    Клиент увидит ответ в «Обращениях» на сайте и получит уведомление в мессенджере,
                    если он подключён.
                  </p>
                  <div className="ca-form-actions">
                    <button
                      type="button"
                      className="btn primary"
                      disabled={busy || !draft.trim()}
                      data-testid="ca-pq-answer-submit"
                      onClick={() => void sendAnswer()}
                    >
                      {busy ? "Отправка…" : "Отправить ответ"}
                    </button>
                  </div>
                </>
              )}
            </section>

            <ReceivingAppealHistory entries={history} projection="receiving-full" />
          </div>
        </div>

        <aside className="ca-detail-side" aria-label="Сведения о вопросе">
          <section className="panel" data-testid="ca-pq-client-panel">
            <h2 className="h3">Клиент</h2>
            <p>
              <strong>{clientName}</strong>
            </p>
            <p className="small muted">через сайт</p>
          </section>

          <section className="panel" data-testid="ca-pq-product-panel">
            <h2 className="h3">Товар</h2>
            <p>{productQuestion.productTitle}</p>
            <p>
              <a
                href={productQuestion.productPublicUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="ca-pq-product-link"
              >
                Открыть на сайте
              </a>
            </p>
          </section>

          <section className="panel" data-testid="ca-pq-notify-panel">
            <h2 className="h3">Уведомления</h2>
            {botCopy ? (
              <p className="small">{botCopy}</p>
            ) : (
              <p className="small muted">
                Бот не подключён. Подключите его в профиле, чтобы получать вопросы в мессенджере.{" "}
                <Link href={NOTIFICATIONS_SETTINGS_HREF}>Настройки уведомлений</Link>
              </p>
            )}
          </section>
        </aside>
      </div>
    </section>
  );
}