"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RepairProjectOfferSheetView } from "@/components/repair-projects/offer/RepairProjectOfferSheet";
import { RepairProjectOfferTermsDialog } from "@/components/repair-projects/offer/RepairProjectOfferTermsDialog";
import { RepairProjectDetailSkeleton } from "@/components/repair-projects/RepairProjectDetailSkeleton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RepairProjectSay } from "@/components/repair-projects/RepairProjectSay";
import { useRepairProjectsSectionScroll } from "@/lib/repair-projects/useRepairProjectsSectionScroll";
import { RtDialog } from "@/components/repair-projects/RtDialog";
import { RtPill } from "@/components/repair-projects/RtPill";
import { CopyButton } from "@/components/ui/CopyButton";
import { offerStr } from "@/lib/repair-projects/offer-null";
import { RemcardApiError, remcardFetch } from "@/lib/api-client";
import {
  deleteRepairProjectOfferContact,
  deleteRepairProjectOfferLogo,
  fetchRepairProjectDetail,
  fetchRepairProjectOffer,
  fetchRepairProjectOfferProfile,
  patchRepairProjectOffer,
  patchRepairProjectOfferProfile,
  postRepairProjectOfferContact,
  postRepairProjectOfferRevoke,
  postRepairProjectOfferSend,
  postRepairProjectOfferStaff,
  postRepairEstimate,
  uploadRepairProjectOfferLogo,
} from "@/lib/repair-projects/api";
import { buildEstimateRequestFromRoute } from "@/lib/repair-projects/project-estimate";
import { projectHasCustomer } from "@/lib/repair-projects/calc-ui";
import type { RepairProjectDetailResponse } from "@/lib/repair-projects/detail-types";
import { formatRub } from "@/lib/repair-projects/format";
import { useOfferPdfDownload } from "@/lib/repair-projects/useOfferPdfDownload";
import {
  addDaysIso,
  CONTACT_KIND_LABEL,
  CONTACT_KIND_PLACEHOLDER,
  EXEC_LEGAL_OPTIONS,
  formatOfferLogTime,
  offerBrandSourceLabel,
  OFFER_STATUS,
  offerPublicUrl,
} from "@/lib/repair-projects/offer-ui";
import type { ProContextSnapshot } from "@/lib/profile-cabinet-access";
import { resolveWorkplacePartnerTypeResolution } from "@/lib/cabinet-presentation/resolve";
import { resolveOrgStaffWorkplaceProfile } from "@/lib/business-profile/workplace-profile";
import { profileHrefForOfferLogo } from "@/lib/recommendation-profile-focus";
import type {
  RepairProjectOfferProfile,
  RepairProjectOfferResponse,
} from "@/lib/repair-projects/offer-types";
import { RepairProjectOfferDraftPanel } from "@/components/repair-projects/offer/RepairProjectOfferDraftPanel";
import { RepairProjectOfferDraftCustomer } from "@/components/repair-projects/offer/RepairProjectOfferDraftCustomer";
import { resolveWizardDraftActive } from "@/lib/repair-projects/wizard-draft-detect";
import {
  repairProjectNewWizardPath,
  repairProjectOfferPath,
  repairProjectPath,
} from "@/lib/repair-projects/routes";
import type { AuthMeResponse } from "@/lib/types";

type Props = {
  projectId: string;
};

const MAX_LOGO_BYTES = 1024 * 1024;

