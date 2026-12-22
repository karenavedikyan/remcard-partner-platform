import Link from "next/link";
import type { CabinetVariant } from "@/lib/cabinet-variants/types";
import { cabinetVariantNavItem, type CabinetVariantNavKey } from "@/lib/cabinet-variants";
import { NAV_ICONS, type NavIconKey } from "@/components/layout/NavIcons";
import { PIN_ACTION_LABELS } from "./cabinet-variant-partner-home";
import styles from "./SpecialistHomeDashboard.module.css";

type Props = {
  variant: CabinetVariant;
};

const PIN_ICONS: Partial<Record<CabinetVariantNavKey, NavIconKey>> = {
  calc: "route",
  cert: "recommendations",
  scan: "scanner",
  client: "clients",
  partner: "partners",
  new: "route",
  mat: "catalog",
};

function PinIcon({ navKey }: { navKey: CabinetVariantNavKey }) {
  const iconKey = PIN_ICONS[navKey] ?? "route";
  const Icon = NAV_ICONS[iconKey];
  return <Icon width={20} height={20} aria-hidden />;
}

export function CabinetVariantHomeQuickPins({ variant }: Props) {
  const pinKeys = variant.pins as readonly CabinetVariantNavKey[];
  if (pinKeys.length === 0) return null;

  return (
    <section
      className={styles.cvQuick}
      data-testid="cabinet-variant-home-quick"
      role="group"
      aria-label="Под рукой"
    >
      {pinKeys.map((key) => {
        const item = cabinetVariantNavItem(key, variant);
        const title =
          (PIN_ACTION_LABELS as Partial<Record<CabinetVariantNavKey, string>>)[key] ?? item.label;
        return (
          <Link
            key={key}
            href={item.href}
            className={styles.cvQuickTile}
            data-testid={`cabinet-variant-home-pin-${key}`}
          >
            <span className={styles.cvQuickIcon}>
              <PinIcon navKey={key} />
            </span>
            <strong>{title}</strong>
          </Link>
        );
      })}
    </section>
  );
}