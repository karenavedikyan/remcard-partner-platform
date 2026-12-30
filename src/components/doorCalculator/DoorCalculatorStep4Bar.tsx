import Link from "next/link";
import {
  IcChevronLeft,
  IcClipboardList,
  IcFileText,
  IcSend,
  IcUsers,
} from "@/components/doorCalculator/DoorWizardIcons";
import type { DoorCalcAttachOrder } from "@/lib/door-calculator/order-attach";
import { WizardBar } from "./WizardBar";

type QuoteBarProps = {
  installOnly: boolean;
  quotesVisible: boolean;
  attachOrder: DoorCalcAttachOrder | null;
  offerReady: boolean;
  offerBlocked: boolean;
  offerHref: string;
  saving: boolean;
  saveError: string | null;
  dialogOpen: boolean;
  onBack: () => void;
  onOrderAttachClick: () => void;
  onQuoteClick: () => void;
  onOfferPdfClick: () => void;
  useClientButton: boolean;
  onClientClick: () => void;
  usePeerButton: boolean;
  onPeerClick: () => void;
  oneWindowFit: boolean;
  clientTotalLabel: string;
  quoteId: string | null;
  onStartNewQuote?: () => void;
};

export function DoorCalculatorStep4QuoteBar({
  installOnly,
  quotesVisible,
  attachOrder,
  offerReady,
  offerBlocked,
  offerHref,
  saving,
  saveError,
  dialogOpen,
  onBack,
  onOrderAttachClick,
  onQuoteClick,
  onOfferPdfClick,
  useClientButton,
  onClientClick,
  usePeerButton,
  onPeerClick,
  oneWindowFit,
  clientTotalLabel,
  quoteId,
  onStartNewQuote,
}: QuoteBarProps) {
  const hint =
    saveError && !dialogOpen
      ? saveError
      : oneWindowFit
        ? clientTotalLabel
        : undefined;
  const hintRole = saveError && !dialogOpen ? ("alert" as const) : ("status" as const);

  const pdfClass = `btn btn--primary btn--lg bar__next bar__pdf${quotesVisible ? " bar__pair" : ""}${
    !installOnly && offerBlocked ? " is-disabled" : ""
  }`;

  const barLayout =
    usePeerButton && quotesVisible ? "quad" : quotesVisible ? "triple" : "default";

  return (
    <WizardBar layout={barLayout} hint={hint} hintRole={hint ? hintRole : undefined}>
      <button type="button" className="btn btn--ghost btn--lg bar__back" onClick={onBack}>
        <IcChevronLeft className="i" /> <span>Назад</span>
      </button>
      {attachOrder ? (
        <button
          type="button"
          className="btn btn--primary btn--lg bar__next bar__pair"
          data-testid="door-order-attach-save"
          disabled={!offerReady || saving}
          onClick={onOrderAttachClick}
        >
          <IcClipboardList className="i" /> <span>В заказ № {attachOrder.orderNo}</span>
        </button>
      ) : quotesVisible ? (
        <button
          type="button"
          className="btn btn--ghost btn--lg bar__next bar__pair bar__quote"
          data-testid="door-quote-save"
          disabled={!offerReady || saving}
          onClick={onQuoteClick}
        >
          <IcClipboardList className="i" /> <span>В просчёты</span>
        </button>
      ) : null}
      {useClientButton ? (
        <button
          type="button"
          className={`${pdfClass} bar__client`}
          data-testid="ch-client"
          disabled={!offerReady || offerBlocked}
          title={offerBlocked ? "Укажите цены" : undefined}
          onClick={onClientClick}
        >
          <IcSend className="i" /> <span>Клиенту</span>
        </button>
      ) : null}
      {usePeerButton ? (
        <button
          type="button"
          className="btn btn--ghost btn--lg bar__next bar__pair bar__peer"
          data-testid="ch-peer"
          disabled={!offerReady || offerBlocked}
          title={offerBlocked ? "Укажите цены" : undefined}
          onClick={onPeerClick}
        >
          <IcUsers className="i" /> <span>Коллеге</span>
        </button>
      ) : null}
      {!useClientButton ? installOnly ? (
        offerReady ? (
          <Link
            href={offerHref}
            target="_blank"
            rel="noopener noreferrer"
            className={pdfClass}
            onClick={() => onOfferPdfClick()}
          >
            <IcFileText className="i" /> <span>Предложение PDF</span>
          </Link>
        ) : (
          <button type="button" className={pdfClass} disabled>
            <IcFileText className="i" /> <span>Предложение PDF</span>
          </button>
        )
      ) : (
        <Link
          href={offerHref}
          target="_blank"
          rel="noopener noreferrer"
          className={pdfClass}
          aria-disabled={offerBlocked}
          onClick={(e) => {
            if (offerBlocked) {
              e.preventDefault();
            } else {
              onOfferPdfClick();
            }
          }}
        >
          <IcFileText className="i" /> <span>Предложение PDF</span>
        </Link>
      ) : null}
      {oneWindowFit && quoteId && onStartNewQuote ? (
        <button
          type="button"
          className="btn btn--ghost btn--lg bar__next bar__new"
          data-testid="door-new-quote"
          onClick={onStartNewQuote}
        >
          <span>Новый расчёт</span>
        </button>
      ) : null}
    </WizardBar>
  );
}