"use client";

import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RtPill } from "@/components/repair-projects/RtPill";
import { RepairProjectAddMemberDialog } from "@/components/repair-projects/team/RepairProjectAddMemberDialog";
import { RepairProjectAssignDialog } from "@/components/repair-projects/team/RepairProjectAssignDialog";
import { RepairProjectCustomerLinkDialog } from "@/components/repair-projects/customer/RepairProjectCustomerLinkDialog";
import { RepairProjectWorkerLinkDialog } from "@/components/repair-projects/worker/RepairProjectWorkerLinkDialog";
import { repairProjectPublicUrl } from "@/lib/repair-projects/customer-public-ui";
import { repairProjectWorkerPublicUrl } from "@/lib/repair-projects/worker-public-ui";
import {
  mergeProgressLinkIntoDetail,
  mergeWorkerLinkIntoDetail,
  patchRepairProjectRights,
  postRepairProjectAssign,
  postRepairProjectMember,
  postRepairProjectProgressLinkRevoke,
  postRepairProjectProgressLinkSend,
  postRepairProjectWorkerLink,
  postRepairProjectWorkerLinkRevoke,
} from "@/lib/repair-projects/api";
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
import type { PostRepairProjectMemberBody } from "@/lib/repair-projects/team-types";
import type { RepairNavigatorRef } from "@/lib/repair-projects/wizard-types";
import {
  teamKnowExecutorNote,
  teamKnowLeadNote,
  teamKnowModeLabel,
} from "@/lib/repair-projects/team-know-logic";

type Props = {
  projectId: string;
  detail: RepairProjectDetailResponse;
  navigator: RepairNavigatorRef;
  onDetailChange: (next: RepairProjectDetailResponse) => void;
  onSay: (message: string | null) => void;
  onMoneyRefresh?: () => void;
};

export function RepairProjectDetailTeamTab({
  projectId,
  detail,
  navigator,
  onDetailChange,
  onSay,
  onMoneyRefresh,
}: Props) {
  const { r, viewer } = detail;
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
  const [workerMemberId, setWorkerMemberId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const canManage = viewer.isLead && r.state !== "done";

  const runAssign = async (body: Parameters<typeof postRepairProjectAssign>[1]) => {
    setBusy(true);
    try {
      const next = await postRepairProjectAssign(projectId, body);
      onDetailChange(next);
      setAssignOpen(false);
      onMoneyRefresh?.();
      onSay("Задачи поручены. Исполнитель увидит их в «Моих задачах».");
    } catch {
      onSay("Не удалось поручить задачи. Повторите.");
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

  const workerRow = rows.find((row) => row.memberId === workerMemberId);
  const workerPublicUrl =
    workerRow?.workerLink?.publicToken && !workerRow.workerLink?.tokenRevokedAt
      ? repairProjectWorkerPublicUrl(workerRow.workerLink.publicToken)
      : "";

  const ensureWorkerLink = async (memberId: string): Promise<string | null> => {
    try {
      const issued = await postRepairProjectWorkerLink(projectId, memberId);
      onDetailChange(mergeWorkerLinkIntoDetail(detail, memberId, issued));
      const token = issued.publicToken;
      return token && !issued.tokenRevokedAt ? repairProjectWorkerPublicUrl(token) : null;
    } catch {
      onSay("Не удалось выдать ссылку мастеру.");
      return null;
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
            {canManage ? (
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
        {rows.map((row) => (
          <div key={row.key} className="rt-row">
            <div className="rt-row-main">
              <strong>{row.name}</strong>
              <small>
                {row.roleLine}
                {row.roleLine ? " · " : ""}
                {row.partLine}
              </small>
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
                onClick={() => setWorkerMemberId(row.memberId)}
              >
                <RtIconByName name="link" />
                Ссылка мастеру
              </RtButton>
            ) : null}
            {canManage && row.canReassign && row.memberId ? (
              <RtButton
                className="rt-btn-sm"
                onClick={() => {
                  setAssignMemberId(row.memberId);
                  setAssignOpen(true);
                }}
              >
                Сменить
              </RtButton>
            ) : null}
          </div>
        ))}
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

      {viewer.isLead ? (
        <>
          <RepairProjectLifecycleRightsPanel
            downloadForWorkers={r.downloadForWorkers ?? false}
            busy={busy}
            onToggleDownload={() => {
              void (async () => {
                setBusy(true);
                try {
                  const next = await patchRepairProjectRights(projectId, {
                    downloadForWorkers: !r.downloadForWorkers,
                  });
                  onDetailChange(next);
                  onSay(
                    next.r.downloadForWorkers
                      ? "Исполнители могут скачивать версию «Для заказчика»."
                      : "Скачивание для исполнителей отключено.",
                  );
                } catch {
                  onSay("Не удалось изменить права.");
                } finally {
                  setBusy(false);
                }
              })();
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
          showFundSum={viewer.isLead}
          scopeWhole={r.scope === "whole"}
          onClose={() => setAssignOpen(false)}
          onSubmit={runAssign}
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

      {workerRow && workerMemberId ? (
        <RepairProjectWorkerLinkDialog
          open={!!workerMemberId}
          busy={busy}
          memberName={workerRow.name}
          publicUrl={workerPublicUrl}
          onClose={() => setWorkerMemberId(null)}
          onEnsureUrl={() => ensureWorkerLink(workerMemberId)}
          onCopied={() => onSay("Ссылка скопирована.")}
          onReissue={
            canManage
              ? async () => {
                  setBusy(true);
                  try {
                    const issued = await postRepairProjectWorkerLink(projectId, workerMemberId);
                    onDetailChange(mergeWorkerLinkIntoDetail(detail, workerMemberId, issued));
                    onSay("Ссылка перевыпущена. Старая перестанет открываться.");
                  } catch {
                    onSay("Не удалось перевыпустить ссылку.");
                  } finally {
                    setBusy(false);
                  }
                }
              : undefined
          }
          onRevoke={
            canManage && workerPublicUrl
              ? async () => {
                  setBusy(true);
                  try {
                    const revoked = await postRepairProjectWorkerLinkRevoke(
                      projectId,
                      workerMemberId,
                    );
                    onDetailChange(mergeWorkerLinkIntoDetail(detail, workerMemberId, revoked));
                    onSay("Ссылка мастера отозвана.");
                  } catch {
                    onSay("Не удалось отозвать ссылку.");
                  } finally {
                    setBusy(false);
                  }
                }
              : undefined
          }
        />
      ) : null}
    </>
  );
}