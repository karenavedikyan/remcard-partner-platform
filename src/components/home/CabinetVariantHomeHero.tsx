import Link from "next/link";
import type { CabinetVariant } from "@/lib/cabinet-variants/types";
import {
  cabinetVariantMainActionHref,
  cabinetVariantNavItem,
  type CabinetVariantNavKey,
} from "@/lib/cabinet-variants";
import { IconArrowUpRight } from "@/components/layout/ThemeIcons";
import { NAV_ICONS } from "@/components/layout/NavIcons";
import { isPartnerOrderCabinetHome } from "./cabinet-variant-partner-home";
import styles from "./SpecialistHomeDashboard.module.css";

type Props = {
  variant: CabinetVariant;
};

function MainActionIcon({ name }: { name: string }) {
  if (name === "calculator") {
    const Icon = NAV_ICONS.calculator;
    return <Icon width={20} height={20} />;
  }
  return (
    <svg
      width={20}
      height={20}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      aria-hidden
    >
      <path d="M5 12h14M12 5v14" />
    </svg>
  );
}

/** Верх главной для вариантов с заказами рендерится в `CabinetVariantHomeOrders`. */
export function CabinetVariantHomeHero({ variant }: Props) {
  if (isPartnerOrderCabinetHome(variant)) {
    return null;
  }

  const [mainIcon, mainLabel] = variant.main;
  const href = cabinetVariantMainActionHref(variant);
  const pinKeys = variant.pins as readonly CabinetVariantNavKey[];

  return (
    <>
      <section className={styles.heroTask} aria-labelledby="cabinet-variant-home-hero">
        <div>
          <h2 id="cabinet-variant-home-hero">{variant.format}</h2>
          {variant.muted ? <p className={styles.heroLead}>{variant.muted}</p> : null}
        </div>
        <Link
          href={href}
          className={styles.primaryCtaLink}
          data-testid="cabinet-variant-home-main"
        >
          <MainActionIcon name={mainIcon} />
          {mainLabel}
          <IconArrowUpRight width={20} height={20} />
        </Link>
      </section>

      {pinKeys.length > 0 ? (
        <section className={styles.panel} aria-label="Закреплённые разделы">
          <h2>Под рукой</h2>
          {pinKeys.map((key) => {
            const item = cabinetVariantNavItem(key, variant);
            return (
              <Link
                key={key}
                href={item.href}
                className={styles.actionLine}
                data-testid={`cabinet-variant-home-pin-${key}`}
                aria-label={`Открыть ${item.label}`}
              >
                <div>
                  <h3>{item.label}</h3>
                </div>
              </Link>
            );
          })}
        </section>
      ) : null}
    </>
  );
}