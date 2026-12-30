import { IcCopy, IcX } from "@/components/doorCalculator/DoorWizardIcons";

type Props = {
  from: string;
  showPrices: boolean;
  onClose: () => void;
};

export function DoorColleaguePreviewBanner({ from, showPrices, onClose }: Props) {
  const note = showPrices ? "" : " Цены для клиента не переданы — стоят ваши.";
  return (
    <div className="ch-ctx" data-testid="ch-ctx">
      <IcCopy className="i" aria-hidden />
      <span>
        Копия расчёта от {from}. Меняйте её — расчёт коллеги не изменится.
        {note}
      </span>
      <button type="button" className="ch-link" data-testid="ch-ctx-off" onClick={onClose}>
        Закрыть
      </button>
    </div>
  );
}