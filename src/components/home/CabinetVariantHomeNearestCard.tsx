import Link from "next/link";
import type { CabinetVariant } from "@/lib/cabinet-variants/types";
import { PARTNER_STAGE_ORDERS_HREF } from "@/lib/cabinet-variants/routes";
import type { PartnerOrderWire } from "@/lib/partner-orders/types";
import { NAV_ICONS } from "@/components/layout/NavIcons";
import {
  formatPartnerOrderVisitTime,
  partnerOrderMapHref,
  partnerOrderTelHref,
  stripKrasnodarPrefix,
} from "./cabinet-variant-partner-home";
import styles from "./SpecialistHomeDashboard.module.css";

type Props = {
  variant: CabinetVariant;
  order: PartnerOrderWire;
};

export function CabinetVariantHomeNearestCard({ variant, order }: Props) {
  const time = formatPartnerOrderVisitTime(order.visitAt);
  const eyebrow =
    variant.id === "c5" ? "Ближайший выезд · сегодня" : "Ближайший заказ · сегодня";
  const NavigationIcon = NAV_ICONS.route;
  const addr = stripKrasnodarPrefix(order.address);

  return (
    <section className={styles.cvNearest} data-testid="cabinet-home-nearest-order" aria-labelledby="cabinet-home-nearest-heading">
      <p className={styles.cvNearestEyebrow}>{eyebrow}</p>
      <h2 id="cabinet-home-nearest-heading" className={styles.cvNearestTitle}>
        {time ? `${time} · ` : null}
        {order.title}
      </h2>
      <p className={styles.cvNearestSub}>
        <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} aria-hidden>
          <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
          <circle cx="12" cy="10" r="3" />
        </svg>
        <span>
          {addr} · {order.clientName}
        </span>
      </p>
      <div className={styles.cvNearestActs}>
        <Link
          href={PARTNER_STAGE_ORDERS_HREF}
          className={styles.cvNearestBtn}
          data-testid="cabinet-home-nearest-open"
        >
          Открыть
        </Link>
        {order.clientPhone ? (
          <a
            href={partnerOrderTelHref(order.clientPhone)}
            className={styles.cvNearestBtn}
            data-testid="cabinet-home-nearest-call"
          >
            <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} aria-hidden>
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
            Позвонить
          </a>
        ) : null}
        {order.address && !/уточняется/i.test(order.address) ? (
          <a
            href={partnerOrderMapHref(order.address)}
            className={styles.cvNearestBtn}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="cabinet-home-nearest-route"
          >
            <NavigationIcon width={18} height={18} aria-hidden />
            Маршрут
          </a>
        ) : null}
      </div>
    </section>
  );
}