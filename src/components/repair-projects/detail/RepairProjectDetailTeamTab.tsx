"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RtLoadBar } from "@/components/repair-projects/RtLoadBar";
import { RtPill } from "@/components/repair-projects/RtPill";
import { RepairProjectAddMemberDialog } from "@/components/repair-projects/team/RepairProjectAddMemberDialog";
import { RepairProjectAssignDialog } from "@/components/repair-projects/team/RepairProjectAssignDialog";
import { RepairProjectMemberSeesDialog } from "@/components/repair-projects/team/RepairProjectMemberSeesDialog";
import { RepairProjectCustomerLinkDialog } from "@/components/repair-projects/customer/RepairProjectCustomerLinkDialog";
import { useRepairProjectWorkerLinkDialog } from "@/components/repair-projects/worker/useRepairProjectWorkerLinkDialog";
import { repairProjectPublicUrl } from "@/lib/repair-projects/customer-public-ui";
import {
  fetchRepairProjectDetail,
  mergeProgressLinkIntoDetail,
  patchRepairProjectMemberSees,
  patchRepairProjectRights,
  postRepairProjectMember,
  postRepairProjectProgressLinkRevoke,
  postRepairProjectProgressLinkSend,
} from "@/lib/repair-projects/api";
import type { PatchRepairProjectRightsBody } from "@/lib/repair-projects/lifecycle-types";
import { RepairProjectLifecycleJournalPanel } from "@/components/repair-projects/lifecycle/RepairProjectLifecycleJournalPanel";
import { RepairProjectLifecycleRightsPanel } from "@/components/repair-projects/lifecycle/RepairProjectLifecycleRightsPanel";
import type { RepairProjectDetailResponse } from "@/lib/repair-projects/detail-types";
import {
  accessPillTone,
  customerKindLabel,
  memberInitials,
  teamExecutorRows,
} from "@/lib/repair-projects/team-logic";
import { repairProjectCustomerViewPath } from "@/lib/repair-projects/routes";
import type { PostRepairProjectAssignBody, PostRepairProjectMemberBody } from "@/lib/repair-projects/team-types";
import {
  runRepairProjectAssignFlow,
  type RepairProjectAssignSubmitResult,
} from "@/lib/repair-projects/worker-link-flow";
import type { RepairNavigatorRef } from "@/lib/repair-projects/wizard-types";
import {
  teamKnowExecutorNote,
  teamKnowLeadNote,
  teamKnowModeLabel,
} from "@/lib/repair-projects/team-know-logic";
import {
  loadOf,
  memberStageItems,
  type MemberStageItem,
  stageExecStatusLabel,
  stageLoadBusy,
} from "@/lib/repair-projects/load-logic";
import { navigatorStageIcon } from "@/lib/repair-projects/project-route-logic";
import { repairProjectPersonPath, repairProjectStagePath } from "@/lib/repair-projects/routes";
import { resolvedTeamRights } from "@/lib/repair-projects/team-rights-logic";
import { seesOfMember, seesText, viewerSeesCustomer } from "@/lib/repair-projects/sees-logic";
import type { RepairProjectMemberSees } from "@/lib/repair-projects/team-types";

type Props = {
  projectId: string;
  detail: RepairProjectDetailResponse;
  navigator: RepairNavigatorRef;
  onDetailChange: (next: RepairProjectDetailResponse) => void;
  onSay: (message: string | null) => void;
  onMoneyRefresh?: () => void;
};

