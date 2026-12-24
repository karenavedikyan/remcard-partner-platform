import Link from "next/link";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import type { RepairProjectRoute, RepairProjectViewer } from "@/lib/repair-projects/detail-types";
import { repairProjectActionHref, visibleRouteActions } from "@/lib/repair-projects/project-route-logic";
import { repairProjectRouteActionAllowed } from "@/lib/repair-projects/repair-project-viewer-rights";

type Props = {
  r: RepairProjectRoute;
  viewer: RepairProjectViewer;
};

export function RepairProjectRouteActions({ r, viewer }: Props) {
  const acts = visibleRouteActions(r.actions)
    .filter((a) => repairProjectRouteActionAllowed(a.act, viewer))
    .map((a) => ({ ...a, href: repairProjectActionHref(r.id, a.act) }))
    .filter((a): a is typeof a & { href: string } => !!a.href);
  if (!acts.length) return null;
  return (
    <section className="panel stack rt-actions" data-testid="rt-actions">
      <div className="row between">
        <h3>Нужно действие</h3>
        <span className="rt-count">{acts.length}</span>
      </div>
      {acts.map((a) => (
        <div key={`${a.act}-${a.text}`} className="rt-action">
          <RtIconByName name="bell" />
          <span>{a.text}</span>
          <Link href={a.href} className="btn rt-btn-sm">
            {a.cta}
          </Link>
        </div>
      ))}
    </section>
  );
}