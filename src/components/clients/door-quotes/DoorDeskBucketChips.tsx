"use client";

import type { DoorDeskBucket } from "@/lib/organization-door-desk-lifecycle/types";
import styles from "./door-quotes-desk.module.css";

type Props = {
  bucket: DoorDeskBucket;
  archiveCount: number;
  trashCount: number;
  onBucketChange: (bucket: DoorDeskBucket) => void;
};

export function DoorDeskBucketChips({ bucket, archiveCount, trashCount, onBucketChange }: Props) {
  const chip = (id: DoorDeskBucket, label: string, testId: string) => {
    const on = bucket === id;
    return (
      <button
        key={id}
        type="button"
        className={`${styles.chip} ${styles.chipBucket}${on ? ` ${styles.chipOn}` : ""}`}
        data-testid={testId}
        aria-pressed={on}
        onClick={() => onBucketChange(on && id !== "active" ? "active" : id)}
      >
        {label}
      </button>
    );
  };
  return (
    <>
      {chip("arch", `Архив · ${archiveCount}`, "cd-bucket-arch")}
      {chip("trash", `Корзина · ${trashCount}`, "cd-bucket-trash")}
    </>
  );
}