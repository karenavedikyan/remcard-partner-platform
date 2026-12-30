"use client";

import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { DOOR_DESK_TRASH_RETENTION_DAYS } from "@/lib/organization-door-desk-lifecycle/logic";
import styles from "./door-quotes-desk.module.css";

export function DoorDeskTrashHint() {
  return (
    <p className={styles.trashHint} data-testid="cd-trash-note">
      <RtIconByName name="info" aria-hidden />
      <span>
        Удалённое хранится {DOOR_DESK_TRASH_RETENTION_DAYS} дней, потом удаляется совсем. Пока запись в
        корзине, её ссылка не открывается, а суммы не идут в «Сводку».
      </span>
    </p>
  );
}