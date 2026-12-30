"use client";

import { useRouter } from "next/navigation";
import { useCabinetPresentation } from "@/components/layout/CabinetPresentationContext";
import { doorCalculatorAppealCalcOpenHref } from "@/lib/door-calculator/appeal-calc-open-href";
import { doorCalculatorFeatureVisible } from "@/lib/door-calculator/access";
import { IcPlus } from "@/components/doorCalculator/DoorWizardIcons";
import { Button } from "@/components/ui/Button";

type Props = {
  appealId: string;
  clientName: string;
};

export function ReceivingAppealDoorCalcCard({ appealId, clientName }: Props) {
  const router = useRouter();
  const presentation = useCabinetPresentation();
  const doorCalcVisible = presentation ? doorCalculatorFeatureVisible(presentation) : false;
  if (!doorCalcVisible) return null;

  return (
    <section className="panel stack ca-side-card cd-client" data-testid="cd-client-calcs">
      <h3>Расчёты</h3>
      <p className="muted">Расчётов для этого клиента пока нет.</p>
      <Button
        type="button"
        variant="primary"
        className="ld-calc"
        data-testid="ca-calc-new"
        onClick={() => router.push(doorCalculatorAppealCalcOpenHref(appealId, clientName))}
      >
        <IcPlus width={20} height={20} aria-hidden />
        Посчитать
      </Button>
    </section>
  );
}