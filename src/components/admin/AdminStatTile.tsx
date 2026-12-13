import styles from "@/app/admin/suppliers/AdminSuppliers.module.css";

type Props = {
  label: string;
  value: number;
  note: string;
  active?: boolean;
  onClick?: () => void;
  testId?: string;
};

/** Pickable KPI tile (proto admin statTile). */
export function AdminStatTile({ label, value, note, active, onClick, testId }: Props) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      type={onClick ? "button" : undefined}
      className={styles.statTile}
      data-active={active ? "true" : undefined}
      data-testid={testId}
      onClick={onClick}
      style={
        onClick
          ? {
              cursor: "pointer",
              textAlign: "left",
              borderColor: active ? "var(--admin-brand, #c12b2f)" : undefined,
            }
          : undefined
      }
    >
      <span className="small">{label}</span>
      <strong>{value}</strong>
      <small>{note}</small>
    </Tag>
  );
}