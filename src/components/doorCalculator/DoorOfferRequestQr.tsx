'use client';

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

type DoorOfferRequestQrProps = {
  link: string;
};

export function DoorOfferRequestQr({ link }: DoorOfferRequestQrProps) {
  const [svg, setSvg] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void QRCode.toString(link, {
      type: 'svg',
      margin: 0,
      width: 76,
      errorCorrectionLevel: 'M',
      color: { dark: '#1b1f1a', light: '#ffffff' },
    })
      .then((markup) => {
        if (!cancelled) setSvg(markup);
      })
      .catch(() => {
        if (!cancelled) setSvg(null);
      });
    return () => {
      cancelled = true;
    };
  }, [link]);

  return (
    <div className="qr" data-testid="doc-qr">
      <div className="qr__text">
        <div className="qr__t">Заявка онлайн</div>
        <div className="qr__c">наведите камеру телефона</div>
      </div>
      <div className="qr__box">
        {svg ? <span className="qr__svg" dangerouslySetInnerHTML={{ __html: svg }} /> : null}
      </div>
    </div>
  );
}