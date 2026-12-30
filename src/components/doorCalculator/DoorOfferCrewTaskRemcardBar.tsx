import { DoorOfferRemcardIcon } from "./DoorOfferRemcardIcon";

export function DoorOfferCrewTaskRemcardBar() {
  return (
    <div className="ft ft--rc" data-testid="door-crew-task-remcard-bar">
      <span className="ft--rc__mark" aria-hidden>
        <DoorOfferRemcardIcon size={18} />
      </span>
      <span className="ft--rc__text">
        <b>Задание составлено в RemCard</b>
        {" · расчёт, закупка и задание монтажникам в одном месте"}
      </span>
      <a className="ft--rc__site" href="https://remcard.ru" rel="noreferrer">
        remcard.ru
      </a>
    </div>
  );
}