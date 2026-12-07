import Link from "next/link";
import {
  REPAIR_PROJECTS_PAGE_DESCRIPTION,
  REPAIR_PROJECTS_PAGE_TITLE,
} from "@/lib/repair-projects/copy";
import { PageHeading } from "@/components/ui/PageHeading";
import { Panel } from "@/components/ui/Panel";

type Props = {
  pageEyebrow: string;
};

export function RepairProjectsUnavailable({ pageEyebrow }: Props) {
  return (
    <div className="rt-section" data-testid="repair-projects-unavailable">
      <PageHeading
        eyebrow={pageEyebrow}
        title={REPAIR_PROJECTS_PAGE_TITLE}
        description={REPAIR_PROJECTS_PAGE_DESCRIPTION}
      />
      <Panel>
        <p role="status">Раздел недоступен для вашего профиля</p>
        <p>
          <Link href="/">Вернуться на главную</Link>
        </p>
      </Panel>
    </div>
  );
}