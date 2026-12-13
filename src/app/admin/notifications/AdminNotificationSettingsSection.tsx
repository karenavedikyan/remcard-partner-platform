"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RemcardApiError } from "@/lib/api-client";
import {
  isTrustedAdminNotificationBindDeepLink,
  openTrustedAdminNotificationBindDeepLink,
} from "@/lib/admin-notification-bind-url";
import {
  fetchAdminNotificationSettings,
  fetchAdminNotificationBindStatus,
  patchAdminNotificationSettings,
  startAdminNotificationBind,
  type AdminNotificationBindings,
} from "@/lib/prof-admin-notifications-api";
import {
  adminChannelEnabled,
  adminNotificationSettingsPatchPayload,
  parseAdminNotificationSettingsForm,
  setAdminChannelEnabled,
  settingsToForm,
  type AdminNotificationSettingsForm,
} from "@/lib/prof-admin-notification-settings-ui";
import { Button } from "@/components/ui/Button";
import styles from "./AdminNotifications.module.css";

type BindChallenge = {
  provider: "TELEGRAM" | "MAX";
  expiresAt: string;
  startPayload: string;
};

function formatBindExpiryMsk(iso: string): string {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return iso;
  return new Intl.DateTimeFormat("ru-RU", {
    timeZone: "Europe/Moscow",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(ms));
}

export type AdminNotificationSettingsHostState = {
  dirty: boolean;
  saving: boolean;
  bindingBusy: boolean;
};

type AdminNotificationSettingsSectionProps = {
  onHostStateChange?: (state: AdminNotificationSettingsHostState) => void;
  /** Synthetic refresh hook (QA native + unit tests). */
  settingsRefreshNonce?: number;
};

export function AdminNotificationSettingsSection({
  onHostStateChange,
  settingsRefreshNonce,
}: AdminNotificationSettingsSectionProps = {}) {
  const [form, setForm] = useState<AdminNotificationSettingsForm | null>(null);
  const [bindings, setBindings] = useState<AdminNotificationBindings | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [saveError, setSaveError] = useState("");
  const [bindingBusy, setBindingBusy] = useState<"TELEGRAM" | "MAX" | null>(null);
  const [bindFallbackLink, setBindFallbackLink] = useState<string | null>(null);
  const [bindChallenge, setBindChallenge] = useState<BindChallenge | null>(null);
  const [bindClockMs, setBindClockMs] = useState(() => Date.now());
  const bindFlightRef = useRef<Promise<void> | null>(null);
  const loadSeqRef = useRef(0);
  const formRef = useRef<AdminNotificationSettingsForm | null>(null);
  const savedPayloadRef = useRef<string | null>(null);
  const savingRef = useRef(false);
  const saveFlightRef = useRef<Promise<void> | null>(null);
  const saveSeqRef = useRef(0);

  const syncSavedBaseline = useCallback((nextForm: AdminNotificationSettingsForm) => {
    savedPayloadRef.current = JSON.stringify(adminNotificationSettingsPatchPayload(nextForm));
  }, []);

  formRef.current = form;

  const isDraftActive = useCallback(() => {
    const current = formRef.current;
    if (current === null || savedPayloadRef.current === null) return false;
    return JSON.stringify(adminNotificationSettingsPatchPayload(current)) !== savedPayloadRef.current;
  }, []);

  const loadSettings = useCallback(async () => {
    const requestId = ++loadSeqRef.current;
    const draftActiveAtStart = isDraftActive();
    if (!draftActiveAtStart) {
      setLoading(true);
    }
    setLoadError("");
    try {
      const data = await fetchAdminNotificationSettings();
      if (requestId !== loadSeqRef.current) return;
      if (isDraftActive()) {
        setBindings(data.bindings);
        setLoadError("");
        return;
      }
      const nextForm = settingsToForm(data.settings);
      setForm(nextForm);
      setBindings(data.bindings);
      syncSavedBaseline(nextForm);
      setLoadError("");
    } catch (caught) {
      if (requestId !== loadSeqRef.current) return;
      const message =
        caught instanceof RemcardApiError ? caught.message : "Не удалось загрузить настройки";
      if (isDraftActive()) {
        setLoadError(message);
        return;
      }
      setLoadError(message);
      setForm(null);
      setBindings(null);
      savedPayloadRef.current = null;
    } finally {
      if (requestId === loadSeqRef.current) setLoading(false);
    }
  }, [isDraftActive, syncSavedBaseline]);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  useEffect(() => {
    if (settingsRefreshNonce === undefined || settingsRefreshNonce < 1) return;
    void loadSettings();
  }, [settingsRefreshNonce, loadSettings]);

  useEffect(() => {
    if (!bindChallenge) return;
    const id = window.setInterval(() => setBindClockMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [bindChallenge]);

  async function refreshBindings() {
    setSaveError("");
    try {
      const status = await fetchAdminNotificationBindStatus();
      setBindings(status);
      if (status.telegramLinked) {
        setBindChallenge((current) => (current?.provider === "TELEGRAM" ? null : current));
      }
      if (status.maxLinked) {
        setBindChallenge((current) => (current?.provider === "MAX" ? null : current));
      }
      setSaveMessage("Статус привязки обновлён");
    } catch (caught) {
      setSaveError(
        caught instanceof RemcardApiError ? caught.message : "Не удалось обновить статус привязки мессенджеров",
      );
    }
  }

  async function startBind(provider: "TELEGRAM" | "MAX") {
    if (bindFlightRef.current) return;
    setBindingBusy(provider);
    setSaveError("");
    setSaveMessage("");
    setBindFallbackLink(null);
    const flight = (async () => {
      try {
        const res = await startAdminNotificationBind(provider);
        if (res.expiresAt) {
          setBindChallenge({ provider, expiresAt: res.expiresAt, startPayload: res.startPayload });
        }
        if (res.deepLink) {
          if (!isTrustedAdminNotificationBindDeepLink(res.deepLink)) {
            setSaveError(
              "Сервер вернул небезопасную ссылку привязки. Откройте привязку через кнопку позже или обратитесь в поддержку.",
            );
            return;
          }
          const opened = openTrustedAdminNotificationBindDeepLink(res.deepLink);
          if (opened === "popup_blocked") {
            setBindFallbackLink(res.deepLink);
            setSaveMessage(`${res.hint} Браузер заблокировал окно — откройте ссылку ниже.`);
          } else if (opened === "opened") {
            setSaveMessage(`${res.hint} После подтверждения в боте нажмите «Обновить привязку».`);
          }
        } else {
          setSaveMessage(`${res.hint} Команда для бота: ${res.startPayload}`);
        }
      } catch (caught) {
        setSaveError(caught instanceof RemcardApiError ? caught.message : "Не удалось начать привязку");
      }
    })();
    bindFlightRef.current = flight;
    try {
      await flight;
    } finally {
      if (bindFlightRef.current === flight) bindFlightRef.current = null;
      setBindingBusy(null);
    }
  }

  // A successful save changes the server baseline, even if the draft stays put.
  const dirty = Boolean(
    form &&
      savedPayloadRef.current !== null &&
      JSON.stringify(adminNotificationSettingsPatchPayload(form)) !== savedPayloadRef.current,
  );

  useEffect(() => {
    onHostStateChange?.({
      dirty,
      saving,
      bindingBusy: bindingBusy !== null,
    });
  }, [bindingBusy, dirty, onHostStateChange, saving]);

  async function runSaveFlight(): Promise<void> {
    if (!form || loading) return;
    if (savedPayloadRef.current === null) {
      setSaveError("Дождитесь загрузки настроек перед сохранением.");
      return;
    }
    savingRef.current = true;
    try {
      const tgLinked = bindings?.telegramLinked === true;
      const maxLinked = bindings?.maxLinked === true;
      if (adminChannelEnabled(form, "telegram") && !tgLinked) {
        setSaveError(
          "Telegram отмечен для доставки, но мессенджер не привязан. Сначала привяжите Telegram или снимите канал.",
        );
        return;
      }
      if (adminChannelEnabled(form, "max") && !maxLinked) {
        setSaveError(
          "MAX отмечен для доставки, но мессенджер не привязан. Сначала привяжите MAX или снимите канал.",
        );
        return;
      }
      setSaving(true);
      setSaveError("");
      setSaveMessage("");
      const saveRequestId = ++saveSeqRef.current;
      const payloadSent = adminNotificationSettingsPatchPayload(form);
      try {
        const data = await patchAdminNotificationSettings(payloadSent);
        if (saveRequestId !== saveSeqRef.current) return;
        const nextForm = settingsToForm(data.settings);
        syncSavedBaseline(nextForm);
        setBindings(data.bindings);
        const current = formRef.current;
        if (current === null) return;
        if (JSON.stringify(adminNotificationSettingsPatchPayload(current)) !== JSON.stringify(payloadSent)) {
          return;
        }
        setForm(nextForm);
        setSaveMessage("Настройки сохранены");
      } catch (caught) {
        if (saveRequestId !== saveSeqRef.current) return;
        setSaveError(caught instanceof RemcardApiError ? caught.message : "Не удалось сохранить настройки");
      } finally {
        if (saveRequestId === saveSeqRef.current) {
          setSaving(false);
        }
      }
    } finally {
      savingRef.current = false;
    }
  }

  async function save() {
    if (!form || loading) return;
    if (saveFlightRef.current) {
      await saveFlightRef.current;
      return;
    }
    const flight = runSaveFlight();
    saveFlightRef.current = flight;
    try {
      await flight;
    } finally {
      if (saveFlightRef.current === flight) {
        saveFlightRef.current = null;
      }
    }
  }

  if (loading && !form) {
    return <p className={styles.stateBox}>Загрузка настроек…</p>;
  }

  if (!form) {
    return (
      <div className={styles.stateBox} role="alert">
        <p>{loadError || "Настройки недоступны"}</p>
        <button type="button" className={styles.retryButton} onClick={() => void loadSettings()}>
          Повторить
        </button>
      </div>
    );
  }

  const tgLinked = bindings?.telegramLinked === true;
  const maxLinked = bindings?.maxLinked === true;
  const tgChecked = adminChannelEnabled(form, "telegram");
  const maxChecked = adminChannelEnabled(form, "max");
  const bindExpired =
    bindChallenge !== null &&
    Number.isFinite(Date.parse(bindChallenge.expiresAt)) &&
    Date.parse(bindChallenge.expiresAt) <= bindClockMs;
  const bindChallengeVisible =
    bindChallenge !== null &&
    !(bindChallenge.provider === "TELEGRAM" ? tgLinked : maxLinked);

  return (
    <section className={styles.settingsSection} aria-labelledby="admin-notify-settings-title">
      {loadError ? (
        <div className={styles.stateBox} role="alert">
          <p>{loadError}</p>
          <button type="button" className={styles.retryButton} onClick={() => void loadSettings()}>
            Повторить
          </button>
        </div>
      ) : null}
      <h2 id="admin-notify-settings-title">Настройки уведомлений</h2>
      <p className={styles.settingsLead}>
        Выберите события и каналы доставки. Для уведомлений в Telegram или MAX сначала
        привяжите и подтвердите соответствующий канал, затем включите его и сохраните настройки.
      </p>

      <fieldset className={styles.fieldset}>
        <legend>Категории</legend>
        <label className={styles.checkRow}>
          <input
            type="checkbox"
            checked={form.newClients}
            onChange={(e) => setForm({ ...form, newClients: e.target.checked })}
          />
          <span>Новые клиенты</span>
        </label>
        <label className={styles.checkRow}>
          <input
            type="checkbox"
            checked={form.newPartners}
            onChange={(e) => setForm({ ...form, newPartners: e.target.checked })}
          />
          <span>Новые партнёры</span>
        </label>
        <label className={styles.checkRow}>
          <input
            type="checkbox"
            checked={form.partnerActivity}
            onChange={(e) => setForm({ ...form, partnerActivity: e.target.checked })}
          />
          <span>Активность партнёров</span>
        </label>
        <label className={styles.checkRow}>
          <input
            type="checkbox"
            checked={form.taxonomy}
            onChange={(e) => setForm({ ...form, taxonomy: e.target.checked })}
            data-testid="admin-notify-taxonomy"
          />
          <span>Заявки в справочник</span>
        </label>
        <p className={styles.hint}>
          «Активность» — первый принятый визит в партнёрский кабинет за календарный день (Europe/Moscow), только при
          согласии на аналитику; не каждая страница и не чаще одного уведомления на партнёра в день.
        </p>
      </fieldset>

      <fieldset className={styles.fieldset}>
        <legend>Каналы доставки</legend>
        <p className={styles.hint}>
          Новый канал можно включить только после подтверждения доставки. Уже включённый канал без привязки можно
          снять и сохранить.
        </p>
        <label
          className={`${styles.checkRow} ${!tgLinked && !tgChecked ? styles.checkRowDisabled : ""}`}
        >
          <input
            type="checkbox"
            checked={tgChecked}
            disabled={!tgLinked && !tgChecked}
            aria-describedby={!tgLinked ? "admin-tg-bind-hint" : undefined}
            onChange={(e) => setForm(setAdminChannelEnabled(form, "telegram", e.target.checked))}
          />
          <span>Telegram {tgLinked ? "(привязан)" : "(не привязан — доставка недоступна)"}</span>
        </label>
        {!tgLinked ? (
          <p id="admin-tg-bind-hint" className={styles.channelWarn}>
            Подтвердите доставку в Telegram для админского кабинета — это отдельно от входа в партнёрский профиль через тот же мессенджер.
          </p>
        ) : null}
        <label
          className={`${styles.checkRow} ${!maxLinked && !maxChecked ? styles.checkRowDisabled : ""}`}
        >
          <input
            type="checkbox"
            checked={maxChecked}
            disabled={!maxLinked && !maxChecked}
            aria-describedby={!maxLinked ? "admin-max-bind-hint" : undefined}
            onChange={(e) => setForm(setAdminChannelEnabled(form, "max", e.target.checked))}
          />
          <span>MAX {maxLinked ? "(привязан)" : "(не привязан — доставка недоступна)"}</span>
        </label>
        {!maxLinked ? (
          <p id="admin-max-bind-hint" className={styles.channelWarn}>
            Подтвердите доставку в MAX для админского кабинета через бота — без переноса login-привязки партнёра.
          </p>
        ) : null}
        <div className={styles.bindActions}>
          <Button
            type="button"
            variant="secondary"
            disabled={bindingBusy !== null}
            onClick={() => void startBind("TELEGRAM")}
          >
            {bindingBusy === "TELEGRAM" ? "…" : "Привязать Telegram"}
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={bindingBusy !== null}
            onClick={() => void startBind("MAX")}
          >
            {bindingBusy === "MAX" ? "…" : "Привязать MAX"}
          </Button>
          <Button type="button" variant="text" onClick={() => void refreshBindings()}>
            Обновить привязку
          </Button>
        </div>
        {bindFallbackLink && isTrustedAdminNotificationBindDeepLink(bindFallbackLink) ? (
          <p className={styles.hint}>
            <a href={bindFallbackLink} target="_blank" rel="noopener noreferrer">
              Открыть ссылку привязки вручную
            </a>
          </p>
        ) : null}
        {bindChallengeVisible ? (
          <p
            data-testid="admin-notify-bind-expiry"
            className={`${styles.bindExpiry} ${bindExpired ? styles.bindExpiryExpired : ""}`}
          >
            {bindExpired
              ? `Срок действия кода истёк. Нажмите «Привязать ${
                  bindChallenge.provider === "TELEGRAM" ? "Telegram" : "MAX"
                }» ещё раз, чтобы получить новый код.`
              : `Код действует до ${formatBindExpiryMsk(bindChallenge.expiresAt)} (МСК).${
                  bindChallenge.provider === "MAX" ? ` Команда: ${bindChallenge.startPayload}.` : ""
                } После подтверждения в боте нажмите «Обновить привязку».`}
          </p>
        ) : null}
      </fieldset>

      <p className={styles.hint}>
        Частота активности: {form.activityFrequency === "daily" ? "не чаще 1 раза в день" : form.activityFrequency}
      </p>

      {saveError ? (
        <p className={styles.error} role="alert">
          {saveError}
        </p>
      ) : null}
      {saveMessage ? (
        <p className={styles.success} role="status">
          {saveMessage}
        </p>
      ) : null}

      <Button
        type="button"
        variant="primary"
        className={styles.settingsSaveButton}
        disabled={saving || loading}
        onClick={() => {
          if (saving) return;
          void save();
        }}
      >
        {saving ? "Сохранение…" : "Сохранить"}
      </Button>
      {process.env.NEXT_PUBLIC_REMcard_ADMIN_QA === "1" ? (
        <button
          type="button"
          data-testid="admin-notify-qa-settings-reload"
          className={styles.retryButton}
          onClick={() => void loadSettings()}
        >
          QA reload settings
        </button>
      ) : null}
    </section>
  );
}
