"use client";

import { useCallback, useMemo, useState } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RtPill } from "@/components/repair-projects/RtPill";
import { RepairProjectAddMemberDialog } from "@/components/repair-projects/team/RepairProjectAddMemberDialog";
import { RepairProjectAssignDialog } from "@/components/repair-projects/team/RepairProjectAssignDialog";
import { RepairProjectCustomerLinkDialog } from "@/components/repair-projects/customer/RepairProjectCustomerLinkDialog";
import { repairProjectPublicUrl } from "@/lib/repair-projects/customer-public-ui";
import {
  mergeProgressLinkIntoDetail,
  postRepairProjectAssign,
  postRepairProjectMember,
  postRepairProjectProgressLinkRevoke,
  postRepairProjectProgressLinkSend,
} from "@/lib/repair-projects/api";
import type { RepairProjectDetailResponse } from "@/lib/repair-projects/detail-types";
import {
  accessPillTone,
  customerKindLabel,
  memberInitials,
  teamExecutorRows,
} from "@/lib/repair-projects/team-logic";
import type { PostRepairProjectMemberBody } from "@/lib/repair-projects/team-types";
import type { RepairNavigatorRef } from "@/lib/repair-projects/wizard-types";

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
          <p className="muted">Заказчик пока не добавлен.</p>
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
    </>
  );
}