import { DoorOfferRemcardIcon } from './DoorOfferRemcardIcon';

export function DoorOfferSellerRemcardBar() {
  return (
    <div className="ft ft--rc" data-testid="door-seller-request-remcard-bar">
      <span className="ft--rc__mark" aria-hidden>
        <DoorOfferRemcardIcon size={18} />
      </span>
      <span className="ft--rc__text">
        <b>Заявка составлена в RemCard</b>
        {' · расчёт, заявка продавцу и счёт в одном месте'}
      </span>
      <a className="ft--rc__site" href="https://remcard.ru" rel="noreferrer">
        remcard.ru
      </a>
    </div>
  );
}