export function RepairProjectOfferWorkspace({ projectId }: Props) {
  useRepairProjectsSectionScroll(projectId);
  const [detail, setDetail] = useState<RepairProjectDetailResponse | null>(null);
  const [data, setData] = useState<RepairProjectOfferResponse | null>(null);
  const [profile, setProfile] = useState<RepairProjectOfferProfile | null>(null);
  const [me, setMe] = useState<AuthMeResponse | null>(null);
  const [proContext, setProContext] = useState<ProContextSnapshot | null>(null);
  const [proContextReady, setProContextReady] = useState(false);
  const [objectSummary, setObjectSummary] = useState("");
  const [preview, setPreview] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [revokeOpen, setRevokeOpen] = useState(false);
  const [sayMessage, setSayMessage] = useState<string | null>(null);
  const [ackDraft, setAckDraft] = useState(false);
  const [ackErr, setAckErr] = useState(false);
  const [logoErr, setLogoErr] = useState("");
  const [contactDraft, setContactDraft] = useState({ kind: "phone", value: "", err: "" });
  const [staffDraft, setStaffDraft] = useState<{ open: boolean; name: string; err: string }>({
    open: false,
    name: "",
    err: "",
  });
  const [busy, setBusy] = useState(false);
  const [wizardDraftActive, setWizardDraftActive] = useState(false);
  const sheetRef = useRef<HTMLElement | null>(null);
  const offerApplySeq = useRef(0);
  const { pdfLoading, pdfError, downloadOfferPdf } = useOfferPdfDownload();

  const load = useCallback(async () => {
    const [d, offer, prof, auth, ctx] = await Promise.all([
      fetchRepairProjectDetail(projectId),
      fetchRepairProjectOffer(projectId),
      fetchRepairProjectOfferProfile(),
      remcardFetch<AuthMeResponse>("/api/auth/me"),
      remcardFetch<ProContextSnapshot>("/api/pro/context").catch(() => null),
    ]);
    setDetail(d);
    setData(offer);
    setProfile(prof);
    setMe(auth);
    setProContext(ctx);
    setProContextReady(Boolean(ctx));
    setWizardDraftActive(resolveWizardDraftActive({ detail: d, offer }));
    try {
      const est = await postRepairEstimate(buildEstimateRequestFromRoute(d.r));
      setObjectSummary(est.objectSummary);
    } catch {
      setObjectSummary("");
    }
  }, [projectId]);

  useEffect(() => {
    void load().catch((caught) => {
      setSayMessage(caught instanceof RemcardApiError ? caught.message : "Не удалось загрузить КП");
    });
  }, [load]);

  const partnerPageLabel = useMemo(() => {
    const site = process.env.NEXT_PUBLIC_REMCARD_SITE_URL?.replace(/\/$/, "") || "https://remcard.ru";
    const host = site.replace(/^https?:\/\//, "");
    const pid = me?.user?.publicId?.trim();
    return pid ? `${host}/pro/partners/${pid}` : `${host}/pro/partners`;
  }, [me?.user?.publicId]);

  const isCompany = me?.user?.partnerType === "COMPANY";

  const canEditPartnerProfile = useMemo(() => {
    if (!proContextReady || !me?.user) return true;
    const resolution = resolveWorkplacePartnerTypeResolution({
      user: me.user,
      proContext,
      contextReady: proContextReady,
    });
    return !resolveOrgStaffWorkplaceProfile({
      workplacePartnerType: resolution.partnerType,
      workplacePartnerTypeSource: resolution.source,
      proContext,
    });
  }, [me?.user, proContext, proContextReady]);

  const tryApplyOffer = (seq: number, next: RepairProjectOfferResponse) => {
    if (seq === offerApplySeq.current) setData(next);
  };

  const patchOffer = async (body: Parameters<typeof patchRepairProjectOffer>[1]) => {
    const seq = ++offerApplySeq.current;
    const next = await patchRepairProjectOffer(projectId, body);
    tryApplyOffer(seq, next);
  };

  const reloadOffer = async (): Promise<RepairProjectOfferResponse> => {
    const seq = ++offerApplySeq.current;
    const next = await fetchRepairProjectOffer(projectId);
    tryApplyOffer(seq, next);
    return next;
  };

  if (!detail || !data || !profile) {
    return <RepairProjectDetailSkeleton />;
  }

  const { offer, sheet } = data;
  const executorName = sheet.executorName;
  const { r } = detail;
  const offerReturnPath = repairProjectOfferPath(projectId);
  const st = OFFER_STATUS[offer.status];
  const customerTitle = r.customer?.title?.trim() || "";
  const address =
    r.address && !/адрес не указан/i.test(r.address)
      ? `${r.city}${r.address ? `, ${r.address}` : ""}`
      : "";
  const hasAck = Boolean(profile.offerAckAt);
  const publicUrl =
    offer.publicToken && !offer.tokenRevokedAt ? offerPublicUrl(offer.publicToken) : "";

  const ensureSend = async (via: string): Promise<string | null> => {
    if (!projectHasCustomer(r.customer)) {
      setSayMessage("Сначала добавьте заказчика в проект");
      return null;
    }
    if (!hasAck) {
      if (!ackDraft) {
        setAckErr(true);
        return null;
      }
      await patchRepairProjectOfferProfile({ offerAck: true });
      const prof = await fetchRepairProjectOfferProfile();
      setProfile(prof);
    }
    setBusy(true);
    try {
      await postRepairProjectOfferSend(projectId, { via });
      const seq = ++offerApplySeq.current;
      const refreshed = await fetchRepairProjectOffer(projectId);
      tryApplyOffer(seq, refreshed);
      const token = refreshed.offer.publicToken;
      const url =
        token && !refreshed.offer.tokenRevokedAt ? offerPublicUrl(token) : null;
      if (via === "copy") setSayMessage("Ссылка на предложение скопирована.");
      else if (via === "pdf") setSayMessage(null);
      else setSayMessage("Предложение отправлено. Ответ заказчика придёт в уведомлениях.");
      return url;
    } catch (caught) {
      setSayMessage(caught instanceof RemcardApiError ? caught.message : "Не удалось отправить КП");
      return null;
    } finally {
      setBusy(false);
    }
  };

  const resolvePublicLink = async (): Promise<string> => {
    if (publicUrl) return publicUrl;
    return (await ensureSend("link")) ?? "";
  };

  const resolvePublicUrlForCopy = async (): Promise<string> => {
    const existing = publicUrl.trim();
    if (existing) return existing;
    const url = await ensureSend("copy");
    if (!url) throw new Error("Не удалось создать ссылку на предложение");
    return url;
  };

  const shareViaMessenger = async () => {
    const url = await resolvePublicLink();
    if (!url) return;
    window.open(
      `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent("Коммерческое предложение по ремонту")}`,
      "_blank",
      "noopener,noreferrer",
    );
    setSayMessage("Ссылка готова — отправьте её в Telegram или MAX.");
  };

  const shareViaMail = async () => {
    const url = await resolvePublicLink();
    if (!url) return;
    const subject = encodeURIComponent(`Коммерческое предложение: ${r.name}`);
    const body = encodeURIComponent(`Здравствуйте!\n\nКоммерческое предложение по ремонту:\n${url}\n`);
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  };

  const onDownloadPdf = async () => {
    const el = sheetRef.current;
    if (!el || !sheet.number) return;
    await downloadOfferPdf({
      source: el,
      sheetNumber: sheet.number,
      beforeDownload: publicUrl ? undefined : async () => {
        await ensureSend("pdf");
      },
    });
  };

  const toggleContact = (id: string, on: boolean) => {
    const ids = new Set(offer.contactIds);
    if (on) ids.add(id);
    else ids.delete(id);
    void patchOffer({ contactIds: [...ids] });
  };

  return (
  <div className="stack rt-section" data-rt-view="offer" data-testid="rt-offer-page">
    <RepairProjectSay>{sayMessage}</RepairProjectSay>
    <Link
      href={
        wizardDraftActive ? repairProjectNewWizardPath(projectId) : repairProjectPath(projectId)
      }
      className="linkbtn rt-back"
      data-testid="rt-offer-back"
    >
      <RtIconByName name="arrow-left" />
      {wizardDraftActive ? "Расчёт" : r.name}
    </Link>

    <section
      className={`rt-offer ${preview ? "is-preview" : ""}`}
      data-testid="rt-offer"
    >
      <div className="rt-offer-head">
        <div>
          <h2 tabIndex={-1}>Коммерческое предложение</h2>
          <small>
            {r.name} · № {offer.number}
            {offer.version > 1 ? ` · версия ${offer.version}` : ""}
          </small>
        </div>
        <span className={st[1] ? `pill ${st[1]}` : "pill"} data-testid="rt-offer-head-status">
          {st[0]}
        </span>
      </div>

      <div className="rt-offer-grid">
        {preview ? (
          <section className="panel stack rt-offer-cust" data-testid="rt-offer-cust">
            <p className="rt-label">Так видит заказчик</p>
            <p className="small">
              По личной ссылке заказчик видит этот лист и может согласовать предложение или запросить
              изменения.
            </p>
            <RtButton type="button" variant="ghost" data-testid="rt-offer-preview-off" onClick={() => setPreview(false)}>
              <RtIconByName name="arrow-left" />
              Вернуться к настройке
            </RtButton>
          </section>
        ) : (
          <section className="panel stack rt-offer-set" data-testid="rt-offer-set">
            <h3>Что в предложении</h3>
            {wizardDraftActive ? (
              <RepairProjectOfferDraftCustomer
                projectId={projectId}
                onSaved={async () => {
                  const seq = ++offerApplySeq.current;
                  const [d, offer] = await Promise.all([
                    fetchRepairProjectDetail(projectId),
                    fetchRepairProjectOffer(projectId),
                  ]);
                  if (seq !== offerApplySeq.current) return;
                  setDetail(d);
                  tryApplyOffer(seq, offer);
                }}
                onError={setSayMessage}
              />
            ) : (
              <div className="rt-offer-to">
                <small>Кому</small>
                <strong>{customerTitle || "Заказчик не добавлен"}</strong>
                <small>
                  {customerTitle
                    ? "Заказчик проекта."
                    : "Добавьте заказчика на вкладке «Команда» — его имя появится в предложении."}
                </small>
              </div>
            )}
            <label className="field">
              Имя на листе
              <input
                value={offer.recipientName ?? customerTitle}
                placeholder="Как подписать заказчика"
                onChange={(e) => void patchOffer({ recipientName: e.target.value || null })}
              />
            </label>
            <label className="field">
              Срок действия
              <select
                value={offer.validDays}
                onChange={(e) => void patchOffer({ validDays: Number(e.target.value) })}
              >
                {[7, 14, 30].map((d) => (
                  <option key={d} value={d}>
                    {d} дней — до {addDaysIso(offer.documentDate, d)}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              Комментарий для заказчика
              <textarea
                rows={3}
                maxLength={400}
                placeholder="Например: начать можем с 15 декабря, материалы закупаю со скидкой"
                value={offerStr(offer.comment)}
                onChange={(e) => void patchOffer({ comment: e.target.value })}
              />
            </label>
            <label className="rt-check">
              <input
                type="checkbox"
                checked={offer.showStageSums}
                onChange={(e) => void patchOffer({ showStageSums: e.target.checked })}
              />
              <span>Показывать суммы по этапам</span>
            </label>

            <div className="rt-offer-contacts" data-testid="rt-offer-contacts">
              <strong>Контакты для заказчика</strong>
              {isCompany ? (
                <label className="field">
                  Кто ответит на вопросы
                  <select
                    data-testid="rt-offer-resp"
                    value={offer.responsibleKey ?? ""}
                    onChange={(e) => {
                      const v = e.target.value;
                      if (v === "add") {
                        setStaffDraft({ open: true, name: "", err: "" });
                        return;
                      }
                      void patchOffer({ responsibleKey: v || null });
                    }}
                  >
                    <option value="">
                      {executorName}
                      {isCompany ? " — общий контакт" : " — я"}
                    </option>
                    {profile.staff.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                    <option value="add">Добавить сотрудника…</option>
                  </select>
                </label>
              ) : null}
              {staffDraft.open ? (
                <div className="rt-contact-add" data-testid="rt-staff-add">
                  <input
                    data-testid="rt-staff-name"
                    value={staffDraft.name}
                    placeholder="Имя и фамилия"
                    onChange={(e) => setStaffDraft((s) => ({ ...s, name: e.target.value }))}
                  />
                  <div className="row">
                    <RtButton
                      type="button"
                      className="rt-btn-sm primary"
                      data-testid="rt-staff-save"
                      onClick={() => {
                        const name = staffDraft.name.trim();
                        if (!name) {
                          setStaffDraft((s) => ({ ...s, err: "Введите имя" }));
                          return;
                        }
                        void postRepairProjectOfferStaff({ name }).then(async (res) => {
                          setProfile(res.profile);
                          setStaffDraft({ open: false, name: "", err: "" });
                          await patchOffer({ responsibleKey: res.staff.id });
                        });
                      }}
                    >
                      Сохранить
                    </RtButton>
                    <RtButton
                      type="button"
                      variant="ghost"
                      className="rt-btn-sm"
                      onClick={() => setStaffDraft({ open: false, name: "", err: "" })}
                    >
                      Отмена
                    </RtButton>
                  </div>
                  {staffDraft.err ? (
                    <p className="field-error" role="alert">
                      {staffDraft.err}
                    </p>
                  ) : null}
                </div>
              ) : null}

              <div className="rt-contact-list" role="group" aria-label="Что показать на листе">
                {profile.contacts.map((x) => (
                  <div key={x.id} className="rt-contact">
                    <label className="rt-check">
                      <input
                        type="checkbox"
                        data-testid={`rt-contact-${x.id}`}
                        checked={offer.contactIds.includes(x.id)}
                        onChange={(e) => toggleContact(x.id, e.target.checked)}
                      />
                      <span>
                        <b>{x.value}</b>
                        <small>{CONTACT_KIND_LABEL[x.kind] ?? x.kind}</small>
                      </span>
                    </label>
                    {x.base ? null : (
                      <button
                        type="button"
                        className="rt-pick-del"
                        aria-label={`Убрать из профиля: ${x.value}`}
                        onClick={() => {
                          void deleteRepairProjectOfferContact(x.id).then(setProfile);
                        }}
                      >
                        <RtIconByName name="x" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div className="rt-contact-add" data-testid="rt-contact-add">
                <div className="rt-contact-new">
                  <select
                    data-testid="rt-contact-kind"
                    value={contactDraft.kind}
                    onChange={(e) => setContactDraft((d) => ({ ...d, kind: e.target.value }))}
                  >
                    {["phone", "site", "chat", "mail"].map((k) => (
                      <option key={k} value={k}>
                        {CONTACT_KIND_LABEL[k]}
                      </option>
                    ))}
                  </select>
                  <input
                    data-testid="rt-contact-value"
                    value={contactDraft.value}
                    placeholder={CONTACT_KIND_PLACEHOLDER[contactDraft.kind]}
                    onChange={(e) => setContactDraft((d) => ({ ...d, value: e.target.value }))}
                  />
                </div>
                <RtButton
                  type="button"
                  className="rt-btn-sm"
                  data-testid="rt-contact-save"
                  onClick={() => {
                    const value = contactDraft.value.trim();
                    if (!value) {
                      setContactDraft((d) => ({ ...d, err: "Введите контакт" }));
                      return;
                    }
                    void postRepairProjectOfferContact({
                      kind: contactDraft.kind,
                      value,
                    }).then(async (res) => {
                      setProfile(res.profile);
                      setContactDraft({ kind: "phone", value: "", err: "" });
                      const ids = [...offer.contactIds, res.contact.id];
                      await patchOffer({ contactIds: ids });
                    });
                  }}
                >
                  <RtIconByName name="plus" />
                  Добавить контакт
                </RtButton>
                {contactDraft.err ? (
                  <p className="field-error" role="alert">
                    {contactDraft.err}
                  </p>
                ) : null}
              </div>
              <small>
                Новые контакты и сотрудники сохраняются в профиле — в следующих предложениях выберете
                их из списка.
              </small>
            </div>

            <div className="rt-offer-logo" data-testid="rt-offer-brand">
              <strong className="rt-offer-from">От кого предложение</strong>
              <div className="rt-offer-logo-top">
                <span className="rt-offer-logo-prev">
                  {sheet.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={sheet.logoUrl} alt="" />
                  ) : (
                    executorName.slice(0, 2).toUpperCase()
                  )}
                </span>
                <div>
                  <strong data-testid="rt-offer-brand-name">{executorName}</strong>
                  <small data-testid="rt-offer-brand-src">
                    {offerBrandSourceLabel(sheet.logoSource)}
                  </small>
                </div>
              </div>
              <div className="row">
                <label className="btn rt-btn-sm rt-file">
                  <RtIconByName name="upload" />
                  <span>
                    {sheet.logoSource === "offer" ? "Заменить логотип" : "Загрузить свой логотип"}
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    data-testid="rt-offer-logo-file"
                    hidden
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (!file) return;
                      if (file.size > MAX_LOGO_BYTES) {
                        setLogoErr("Файл слишком большой (макс. 1 МБ)");
                        return;
                      }
                      setLogoErr("");
                      void uploadRepairProjectOfferLogo(file).then(async (res) => {
                        setProfile(res.profile);
                        await reloadOffer();
                        setSayMessage(
                          "Свой логотип добавлен: он будет во всех ваших предложениях. Логотип в профиле не изменился.",
                        );
                      });
                    }}
                  />
                </label>
                {sheet.logoSource === "offer" ? (
                  <RtButton
                    type="button"
                    variant="ghost"
                    className="rt-btn-sm"
                    data-testid="rt-offer-logo-del"
                    onClick={() =>
                      void deleteRepairProjectOfferLogo().then(async (prof) => {
                        setProfile(prof);
                        const refreshed = await reloadOffer();
                        setSayMessage(
                          refreshed.sheet.logoSource === "profile"
                            ? "Свой логотип убран: на листе снова логотип из профиля."
                            : "Свой логотип убран: на листе снова инициалы.",
                        );
                      })
                    }
                  >
                    {sheet.hasProfileLogo ? "Вернуть из профиля" : "Убрать свой логотип"}
                  </RtButton>
                ) : canEditPartnerProfile ? (
                  <Link
                    href={profileHrefForOfferLogo(offerReturnPath)}
                    className="btn rt-btn-sm ghost"
                    data-testid="rt-offer-brand-edit"
                  >
                    <RtIconByName name="user-round" />
                    Изменить в профиле
                  </Link>
                ) : null}
              </div>
              {logoErr ? (
                <p className="field-error" role="alert">
                  {logoErr}
                </p>
              ) : null}
            </div>

            <div className="rt-offer-exec" data-testid="rt-offer-exec">
              <label className="field">
                Статус исполнителя
                <select
                  data-testid="rt-exec-legal"
                  value={profile.execLegal}
                  onChange={(e) => {
                    void patchRepairProjectOfferProfile({ execLegal: e.target.value }).then(setProfile);
                  }}
                >
                  {EXEC_LEGAL_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>
              {profile.execLegal ? (
                <label className="field">
                  ИНН
                  <input
                    data-testid="rt-exec-inn"
                    value={profile.inn ?? ""}
                    inputMode="numeric"
                    maxLength={12}
                    placeholder="Необязательно"
                    onChange={(e) => {
                      void patchRepairProjectOfferProfile({ inn: e.target.value }).then(setProfile);
                    }}
                  />
                </label>
              ) : null}
              <small>Необязательно: статус есть не у всех. Сохраняется в профиле.</small>
            </div>

            <Link href={repairProjectPath(projectId, "calcs")} className="btn" data-testid="rt-offer-edit">
              <RtIconByName name="pencil" />
              Изменить суммы и этапы
            </Link>
          </section>
        )}

        <div className="rt-offer-sheet" ref={(node) => { sheetRef.current = node; }}>
          <RepairProjectOfferSheetView
            sheet={{
              ...sheet,
              showStageSums: offer.showStageSums,
              comment: offer.comment ?? sheet.comment,
              recipientName: offer.recipientName ?? sheet.recipientName,
              execLegal: sheet.execLegal ?? "",
            }}
            projectName={r.name}
            objectSummary={objectSummary}
            address={address}
            partnerPageLabel={partnerPageLabel}
            onOpenTerms={() => setTermsOpen(true)}
          />
        </div>

        {!preview ? (
          <section className="panel stack rt-offer-send" data-testid="rt-offer-send">
            <div className="row between">
              <h3>Отправить на согласование</h3>
              <span data-testid="rt-offer-status">
                <RtPill tone={st[1]}>{st[0]}</RtPill>
              </span>
            </div>
            {offer.status === "changes" ? (
              <p className="notice accent rt-note">
                <RtIconByName name="message-square" />
                <span>
                  <strong>Заказчик просит изменить{offer.changesText ? ":" : "."}</strong>{" "}
                  {offer.changesText ? `«${offer.changesText}»` : ""} Поправьте суммы и отправьте новую
                  версию.
                </span>
              </p>
            ) : null}
            {offer.offerStale ? (
              <p className="notice accent rt-note" data-testid="rt-offer-stale">
                <RtIconByName name="triangle-alert" />
                <span>
                  План изменился после отправки: у заказчика{" "}
                  {offer.sentTotal != null ? formatRub(offer.sentTotal) : "—"}, сейчас{" "}
                  {formatRub(offer.offerRepair)}. Отправьте новую версию.
                </span>
              </p>
            ) : null}
            {offer.amountWarning ? (
              <p className="notice rt-note" data-testid="rt-offer-diff">
                <RtIconByName name="triangle-alert" />
                <span>
                  Сумма заметно отличается от расчёта калькулятора — проверьте её перед отправкой.
                </span>
              </p>
            ) : null}

            {!hasAck ? (
              <label
                className={`rt-check rt-offer-ack${ackErr ? " is-err" : ""}`}
                data-testid="rt-offer-ack"
              >
                <input
                  type="checkbox"
                  checked={ackDraft}
                  onChange={(e) => {
                    setAckDraft(e.target.checked);
                    setAckErr(false);
                  }}
                />
                <span>
                  {profile.offerAckText}{" "}
                  <button type="button" className="linkbtn" onClick={() => setTermsOpen(true)}>
                    Условия КП и оферта для партнёров
                  </button>
                </span>
              </label>
            ) : null}
            {ackErr ? (
              <p className="field-error" role="alert">
                Отметьте, что отвечаете за расчёт, — и отправляйте.
              </p>
            ) : !hasAck ? (
              <small className="rt-offer-legal">Отметка нужна один раз, при первой отправке.</small>
            ) : null}

            <small className="rt-offer-legal" data-testid="rt-offer-legal">
              Вы отправляете КП от своего имени. Проверьте суммы и пункты «Не входит в стоимость» — за
              них отвечаете вы.
            </small>

            <div className="rt-send">
              <div className="rt-send-row">
                <span className="rt-ico">
                  <RtIconByName name="user-round-check" />
                </span>
                <div>
                  <strong>В кабинет RemCard</strong>
                  <small>
                    {customerTitle
                      ? `${offer.recipientName ?? customerTitle} увидит предложение в разделе «Мой ремонт» и получит уведомление.`
                      : "Добавьте заказчика в проект, чтобы отправить в кабинет."}
                  </small>
                </div>
                {customerTitle ? (
                  <RtButton
                    type="button"
                    variant="primary"
                    className="rt-btn-sm"
                    data-testid="rt-offer-send-cabinet"
                    disabled={busy}
                    onClick={() => void ensureSend("cabinet")}
                  >
                    Отправить
                  </RtButton>
                ) : null}
              </div>
              <div className="rt-send-row is-col">
                <span className="rt-ico">
                  <RtIconByName name="link" />
                </span>
                <div>
                  <strong>Ссылкой</strong>
                  <small>Заказчик откроет лист в браузере, регистрация не нужна.</small>
                </div>
                <div className="rt-send-body">
                  <label className="field">
                    Ссылка
                    <input readOnly id="rt-offer-url" value={publicUrl} />
                  </label>
                  <div className="rt-linkshare">
                    <CopyButton
                      label="Скопировать ссылку"
                      copiedLabel="Скопировано"
                      variant="primary"
                      value={publicUrl}
                      resolveValue={resolvePublicUrlForCopy}
                      disabled={busy}
                      data-testid="rt-link-copy"
                    />
                    <RtButton type="button" disabled={busy} onClick={() => void shareViaMessenger()}>
                      <RtIconByName name="send" />
                      Отправить в Telegram или MAX
                    </RtButton>
                    <RtButton type="button" disabled={busy} onClick={() => void shareViaMail()}>
                      <RtIconByName name="mail" />
                      Отправить на почту
                    </RtButton>
                  </div>
                </div>
              </div>
              <div className="rt-send-row">
                <span className="rt-ico">
                  <RtIconByName name="file-down" />
                </span>
                <div>
                  <strong>PDF-файлом</strong>
                  <small>Лист А4: можно приложить к письму или распечатать.</small>
                </div>
                <RtButton
                  type="button"
                  className="rt-btn-sm"
                  data-testid="rt-offer-pdf"
                  disabled={busy || pdfLoading}
                  onClick={() => void onDownloadPdf()}
                >
                  <RtIconByName name="download" />
                  {pdfLoading ? "Загрузка PDF…" : "Скачать PDF"}
                </RtButton>
                {pdfError ? (
                  <p className="small" role="alert" data-testid="rt-offer-pdf-error">
                    {pdfError}
                  </p>
                ) : null}
              </div>
            </div>

            {publicUrl && !offer.tokenRevokedAt ? (
              <RtButton type="button" variant="ghost" disabled={busy} onClick={() => setRevokeOpen(true)}>
                Отозвать ссылку
              </RtButton>
            ) : null}

            <RtButton
              type="button"
              variant="default"
              data-testid="rt-offer-preview"
              onClick={() => setPreview(true)}
            >
              <RtIconByName name="eye" />
              Как увидит заказчик
            </RtButton>

            {wizardDraftActive ? <RepairProjectOfferDraftPanel projectId={projectId} /> : null}

            {(offer.eventLog ?? []).length ? (
              <ul className="rt-offer-log" data-testid="rt-offer-log">
                {(offer.eventLog ?? []).map((entry) => (
                  <li key={`${entry.at}:${entry.text}`}>
                    <span>{entry.text}</span>
                    <small>{formatOfferLogTime(entry.at)}</small>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        ) : null}
      </div>
    </section>

    <RepairProjectOfferTermsDialog
      open={termsOpen}
      sheet={sheet}
      partnerPageLabel={partnerPageLabel}
      onClose={() => setTermsOpen(false)}
    />

    <RtDialog open={revokeOpen} title="Отозвать ссылку на КП?" onClose={() => setRevokeOpen(false)}>
      <p>Старая ссылка перестанет открываться. Можно будет отправить новую версию.</p>
      <div className="rt-dialog-foot row">
        <RtButton type="button" variant="ghost" onClick={() => setRevokeOpen(false)}>
          Отмена
        </RtButton>
        <RtButton
          type="button"
          variant="primary"
          disabled={busy}
          onClick={() => {
            setBusy(true);
            const seq = ++offerApplySeq.current;
            void postRepairProjectOfferRevoke(projectId)
              .then(() => fetchRepairProjectOffer(projectId))
              .then((next) => {
                tryApplyOffer(seq, next);
                setRevokeOpen(false);
                setSayMessage("Ссылка на КП отозвана.");
              })
              .catch((caught) => {
                setSayMessage(
                  caught instanceof RemcardApiError ? caught.message : "Не удалось отозвать ссылку",
                );
              })
              .finally(() => setBusy(false));
          }}
        >
          Отозвать ссылку
        </RtButton>
      </div>
    </RtDialog>
  </div>
  );
}