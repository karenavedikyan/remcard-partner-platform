"use client";

import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import {
  MATERIAL_REQUEST_NO_SELLERS_IN_CITY,
  MATERIAL_REQUEST_SELLERS_LOADING,
  materialRequestSellerRowStatus,
  materialRequestSellerSendButtonLabel,
  materialRequestSellerSendPrimary,
  type MaterialRequestSellersLoadState,
} from "@/lib/repair-projects/material-request-sellers-ui";
import type {
  MaterialRequestDto,
  MaterialRequestSellerOption,
} from "@/lib/repair-projects/purchase-types";

type Props = {
  sellers: MaterialRequestSellerOption[];
  sellersLoadState: MaterialRequestSellersLoadState;
  request: MaterialRequestDto;
  pickedSellerIds: ReadonlySet<string>;
  dispatchedSellerIds: ReadonlySet<string>;
  canEdit: boolean;
  busy: boolean;
  onToggleSeller: (sellerId: string, on: boolean) => void;
  onSendSellers: () => void;
};

export function RepairProjectMaterialRequestRemcardSellers({
  sellers,
  sellersLoadState,
  request,
  pickedSellerIds,
  dispatchedSellerIds,
  canEdit,
  busy,
  onToggleSeller,
  onSendSellers,
}: Props) {
  const pickedCount = pickedSellerIds.size;
  const freshCount = [...pickedSellerIds].filter((id) => !dispatchedSellerIds.has(id)).length;
  const sendLabel = materialRequestSellerSendButtonLabel(pickedCount, freshCount);
  const sendPrimary = materialRequestSellerSendPrimary(pickedCount, freshCount);

  return (
    <div className="rt-send-row is-col">
      <span className="rt-ico">
        <RtIconByName name="store" />
      </span>
      <div>
        <strong>Продавцам RemCard</strong>
        <small>
          Заявка придёт в кабинет продавца. Цены, наличие и срок он пришлёт вам в ответ.
        </small>
      </div>
      <div className="rt-send-body">
        {sellersLoadState === "loading" ? (
          <p className="muted" data-testid="rt-req-sellers-loading">
            {MATERIAL_REQUEST_SELLERS_LOADING}
          </p>
        ) : null}
        {sellersLoadState === "error" ? (
          <p className="muted" data-testid="rt-req-sellers-error">
            Не удалось загрузить список продавцов. Попробуйте обновить страницу.
          </p>
        ) : null}
        {sellersLoadState === "ready" && sellers.length ? (
          <div className="rt-req-sellers" data-testid="rt-req-sellers">
            {sellers.map((seller) => {
              const status = materialRequestSellerRowStatus(seller, request, dispatchedSellerIds);
              const meta = [seller.about, seller.city].filter(Boolean).join(" · ");
              const locked = dispatchedSellerIds.has(seller.id);
              return (
                <label key={seller.id} className="rt-check rt-req-seller">
                  <input
                    type="checkbox"
                    data-testid={`rt-req-seller-${seller.id}`}
                    checked={pickedSellerIds.has(seller.id)}
                    disabled={!canEdit || busy || locked}
                    onChange={(e) => onToggleSeller(seller.id, e.target.checked)}
                  />
                  <span>
                    <b>{seller.name}</b>
                    {meta ? <small>{meta}</small> : null}
                  </span>
                  {status === "replied" ? <em>Ответил</em> : null}
                  {status === "waiting" ? <em>Ждём ответа</em> : null}
                </label>
              );
            })}
          </div>
        ) : null}
        {sellersLoadState === "ready" && !sellers.length ? (
          <p className="muted" data-testid="rt-req-sellers-empty">
            {MATERIAL_REQUEST_NO_SELLERS_IN_CITY}
          </p>
        ) : null}
        {canEdit && sellersLoadState === "ready" && sellers.length ? (
          <RtButton
            type="button"
            variant={sendPrimary ? "primary" : undefined}
            data-testid="rt-req-send-sellers"
            disabled={busy}
            onClick={onSendSellers}
          >
            <RtIconByName name="send" />
            {sendLabel}
          </RtButton>
        ) : null}
      </div>
    </div>
  );
}