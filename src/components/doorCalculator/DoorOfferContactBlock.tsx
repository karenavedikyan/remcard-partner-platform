import type { DoorOfferPartnerFields } from '@/lib/door-calculator/partner-offer';

type DoorOfferContactBlockProps = {
  partner: DoorOfferPartnerFields;
};

export function DoorOfferContactBlock({ partner }: DoorOfferContactBlockProps) {
  return (
    <div className="ct__in" data-testid="door-offer-contact-block">
      <b>Как с нами связаться</b>
      {partner.manager ? (
        <span>
          <em>Менеджер:</em> {partner.manager}
        </span>
      ) : null}
      {partner.phone ? (
        <span>
          <em>Телефон:</em> {partner.phone}
        </span>
      ) : null}
      {partner.messenger ? (
        <span>
          <em>Мессенджер:</em> {partner.messenger}
        </span>
      ) : null}
      {partner.email ? (
        <span>
          <em>E-mail:</em> {partner.email}
        </span>
      ) : null}
      {partner.site ? (
        <span>
          <em>Сайт:</em> {partner.site}
        </span>
      ) : null}
      {partner.address ? (
        <span>
          <em>Адрес:</em> {partner.address}
        </span>
      ) : null}
    </div>
  );
}