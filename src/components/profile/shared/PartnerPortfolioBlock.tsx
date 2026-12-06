"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";
import { Button } from "@/components/ui/Button";
import {
  deletePartnerPortfolioItem,
  fetchPartnerPortfolio,
  PARTNER_PORTFOLIO_MAX,
  setPartnerPortfolioMain,
  uploadPartnerPortfolioFile,
  type PartnerPortfolioItem,
} from "@/lib/partner-portfolio-api";
import { PARTNER_LOGO_ACCEPT } from "@/lib/partner-logo-upload";
import styles from "./WorkingProfilePartnerPublicStep.module.css";

type Props = {
  disabled?: boolean;
  onItemsChange?: (items: PartnerPortfolioItem[]) => void;
};

export function PartnerPortfolioBlock({ disabled = false, onItemsChange }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<PartnerPortfolioItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [fileError, setFileError] = useState("");

  const syncItems = useCallback(
    (next: PartnerPortfolioItem[]) => {
      setItems(next);
      onItemsChange?.(next);
    },
    [onItemsChange],
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void fetchPartnerPortfolio()
      .then((list) => {
        if (!cancelled) syncItems(list);
      })
      .catch(() => {
        if (!cancelled) syncItems([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [syncItems]);

  const locked = disabled || busy || uploading;

  const reload = async () => {
    const list = await fetchPartnerPortfolio();
    syncItems(list);
  };

  const onFilesSelected = (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files?.length) return;
    setFileError("");
    const queue = Array.from(files);
    if (fileRef.current) fileRef.current.value = "";
    void (async () => {
      setUploading(true);
      setBusy(true);
      for (const file of queue) {
        const current = await fetchPartnerPortfolio();
        syncItems(current);
        if (current.length >= PARTNER_PORTFOLIO_MAX) break;
        const result = await uploadPartnerPortfolioFile(file);
        if (result.ok) {
          await reload();
        } else {
          setFileError(result.error);
        }
      }
      setUploading(false);
      setBusy(false);
    })();
  };

  const makeMain = async (id: string) => {
    setFileError("");
    setBusy(true);
    const result = await setPartnerPortfolioMain(id);
    if (result.ok) {
      await reload();
    } else {
      setFileError(result.error);
    }
    setBusy(false);
  };

  const removeItem = async (id: string) => {
    setFileError("");
    setBusy(true);
    const result = await deletePartnerPortfolioItem(id);
    if (result.ok) {
      await reload();
    } else {
      setFileError(result.error);
    }
    setBusy(false);
  };

  const canAdd = items.length < PARTNER_PORTFOLIO_MAX;

  return (
    <section className={styles.portfolio} aria-label="Портфолио" data-testid="wpp-portfolio">
      <div className={styles.portfolioHead}>
        <strong>Портфолио</strong>
        <span data-testid="wpp-portfolio-counter">
          {items.length} из {PARTNER_PORTFOLIO_MAX}
        </span>
      </div>
      <p>
        Любые фото, которые хотите показать партнёрам и клиентам: работы, объекты, витрина, товар.
        Первое фото станет крупным в профиле. Это просто фото, без цен и описаний, как в каталоге.
      </p>
      <div className={styles.portfolioGrid}>
        {items.map((item, index) => (
          <figure
            key={item.id}
            className={`${styles.portfolioItem}${index === 0 ? ` ${styles.portfolioItemMain}` : ""}`}
            data-testid="wpp-portfolio-item"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={item.imageUrl} alt={`Портфолио ${index + 1}`} />
            {index === 0 ? <span className={styles.portfolioBadge}>Главное</span> : null}
            <figcaption>
              {index === 0 ? null : (
                <Button
                  type="button"
                  variant="secondary"
                  className={styles.portfolioItemBtn}
                  disabled={locked}
                  data-testid={`wpp-portfolio-main-${item.id}`}
                  onClick={() => void makeMain(item.id)}
                >
                  Сделать главным
                </Button>
              )}
              <Button
                type="button"
                variant="text"
                className={styles.portfolioItemBtn}
                disabled={locked}
                aria-label={`Убрать фото ${index + 1}`}
                data-testid={`wpp-portfolio-remove-${item.id}`}
                onClick={() => void removeItem(item.id)}
              >
                Убрать
              </Button>
            </figcaption>
          </figure>
        ))}
        {canAdd ? (
          <label
            className={`${styles.portfolioAdd}${uploading ? ` ${styles.portfolioAddBusy}` : ""}`}
            data-testid="wpp-portfolio-add"
          >
            <span aria-hidden="true">+</span>
            {uploading ? "Загрузка…" : "Добавить фото"}
            <input
              ref={fileRef}
              type="file"
              accept={PARTNER_LOGO_ACCEPT}
              multiple
              hidden
              disabled={locked}
              onChange={onFilesSelected}
            />
          </label>
        ) : null}
      </div>
      {!loading && items.length === 0 ? (
        <p className={styles.portfolioEmpty} data-testid="wpp-portfolio-empty">
          Пока нет фото. Профиль без фото тоже виден партнёрам.
        </p>
      ) : null}
      {fileError ? (
        <p className={styles.inlineError} role="alert" data-testid="wpp-portfolio-error">
          {fileError}
        </p>
      ) : null}
    </section>
  );
}