function TeamMemberLoadBlock({
  projectId,
  project,
  viewer,
  memberId,
  personKey,
  navigator,
}: {
  projectId: string;
  project: RepairProjectDetailResponse["r"];
  viewer: RepairProjectDetailResponse["viewer"];
  memberId: string;
  personKey: string | null;
  navigator: RepairNavigatorRef;
}) {
  const leadMemberId =
    project.team?.members?.find((m) => m.role === "lead")?.id ??
    project.members.find((m) => m.role === "lead")?.id ??
    null;
  const items = memberStageItems(project, memberId, leadMemberId);
  if (!items.length) return null;
  const load = loadOf(items);
  return (
    <div className="rt-exec-load" data-testid="rt-exec-load">
      <RtLoadBar load={load} />
      <div className="rt-exec-stages">
        {items.map((item: MemberStageItem) => {
          const chipClass = stageLoadBusy(item.stage.status) ? "active" : item.stage.status;
          return (
            <Link
              key={item.stage.id}
              href={repairProjectStagePath(projectId, item.stage.stageL1Id)}
              className={`rt-exec-stage is-${chipClass}`}
              data-testid="rt-exec-stage"
            >
              <RtIconByName name={navigatorStageIcon(navigator, item.stage.stageL1Id)} />
              <span>{item.stage.name}</span>
              <small>{stageExecStatusLabel(item.stage, viewer, project)}</small>
            </Link>
          );
        })}
        {viewer.isLead && memberId !== viewer.memberId && personKey ? (
          <Link
            href={repairProjectPersonPath(personKey)}
            className="linkbtn rt-exec-all"
            data-testid="rt-exec-all"
          >
            Во всех проектах
          </Link>
        ) : null}
      </div>
    </div>
  );
}

