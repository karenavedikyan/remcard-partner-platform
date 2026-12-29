"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { StoreMaterialRequestsWorkspace } from "@/components/clients/material-requests/StoreMaterialRequestsWorkspace";
import { SiteClientLeadDetailView } from "@/components/clients/site-leads/SiteClientLeadDetailView";
import { useReportClientsSubview } from "@/components/clients/new-partner-empty/clientsPageChrome";
import { RemcardApiError } from "@/lib/api-client";
import { fetchOrganizationMaterialRequests } from "@/lib/organization-material-requests/api";
import type { OrganizationMaterialRequestListItem } from "@/lib/organization-material-requests/types";
import {
  organizationMaterialRequestReceiveLabel,
  organizationMaterialRequestStatusLabel,
  organizationMaterialRequestStatusTone,
} from "@/lib/organization-material-requests/status";
import { fetchSiteClientLeads } from "@/lib/site-client-leads/api";
import { mergeClientsRequestRows } from "@/lib/site-client-leads/list-merge";
import type { SiteClientLeadAssignmentRow } from "@/lib/site-client-leads/types";
import {
  countFreshSiteClientLeads,
  isFreshSiteClientLeadStatus,
  siteClientLeadClientDisplayName,
  siteClientLeadStatusLabel,
  siteClientLeadStatusTone,
} from "@/lib/site-client-leads/status";
import { siteClientLeadStageDisplay } from "@/lib/site-client-leads/stage-display";
import { formatReplyCreatedAt, positionsRu } from "@/lib/repair-projects/material-reply-logic";
import { formatRub } from "@/lib/repair-projects/format";
import styles from "@/components/clients/material-requests/store-material-requests.module.css";

type Selection =
  | { kind: "site-lead"; leadId: string }
  | { kind: "material"; id: string }
  | null;

type Props = {
  includeMaterialRequests: boolean;
  initialSiteLeadId?: string | null;
  onCountsChange?: (newCount: number) => void;
  onListEmptyChange?: (empty: boolean) => void;
};

