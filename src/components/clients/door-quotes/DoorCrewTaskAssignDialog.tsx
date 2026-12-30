"use client";

import { useEffect, useId, useRef, useState } from "react";
import { IcCheck } from "@/components/doorCalculator/DoorWizardIcons";
import { DoorOrderDialogClose } from "./DoorOrderDialogClose";
import { Button } from "@/components/ui/Button";
import { formatRub } from "@/lib/repair-projects/format";
import type { OrganizationCalcCrewTaskListItem } from "@/lib/organization-calc-crew-tasks/types";
import styles from "./door-quotes-desk.module.css";

type Props = {
  open: boolean;
  task: OrganizationCalcCrewTaskListItem | null;
  executorChips: string[];
  busy?: boolean;
  onClose: () => void;
  onSubmit: (executor: string) => void;
};

export function DoorCrewTaskAssignDialog({
  open,
  task,
  executorChips,
  busy = false,
  onClose,
  onSubmit,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [executor, setExecutor] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      setExecutor(task?.executor.trim() ?? "");
      if (!dialog.open) {
        if (typeof dialog.showModal === "function") dialog.showModal();
        else dialog.setAttribute("open", "");
      }
    } else if (dialog.open) {
      if (typeof dialog.close === "function") dialog.close();
      else dialog.removeAttribute("open");
    }
  }, [open, task]);

  if (!task) return null;

  return (
    <dialog ref={dialogRef} className={styles.orderDialog} aria-labelledby={titleId}>
      <div className={styles.orderDialogHead}>
        <h2 id={titleId}>Назначить исполнителя</h2>
        <DoorOrderDialogClose onClick={onClose} />
      </div>
      <div className={`stack ${styles.orderDialogBody}`} data-testid="cd-assign">
        <p className={styles.chDsum}>
          <strong>{task.title}</strong> · {formatRub(task.total)}
        </p>
        <label className={styles.orF}>
          <span>Исполнитель</span>
          <input
            value={executor}
            onChange={(e) => setExecutor(e.target.value)}
            placeholder="Мастер или бригада"
            data-ch-field="who"
            data-testid="cd-assign-who"
          />
        </label>
        {executorChips.length ? (
          <div className={styles.chRcs} data-testid="cd-crew">
            <div className={styles.chRcsRow}>
              {executorChips.map((name, i) => (
                <button
                  key={name}
                  type="button"
                  className={`${styles.chip} ${styles.chRcsChip}`}
                  data-testid={`cd-crew-${i}`}
                  onClick={() => setExecutor(name)}
                >
                  <span>{name}</span>
                </button>
              ))}
            </div>
          </div>
        ) : null}
        <div className={styles.orderDialogFoot}>
          <Button
            type="button"
            variant="primary"
            data-testid="cd-assign-ok"
            disabled={busy}
            onClick={() => onSubmit(executor.trim())}
          >
            <IcCheck width={18} height={18} aria-hidden />
            Назначить
          </Button>
        </div>
      </div>
    </dialog>
  );
}