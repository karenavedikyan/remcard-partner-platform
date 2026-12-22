import type { CSSProperties } from "react";
import Link from "next/link";
import { NAV_ICONS } from "@/components/layout/NavIcons";
import { IconArrowRight } from "@/components/layout/ThemeIcons";
import type { LeadHomeRestItem, LeadHomeTile } from "@/lib/business-home/lead-home-model";
import styles from "./BusinessLeadHome.module.css";

type Props = {
  tiles: LeadHomeTile[];
  rest: LeadHomeRestItem[];
};

export function BusinessLeadHomeSection({ tiles, rest }: Props) {
  const restCols = rest.length <= 5 ? rest.length : Math.ceil(rest.length / 2);
  return (
    <section className={styles.leadHome} data-testid="ld-home" aria-label="Разделы кабинета">
      <div className={styles.grid}>
        {tiles.map((tile, index) => {
          const Icon = NAV_ICONS[tile.icon];
          const wide = tiles.length % 2 === 1 && index === 0;
          return (
            <article
              key={tile.key}
              className={`${styles.tile} ${wide ? styles.tileWide : ""}`}
              data-testid={`ld-tile-${tile.key}`}
            >
              <Link href={tile.href} className={styles.tileMain}>
                <span className={styles.ico}>
                  <Icon />
                </span>
                <span className={styles.tileText}>
                  <strong>{tile.title}</strong>
                  {tile.note ? <small>{tile.note}</small> : null}
                </span>
                {tile.value != null ? (
                  <span className={styles.num}>
                    <b>{tile.value}</b>
                    {tile.unit ? <small>{tile.unit}</small> : null}
                  </span>
                ) : null}
                <span className={styles.go} aria-hidden="true">
                  <IconArrowRight width={18} height={18} />
                </span>
              </Link>
            </article>
          );
        })}
      </div>
      {rest.length > 0 ? (
        <div className={styles.rest} style={{ "--ld-cols": restCols } as CSSProperties}>
          {rest.map((item) => {
            const Icon = NAV_ICONS[item.icon];
            return (
              <Link
                key={item.key}
                href={item.href}
                className={styles.mini}
                data-testid={`ld-mini-${item.key}`}
              >
                <Icon />
                <span>{item.title}</span>
              </Link>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}