export function RepairProjectDetailTeamTab({
  projectId,
  detail,
  navigator,
  onDetailChange,
  onSay,
  onMoneyRefresh,
}: Props) {
  const searchParams = useSearchParams();
  const scrolledRightsRef = useRef(false);
  const { r, viewer } = detail;
  const teamRights = resolvedTeamRights(r, viewer.isLead);

  useEffect(() => {
    if (scrolledRightsRef.current) return;
    if (searchParams.get("scrollTeamEdit") !== "1") return;
    const el = document.querySelector('[data-testid="rt-team-edit"]');
    if (!el) return;
    scrolledRightsRef.current = true;
    el.scrollIntoView({ block: "center" });
  }, [searchParams, teamRights?.view]);
  const teamMembers = r.team?.members ?? [];
  const executorsForAssign = teamMembers.filter(
    (m) => m.role === "executor" && m.status !== "removed",
  );
  const rows = useMemo(
    () => teamExecutorRows(r, teamMembers, viewer),
    [r, teamMembers, viewer],
  );

  const memberName = useCallback(
    (memberId: string | null) => {
      if (!memberId) return "";
      if (memberId === viewer.memberId) return "вы";
      return teamMembers.find((m) => m.id === memberId)?.name ?? "";
    },
    [teamMembers, viewer.memberId],
  );

  const defaultStage =
    r.stages.find((s) => s.status === "active") ?? r.stages[0] ?? null;

  const [assignOpen, setAssignOpen] = useState(false);
  const [assignMemberId, setAssignMemberId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [seesMemberId, setSeesMemberId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const canManage = viewer.isLead && r.state !== "done";
  const seesMember =
    seesMemberId != null
      ? teamMembers.find((m) => m.id === seesMemberId) ?? null
      : null;
  const showCustomer = viewerSeesCustomer(viewer.isLead, viewer.sees);

  const patchRightsAndRefresh = useCallback(
    async (body: PatchRepairProjectRightsBody, sayMessage: string) => {
      setBusy(true);
      try {
        await patchRepairProjectRights(projectId, body);
        const next = await fetchRepairProjectDetail(projectId);
        onDetailChange(next);
        onSay(sayMessage);
      } catch {
        onSay("Не удалось изменить права.");
      } finally {
        setBusy(false);
      }
    },
    [onDetailChange, onSay, projectId],
  );

  const workerLinkUi = useRepairProjectWorkerLinkDialog({
    projectId,
    detail,
    onDetailChange,
    onSay,
    canManage,
  });

  const submitAssign = async (
    body: PostRepairProjectAssignBody,
  ): Promise<RepairProjectAssignSubmitResult> => {
    setBusy(true);
    try {
      const result = await runRepairProjectAssignFlow(projectId, detail, body);
      if (!result.ok) {
        if (result.linkDuplicate) return { ok: false, linkDuplicate: true };
        onSay(result.message);
        return { ok: false, message: result.message };
      }
      onDetailChange(result.detail);
      onMoneyRefresh?.();
      return {
        ok: true,
        sayMessage: result.sayMessage,
        workerLinkTarget: result.workerLinkTarget,
      };
    } finally {
      setBusy(false);
    }
  };

  const runAddMember = async (body: PostRepairProjectMemberBody) => {
    setBusy(true);
    try {
      const next = await postRepairProjectMember(projectId, body);
      onDetailChange(next);
      setAddOpen(false);
      onSay("Исполнитель добавлен в команду проекта.");
    } catch {
      onSay("Не удалось добавить исполнителя.");
    } finally {
      setBusy(false);
    }
  };

  const customer = r.customer;
  const link = r.progressLink;
  const publicUrl =
    link?.publicToken && !link.tokenRevokedAt
      ? repairProjectPublicUrl(link.publicToken)
      : "";

  const saveMemberSees = async (memberId: string, sees: RepairProjectMemberSees) => {
    const name = teamMembers.find((m) => m.id === memberId)?.name ?? "Исполнитель";
    setBusy(true);
    try {
      const next = await patchRepairProjectMemberSees(projectId, memberId, { sees });
      onDetailChange(next);
      setSeesMemberId(null);
      onSay(`${name}: ${seesText(sees).toLowerCase()}.`);
    } catch {
      onSay("Не удалось сохранить доступ.");
    } finally {
      setBusy(false);
    }
  };

  const ensureCustomerLink = async (): Promise<string | null> => {
    try {
      const sent = await postRepairProjectProgressLinkSend(projectId);
      onDetailChange(mergeProgressLinkIntoDetail(detail, sent));
      const token = sent.publicToken;
      return token && !sent.tokenRevokedAt ? repairProjectPublicUrl(token) : null;
    } catch {
      onSay("Не удалось создать ссылку.");
      return null;
    }
  };

  return (
    <>
      {!showCustomer ? (
        <section className="panel stack" data-testid="rt-cust-closed">
          <h3>Заказчик</h3>
          <p className="muted">Данные заказчика ведущий вам не открыл.</p>
        </section>
      ) : (
      <section className="panel stack">
        <div className="row between">
          <h3>Заказчик</h3>
          {customer ? <RtPill>{customerKindLabel(customer.kind)}</RtPill> : null}
        </div>
        {customer?.members?.length ? (
          <div className="rt-people">
            {customer.members.map((m, index) => (
              <div key={`${m.name}-${index}`} className="rt-person">
                <span className="rt-ava">{memberInitials(m.name)}</span>
                <div>
                  <strong>{m.name}</strong>
                  <small>
                    {m.main
                      ? "Главный заказчик: принимает сметы и этапы"
                      : "Участник: видит проект"}
                    {m.access ? ` · ${m.access}` : ""}
                  </small>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <>
            <p className="muted">Заказчик пока не добавлен.</p>
            {canManage && viewer.canViewQuotes ? (
              <Link
                href={repairProjectCustomerViewPath(projectId, "team")}
                className="btn rt-btn-sm"
                data-testid="rt-team-cust-add"
              >
                Добавить заказчика
              </Link>
            ) : null}
          </>
        )}
        {canManage && customer ? (
          <div className="row">
            <RtButton
              variant="ghost"
              className="rt-btn-sm"
              data-testid="rt-customer-link"
              onClick={() => setShareOpen(true)}
            >
              <RtIconByName name="share-2" />
              Ссылка для заказчика
            </RtButton>
            {publicUrl && !link?.tokenRevokedAt ? (
              <RtButton
                variant="ghost"
                className="rt-btn-sm"
                disabled={busy}
                onClick={() =>
                  void (async () => {
                    setBusy(true);
                    try {
                      const revoked = await postRepairProjectProgressLinkRevoke(projectId);
                      onDetailChange(mergeProgressLinkIntoDetail(detail, revoked));
                      onSay("Ссылка отозвана.");
                    } catch {
                      onSay("Не удалось отозвать ссылку.");
                    } finally {
                      setBusy(false);
                    }
                  })()
                }
              >
                Отозвать ссылку
              </RtButton>
            ) : null}
          </div>
        ) : null}
        {customer && customer.kind !== "person" ? (
          <small className="muted">
            Сторона заказчика одна. Доступ к проекту есть у всех её участников: они видят смету,
            ход работ и то, что отмечено «Показать заказчику».
          </small>
        ) : null}
      </section>
      )}

      <section className="panel stack">
        <div className="row between">
          <h3>Исполнители</h3>
          {canManage ? (
            <div className="row">
              <RtButton
                variant="primary"
                className="rt-btn-sm"
                data-testid="rt-assign"
                onClick={() => {
                  setAssignMemberId(null);
                  setAssignOpen(true);
                }}
              >
                <RtIconByName name="user-plus" />
                Поручить этап
              </RtButton>
            </div>
          ) : null}
        </div>
        {rows.map((row) => {
          const showLoad = (viewer.isLead || row.isViewer) && row.memberId;
          return (
            <div key={row.key} className="rt-row rt-exec" data-testid="rt-exec">
              <div className="rt-row-main">
                <strong>{row.name}</strong>
                <small>
                  {row.roleLine}
                  {row.roleLine ? " · " : ""}
                  {row.partLine}
                </small>
                {canManage && row.canReassign && row.memberId ? (() => {
                  const tm = teamMembers.find((m) => m.id === row.memberId);
                  const memberSees = tm ? seesOfMember(tm) : undefined;
                  return memberSees ? (
                    <small data-testid="rt-exec-sees">{seesText(memberSees)}</small>
                  ) : null;
                })() : null}
              </div>
              <RtPill tone={accessPillTone(row.access)}>{row.accessLabel}</RtPill>
              {row.workerLink?.readyAt ? (
                <RtPill tone="good" data-testid="rt-worker-ready">
                  Готово к проверке
                </RtPill>
              ) : null}
              {canManage && row.access === "by_link" && row.memberId ? (
                <RtButton
                  variant="ghost"
                  className="rt-btn-sm"
                  data-testid="rt-worker-link"
                  onClick={() => workerLinkUi.openForMember(row.memberId!)}
                >
                  <RtIconByName name="link" />
                  Ссылка мастеру
                </RtButton>
              ) : null}
              {canManage && row.canReassign && row.memberId ? (
                <>
                  <RtButton
                    className="rt-btn-sm"
                    onClick={() => {
                      setAssignMemberId(row.memberId);
                      setAssignOpen(true);
                    }}
                  >
                    Сменить
                  </RtButton>
                  {teamMembers.find((m) => m.id === row.memberId)?.sees ? (
                    <RtButton
                      className="rt-btn-sm"
                      data-testid="rt-exec-sees-btn"
                      onClick={() => setSeesMemberId(row.memberId)}
                    >
                      Доступ
                    </RtButton>
                  ) : null}
                </>
              ) : null}
              {showLoad ? (
                <TeamMemberLoadBlock
                  projectId={projectId}
                  project={r}
                  viewer={viewer}
                  memberId={row.memberId!}
                  personKey={row.personKey}
                  navigator={navigator}
                />
              ) : null}
            </div>
          );
        })}
        {canManage ? (
          <RtButton
            variant="ghost"
            className="rt-btn-sm"
            data-testid="rt-team-add-member"
            onClick={() => setAddOpen(true)}
          >
            <RtIconByName name="user-plus" />
            Добавить исполнителя
          </RtButton>
        ) : null}
        <small className="muted">
          {viewer.isLead
            ? "Каждый исполнитель видит только свою часть проекта и адрес объекта. Если сменить ответственного, этап увидит новый исполнитель, а прежний перестанет его видеть."
            : "Вы видите заказчика, адрес и свою часть. Другие исполнители и их суммы вам не показываются."}
        </small>
      </section>

      {viewer.isLead && teamRights ? (
        <>
          <RepairProjectLifecycleRightsPanel
            downloadForWorkers={r.downloadForWorkers ?? false}
            teamRights={teamRights}
            busy={busy}
            onToggleDownload={() => {
              const nextVal = !r.downloadForWorkers;
              void patchRightsAndRefresh(
                { downloadForWorkers: nextVal },
                nextVal
                  ? "Исполнители могут скачивать версию «Для заказчика»."
                  : "Скачивание для исполнителей отключено.",
              );
            }}
            onToggleTeamView={() => {
              const nextView = !teamRights.view;
              void patchRightsAndRefresh(
                {
                  leadSeesTeamWork: nextView,
                  ...(nextView ? {} : { leadEditsTeamWork: false }),
                },
                nextView
                  ? "Вы снова видите работу исполнителей."
                  : "Просмотр работы исполнителей отключён.",
              );
            }}
            onToggleTeamEdit={() => {
              const nextEdit = !teamRights.edit;
              void patchRightsAndRefresh(
                { leadEditsTeamWork: nextEdit },
                nextEdit
                  ? "Теперь вы можете менять этапы исполнителей. О каждом изменении они получат уведомление."
                  : "Этапы исполнителей снова открываются только для просмотра.",
              );
            }}
          />
          <RepairProjectLifecycleJournalPanel projectId={projectId} />
        </>
      ) : null}

      <section className="panel stack" data-testid="rt-know-panel">
        <div className="row between">
          <h3>Подсказки и рекомендации</h3>
          <RtPill>{teamKnowModeLabel(r.team?.customer?.know)}</RtPill>
        </div>
        <small className="muted">
          {viewer.isLead
            ? teamKnowLeadNote(r.team?.customer?.know ?? "peers")
            : teamKnowExecutorNote(
                r.members.find((m) => m.role === "lead")?.displayName ?? "ведущий",
                r.team?.customer?.know ?? "peers",
              )}
        </small>
      </section>

      {defaultStage ? (
        <RepairProjectAssignDialog
          open={assignOpen}
          title={`Поручить: ${defaultStage.name}`}
          stage={defaultStage}
          stageL1Id={defaultStage.stageL1Id}
          navigator={navigator}
          executors={executorsForAssign}
          viewerMemberId={viewer.memberId}
          memberName={memberName}
          preselectMemberId={assignMemberId}
          busy={busy}
          showFundSum={viewer.isLead && viewer.canSeeMoney}
          scopeWhole={r.scope === "whole"}
          onClose={() => setAssignOpen(false)}
          onSubmit={submitAssign}
          onAssigned={(result) => {
            setAssignOpen(false);
            if (result.workerLinkTarget) {
              workerLinkUi.openForMember(result.workerLinkTarget.memberId, {
                banner: result.sayMessage,
              });
            } else {
              onSay(result.sayMessage);
            }
          }}
          onWorkerLink={(memberId) => workerLinkUi.openForMember(memberId)}
        />
      ) : null}

      <RepairProjectAddMemberDialog
        open={addOpen}
        busy={busy}
        onClose={() => setAddOpen(false)}
        onSubmit={runAddMember}
      />

      <RepairProjectCustomerLinkDialog
        open={shareOpen}
        busy={busy}
        publicUrl={publicUrl}
        onClose={() => setShareOpen(false)}
        onEnsureUrl={ensureCustomerLink}
        onCopied={() => onSay("Ссылка скопирована.")}
      />

      <RepairProjectMemberSeesDialog
        open={seesMemberId != null}
        member={seesMember}
        busy={busy}
        onClose={() => setSeesMemberId(null)}
        onSave={saveMemberSees}
      />

      {workerLinkUi.dialog}
    </>
  );
}