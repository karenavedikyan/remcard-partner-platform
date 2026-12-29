import type { DoorOfferPartnerFields } from '@/lib/door-calculator/partner-offer';
import { DoorOfferBrandMark } from './DoorOfferBrandMark';

type DoorOfferDocumentHeaderProps = {
  partner: DoorOfferPartnerFields;
  showSender?: boolean;
  remcardSubtitle: string;
};

export function DoorOfferDocumentHeader({
  partner,
  showSender = true,
  remcardSubtitle,
}: DoorOfferDocumentHeaderProps) {
  const remcardMark = (
    <DoorOfferBrandMark
      iconSize={showSender ? 32 : 44}
      titleSize={showSender ? 'default' : 'large'}
      subtitle={remcardSubtitle}
    />
  );

  if (!showSender) {
    return (
      <div className="hd hd--rc" data-testid="door-offer-doc-header">
        <div className="hd__r">{remcardMark}</div>
      </div>
    );
  }

  return (
    <div className="hd" data-testid="door-offer-doc-header">
      <div className="logo">
        {partner.logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={partner.logo} alt="" />
        ) : (
          (partner.company || '?').slice(0, 2).toUpperCase()
        )}
      </div>
      <div className="hd__c">
        <b>{partner.company || '—'}</b>
        <span>{[partner.phone, partner.site].filter(Boolean).join(' · ') || '—'}</span>
      </div>
      <div className="hd__r">{remcardMark}</div>
    </div>
  );
}