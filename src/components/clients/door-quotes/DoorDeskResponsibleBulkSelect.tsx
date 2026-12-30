"use client";

import { useCallback, useEffect, useState } from "react";
import { RemcardApiError } from "@/lib/api-client";
import {
  fetchOrganizationDoorQuotesResponsibleOptions,
  postOrganizationDoorQuotesResponsible,
} from "@/lib/organization-door-quotes/desk-responsible-api";
import type { OrganizationDoorQuotePerson } from "@/lib/organization-door-quotes/types";
import { DoorDeskBulkSelect } from "./DoorDeskBulkSelect";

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
    <DoorDeskBulkSelect
      testId="cd-bulk-by"
      ariaLabel="Ответственный"
      placeholder="Ответственный"
      disabled={busy}
      options={[
        { value: "me", label: ownerLabel },
        ...users.map((u) => ({ value: u.userId, label: u.name })),
      ]}
      onPick={(value) => void apply(value)}
    />
  );
}
