"use client";

import { useRouter } from "next/navigation";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { repairProjectNewWizardPath } from "@/lib/repair-projects/routes";

type Props = {
  projectId: string;
};

/** Блок прототипа offerScreen: заметка + «Продолжить: мои этапы». */
export function RepairProjectOfferDraftPanel({ projectId }: Props) {
  const router = useRouter();
  return (
    <>
      <div className="notice rt-note" data-testid="rt-offer-draft-note">
        <RtIconByName name="file-text" />
        <span>
          <b>КП сохранено в черновике проекта.</b> Отправьте его заказчику и продолжайте: этапы и
          заказчика заполните на следующих шагах. Вернуться к черновику можно из списка проектов.
        </span>
      </div>
      <RtButton
        type="button"
        variant="primary"
        data-testid="rt-offer-continue"
        onClick={() => router.push(repairProjectNewWizardPath(projectId, { continueStages: true }))}
      >
        Продолжить: мои этапы
      </RtButton>
    </>
  );
}