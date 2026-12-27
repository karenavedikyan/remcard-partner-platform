"use client";

import { useCallback, useEffect, useState } from "react";
import { RemcardApiError } from "@/lib/api-client";
import { fetchPublicDoorPurchase } from "@/lib/organization-door-purchases/api";
import type { PublicDoorPurchaseGetResponse } from "@/lib/organization-door-purchases/types";
import "./door-offer.css";

type ViewState =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ready"; data: PublicDoorPurchaseGetResponse };

export function DoorPurchasePublicView({ token }: { token: string }) {
  const [view, setView] = useState<ViewState>({ kind: "loading" });

  const load = useCallback(async () => {
    setView({ kind: "loading" });
    try {
      const data = await fetchPublicDoorPurchase(token);
      setView({ kind: "ready", data });
    } catch (caught) {
      setView({
        kind: "error",
        message:
          caught instanceof RemcardApiError && caught.status === 404
            ? "Ссылка недействительна или устарела."
            : "Не удалось загрузить заявку.",
      });
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  if (view.kind === "loading") {
    return (
      <div className="door-offer" data-testid="door-purchase-public">
        <p>Загрузка заявки…</p>
      </div>
    );
  }

  if (view.kind === "error") {
    return (
      <div className="door-offer" data-testid="door-purchase-public">
        <p>{view.message}</p>
      </div>
    );
  }

  const { data } = view;

  return (
    <div className="door-offer" data-testid="door-purchase-public">
      <main style={{ padding: "24px", maxWidth: 720, margin: "0 auto" }}>
        <h1>Заявка продавцу</h1>
        <p>
          <strong>{data.title}</strong>
        </p>
        {data.from ? <p>От: {data.from}</p> : null}
        <p>
          Кому: <strong>{data.seller || "—"}</strong>
        </p>
        <table className="spec-table">
          <thead>
            <tr>
              <th>Позиция</th>
              <th className="r">Кол-во</th>
            </tr>
          </thead>
          <tbody>
            {data.lines.map((line) => (
              <tr key={line.k}>
                <td>{line.name}</td>
                <td className="r">
                  {line.qty} {line.unit}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="note">Ответьте по ценам и наличию в кабинете или по согласованному каналу.</p>
      </main>
    </div>
  );
}