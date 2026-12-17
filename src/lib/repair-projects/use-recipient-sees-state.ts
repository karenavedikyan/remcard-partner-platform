"use client";

import { useEffect, useRef, useState } from "react";
import { seesDefault } from "@/lib/repair-projects/sees-logic";
import type { RepairProjectMemberSees } from "@/lib/repair-projects/team-types";

/** Подстановка галочек при смене исполнителя до ручной правки (окна «Поручить» и «Кто делает»). */
export function useRecipientSeesState(
  open: boolean,
  resolvedSees: RepairProjectMemberSees | null,
  dialogResetKey: string,
) {
  const [sees, setSees] = useState<RepairProjectMemberSees>(() => seesDefault(false));
  const seesTouchedRef = useRef(false);

  useEffect(() => {
    if (!open) return;
    seesTouchedRef.current = false;
    setSees(resolvedSees ?? seesDefault(false));
    // Seed only when the dialog opens or target changes, not on every resolvedSees tick.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- resolvedSees read from open-frame render
  }, [open, dialogResetKey]);

  useEffect(() => {
    if (!open || seesTouchedRef.current || resolvedSees === null) return;
    setSees(resolvedSees);
  }, [open, resolvedSees]);

  return {
    sees,
    setSees,
    showSeesBlock: resolvedSees !== null,
    onUserEditSees: () => {
      seesTouchedRef.current = true;
    },
  };
}