export function ClientsRequestsWorkspace({
  includeMaterialRequests,
  initialSiteLeadId = null,
  onCountsChange,
  onListEmptyChange,
}: Props) {
  const [listState, setListState] = useState<"loading" | "ready" | "error">("loading");
  const [siteLeads, setSiteLeads] = useState<SiteClientLeadAssignmentRow[]>([]);
  const [materialItems, setMaterialItems] = useState<OrganizationMaterialRequestListItem[]>([]);
  const [selection, setSelection] = useState<Selection>(() =>
    initialSiteLeadId ? { kind: "site-lead", leadId: initialSiteLeadId } : null,
  );

  useReportClientsSubview("incoming", Boolean(selection));

  const assignmentByLeadId = useMemo(() => {
    const map = new Map<string, SiteClientLeadAssignmentRow>();
    for (const row of siteLeads) {
      map.set(row.lead.id, row);
    }
    return map;
  }, [siteLeads]);

  const reportMetrics = useCallback(
    (leads: SiteClientLeadAssignmentRow[], material: OrganizationMaterialRequestListItem[], materialNew: number) => {
      const merged = mergeClientsRequestRows({
        siteLeads: leads,
        materialRequests: material,
        includeMaterialRequests,
      });
      onCountsChange?.(countFreshSiteClientLeads(leads) + materialNew);
      onListEmptyChange?.(merged.length === 0);
    },
    [includeMaterialRequests, onCountsChange, onListEmptyChange],
  );

  const reload = useCallback(async () => {
    setListState("loading");
    try {
      const leadsRes = await fetchSiteClientLeads();
      let material: OrganizationMaterialRequestListItem[] = [];
      let materialNew = 0;
      if (includeMaterialRequests) {
        try {
          const materialRes = await fetchOrganizationMaterialRequests();
          material = materialRes.items;
          materialNew = materialRes.newCount;
        } catch (caught) {
          if (!(caught instanceof RemcardApiError && caught.status === 403)) {
            throw caught;
          }
        }
      }
      setSiteLeads(leadsRes.assignments);
      setMaterialItems(material);
      reportMetrics(leadsRes.assignments, material, materialNew);
      setListState("ready");
    } catch {
      setListState("error");
    }
  }, [includeMaterialRequests, reportMetrics]);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    if (initialSiteLeadId) {
      setSelection({ kind: "site-lead", leadId: initialSiteLeadId });
    }
  }, [initialSiteLeadId]);

  const rows = useMemo(
    () =>
      mergeClientsRequestRows({
        siteLeads,
        materialRequests: materialItems,
        includeMaterialRequests,
      }),
    [siteLeads, materialItems, includeMaterialRequests],
  );

  if (selection?.kind === "material") {
    return (
      <StoreMaterialRequestsWorkspace
        detailOnlyId={selection.id}
        onDetailClose={() => setSelection(null)}
        onCountsChange={(n) => {
          onCountsChange?.(countFreshSiteClientLeads(siteLeads) + n);
        }}
        onListEmptyChange={onListEmptyChange}
      />
    );
  }

  if (selection?.kind === "site-lead") {
    const assignment = assignmentByLeadId.get(selection.leadId);
    if (!assignment) {
      return (
        <div className={styles.detail}>
          <Button
            type="button"
            variant="text"
            className={styles.backBtn}
            onClick={() => setSelection(null)}
          >
            ← Ко всем заявкам
          </Button>
          <p className="notice">Заявка недоступна</p>
        </div>
      );
    }
    return (
      <SiteClientLeadDetailView
        assignment={assignment}
        onBack={() => setSelection(null)}
        onUpdated={() => void reload()}
      />
    );
  }

  if (listState === "loading") {
    return (
      <p className="muted" data-testid="clients-requests-loading">
        Загрузка заявок…
      </p>
    );
  }
  if (listState === "error") {
    return <p className="notice">Не удалось загрузить заявки.</p>;
  }

  if (!rows.length) {
    return (
      <p className="muted" data-testid="clients-requests-empty">
        {includeMaterialRequests
          ? "Пока нет заявок клиентов с сайта и заявок на материалы."
          : "Пока нет заявок клиентов с сайта."}
      </p>
    );
  }

  return (
    <div className={styles.list} data-testid="clients-requests-list">
      {rows.map((row) => {
        if (row.kind === "site-lead") {
          const { assignment } = row;
          const lead = assignment.lead;
          const fresh = isFreshSiteClientLeadStatus(assignment.status);
          const clientName = siteClientLeadClientDisplayName(lead);
          return (
            <article
              key={`lead-${lead.id}`}
              className={`${styles.card}${fresh ? ` ${styles.cardFresh}` : ""}`}
              data-testid={`site-lead-card-${lead.id}`}
            >
              <div className={styles.cardHead}>
                <div className={styles.cardMeta}>
                  <strong>Заявка клиента</strong>
                  <small>
                    {formatReplyCreatedAt(lead.createdAt)} · с сайта remcard.ru
                  </small>
                </div>
                <span className={`pill ${siteClientLeadStatusTone(assignment.status)}`}>
                  {siteClientLeadStatusLabel(assignment.status)}
                </span>
              </div>
              <div className={styles.cardBody}>
                <div className={styles.cardMeta}>
                  <span>
                    <b>{clientName}</b>
                    {lead.category?.trim() ? ` · ${lead.category.trim()}` : ""}
                  </span>
                  <span className="muted">
                    {[
                      siteClientLeadStageDisplay(lead.stage),
                      lead.addressCity?.trim(),
                    ]
                      .filter(Boolean)
                      .join(" · ") || "—"}
                  </span>
                </div>
              </div>
              <Button
                type="button"
                variant={fresh ? "primary" : "secondary"}
                onClick={() => setSelection({ kind: "site-lead", leadId: lead.id })}
              >
                {fresh ? "Открыть и ответить" : "Открыть"}
              </Button>
            </article>
          );
        }
        const item = row.item;
        const sum =
          item.replyTotal != null && item.replyTotal > 0 ? formatRub(item.replyTotal) : null;
        const fresh = item.sellerStatus === "new";
        return (
          <article
            key={`mr-${item.id}`}
            className={`${styles.card}${fresh ? ` ${styles.cardFresh}` : ""}`}
            data-testid={`store-mr-card-${item.id}`}
          >
            <div className={styles.cardHead}>
              <div className={styles.cardMeta}>
                <strong>Заявка на материалы № {item.number}</strong>
                <small>
                  {formatReplyCreatedAt(item.sentAt)} · от специалиста RemCard
                </small>
              </div>
              <span className={`pill ${organizationMaterialRequestStatusTone(item.sellerStatus)}`}>
                {organizationMaterialRequestStatusLabel(item.sellerStatus)}
              </span>
            </div>
            <div className={styles.cardBody}>
              <div className={styles.cardMeta}>
                <span>
                  <b>{item.specialistName}</b> · {item.projectName}
                </span>
                <span className="muted">
                  {positionsRu(item.positionCount)} ·{" "}
                  {organizationMaterialRequestReceiveLabel(item.fulfillment, null)}
                </span>
              </div>
              {sum ? (
                <strong className={styles.cardSum}>{sum}</strong>
              ) : (
                <span className={styles.wait}>ждёт ваших цен</span>
              )}
            </div>
            <Button
              type="button"
              variant={fresh ? "primary" : "secondary"}
              onClick={() => setSelection({ kind: "material", id: item.id })}
            >
              {fresh ? "Открыть и ответить" : "Открыть"}
            </Button>
          </article>
        );
      })}
    </div>
  );
}