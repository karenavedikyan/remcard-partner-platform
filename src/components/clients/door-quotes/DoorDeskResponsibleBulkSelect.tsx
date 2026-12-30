"use client";

import { useCallback, useEffect, useState } from "react";
import { RemcardApiError } from "@/lib/api-client";
import {
  fetchOrganizationDoorQuotesResponsibleOptions,
  postOrganizationDoorQuotesResponsible,
} from "@/lib/organization-door-quotes/desk-responsible-api";
import type { OrganizationDoorQuotePerson } from "@/lib/organization-door-quotes/types";
import styles from "./door-quotes-desk.module.css";

type Props = {
  selectedIds: string[];
  ownerLabel: string;
  busy?: boolean;
  onBusyChange?: (busy: boolean) => void;
  onDone: (message: string) => void;
  onReload: () => void | Promise<void>;
};

export function DoorDeskResponsibleBulkSelect({
  selectedIds,
  ownerLabel,
  busy,
  onBusyChange,
  onDone,
  onReload,
}: Props) {
  const [users, setUsers] = useState<OrganizationDoorQuotePerson[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetchOrganizationDoorQuotesResponsibleOptions();
        if (!cancelled) {
          setUsers(res.users);
          setLoaded(true);
        }
      } catch {
        if (!cancelled) setLoaded(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const apply = useCallback(
    async (value: string) => {
      if (!value || !selectedIds.length) return;
      onBusyChange?.(true);
      try {
        const responsibleUserId = value === "me" ? null : value;
        const res = await postOrganizationDoorQuotesResponsible({
          ids: selectedIds,
          responsibleUserId,
        });
        await onReload();
        const n = res.done.length;
        onDone(n ? `Ответственный изменён: ${n}` : "Ответственный не изменён");
      } catch (caught) {
        const message =
          caught instanceof RemcardApiError
            ? caught.message
            : caught instanceof Error
              ? caught.message
              : "Не удалось сменить ответственного";
        onDone(message);
      } finally {
        onBusyChange?.(false);
      }
    },
    [onBusyChange, onDone, onReload, selectedIds],
  );

  if (!loaded) return null;

  return (
    <select
      className={styles.bulkSelect}
      defaultValue=""
      disabled={busy}
      data-testid="cd-bulk-by"
      aria-label="Ответственный"
      onChange={(e) => {
        const v = e.target.value;
        e.target.value = "";
        void apply(v);
      }}
    >
      <option value="">Ответственный</option>
      <option value="me">{ownerLabel}</option>
      {users.map((u) => (
        <option key={u.userId} value={u.userId}>
          {u.name}
        </option>
      ))}
    </select>
  );
}