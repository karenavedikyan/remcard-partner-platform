"use client";

import { useEffect, useMemo, useState } from "react";
import { CertificatePartnerPicker } from "@/components/recommendations/CertificatePartnerPicker";
import { CertificatePolicyRecipientTerms } from "@/components/certificate-policy/CertificatePolicyRecipientTerms";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/FormField";
import type { AvailablePartner } from "@/lib/certificate-types";
import { partnerSelectionKey } from "@/lib/specialist-certificate-create-ui";
import agentStyles from "@/components/agent-r03/agent-r03.module.css";
import styles from "@/components/recommendations/recommendations.module.css";

const DEMO_PARTNER: AvailablePartner = {
  partnershipId: "part-demo",
  storeUserId: "store-demo",
  storeName: "Аурум Дорс",
  city: "Краснодар",
  isSelfScan: false,
  programReady: true,
  categories: [
    {
      category: "doors",
      categoryLabel: "Двери",
      poolPercent: 10,
      discountPercent: 7,
      issuerPercent: 3,
      issuable: true,
    },
    {
      category: "paint",
      categoryLabel: "Краски",
      poolPercent: 8,
      discountPercent: 5,
      issuerPercent: 3,
      issuable: true,
    },
  ],
  recipientPolicy: {
    validityDays: 90,
    purchaseLimit: 3,
    minimumPurchaseAmount: null,
    promotionsCompatible: false,
    exclusionsText: null,
    policySource: "general",
    validUntil: null,
  },
};

type Props = {
  theme: "light" | "dark";
  initialStep: 1 | 2;
};

export function CertCreateDialogFixtureClient({ theme, initialStep }: Props) {
  const [step, setStep] = useState<1 | 2>(initialStep);
  const partnerKey = partnerSelectionKey(DEMO_PARTNER);
  const [selectedKeys, setSelectedKeys] = useState<string[]>([partnerKey]);
  const [query, setQuery] = useState("");
  const [discountDoors, setDiscountDoors] = useState("7");
  const [discountPaint, setDiscountPaint] = useState("5");

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("remcard-theme", theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  useEffect(() => {
    setStep(initialStep);
  }, [initialStep]);

  const title = step === 1 ? "Создать сертификат" : "Скидки по категориям";

  const selected = useMemo(
    () => (selectedKeys.includes(partnerKey) ? [DEMO_PARTNER] : []),
    [partnerKey, selectedKeys],
  );

  return (
    <main
      data-theme={theme}
      style={{
        minHeight: "100vh",
        background: theme === "dark" ? "#171a17" : "#f7f3f5",
        fontFamily: "var(--font-body, Manrope, sans-serif)",
      }}
    >
      <div className={agentStyles.dialogBackdrop} role="presentation">
        <div
          className={`${agentStyles.r03Root} ${agentStyles.dialogPanel} ${styles.specialistCreatePanel}`}
          role="dialog"
          aria-modal="true"
          aria-labelledby="specialist-cert-create-title"
          data-testid="specialist-certificate-create-dialog"
          data-fixture-theme={theme}
          data-fixture-step={step}
        >
          <div className={agentStyles.dialogTitleRow}>
            <h2 id="specialist-cert-create-title">{title}</h2>
            <button
              type="button"
              className={styles.specialistDialogCloseBtn}
              aria-label="Закрыть"
            >
              ×
            </button>
          </div>

          <div className={styles.createSteps} aria-label="Шаги создания сертификата">
            <span className={step === 1 ? styles.createStepCurrent : styles.createStep}>
              <b>1</b>Партнёры
            </span>
            <span className={step === 2 ? styles.createStepCurrent : styles.createStep}>
              <b>2</b>Скидки
            </span>
          </div>

          {step === 1 ? (
            <section data-testid="specialist-certificate-create-step-1">
              <p className={styles.meta}>
                Выберите одного или нескольких партнёров с уже согласованными условиями.
              </p>
              <CertificatePartnerPicker
                readyPartners={[DEMO_PARTNER]}
                blockedPartners={[]}
                programIncomplete={[]}
                selectedKeys={selectedKeys}
                onTogglePartner={(partner) => {
                  const key = partnerSelectionKey(partner);
                  setSelectedKeys((prev) =>
                    prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
                  );
                }}
                searchQuery={query}
                onSearchChange={setQuery}
                inviteHref="/partners"
                emptyReadyMessage="Нет доступных партнёрств для создания документа."
              />
              <div className={styles.createFormFooter}>
                <small data-testid="specialist-cert-selected-count">
                  Выбрано: {selected.length}
                </small>
                <Button disabled={selected.length === 0} onClick={() => setStep(2)}>
                  Далее: скидки
                </Button>
              </div>
            </section>
          ) : null}

          {step === 2 ? (
            <section data-testid="specialist-certificate-create-step-2">
              <p className={styles.meta}>
                Вы задаёте скидку клиенту. Остаток согласованного процента становится вашим бонусом
                после покупки.
              </p>
              <div className={styles.conditionsGrid}>
                {selected.map((partner) => (
                  <div key={partnerSelectionKey(partner)} className={styles.categoryGroupPanel}>
                    <h4 className={styles.categoryGroupTitle}>{partner.storeName}</h4>
                    {partner.recipientPolicy ? (
                      <CertificatePolicyRecipientTerms
                        partnerUserId={partner.storeUserId}
                        policy={partner.recipientPolicy}
                      />
                    ) : null}
                    <div className={styles.categoryRows}>
                      {partner.categories.map((cat) => {
                        const pool = cat.poolPercent;
                        const value = cat.category === "doors" ? discountDoors : discountPaint;
                        const setValue =
                          cat.category === "doors" ? setDiscountDoors : setDiscountPaint;
                        const issuer =
                          pool != null && value !== ""
                            ? Math.round((pool - Number(value)) * 10) / 10
                            : null;
                        return (
                          <div key={cat.category} className={styles.categoryRow}>
                            <label className={styles.categoryAllocationHead}>
                              <input type="checkbox" checked readOnly />
                              <strong>{cat.categoryLabel}</strong>
                            </label>
                            <div className={styles.categoryAllocationFields}>
                              <div className={styles.allocationLimit}>
                                <small>Согласовано</small>
                                <strong>{pool}%</strong>
                              </div>
                              <TextField
                                label="Скидка клиенту, %"
                                type="number"
                                inputMode="decimal"
                                step="0.1"
                                min={0}
                                max={pool ?? undefined}
                                value={value}
                                onChange={(event) => setValue(event.target.value)}
                              />
                              <div className={styles.allocationBonus}>
                                <small>Ваш бонус</small>
                                <strong>{issuer != null ? `${issuer}%` : "—"}</strong>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
              <div className={styles.createFormFooter}>
                <Button variant="secondary" onClick={() => setStep(1)}>
                  Назад
                </Button>
                <Button>Создать сертификат</Button>
              </div>
            </section>
          ) : null}
        </div>
      </div>
    </main>
  );
}
