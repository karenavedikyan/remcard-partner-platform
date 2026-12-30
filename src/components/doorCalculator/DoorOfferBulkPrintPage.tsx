"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  bindDoorOfferBulkBrowserPrint,
} from "@/lib/door-calculator/offer-print";
import type { DoorOfferPartnerFields } from "@/lib/door-calculator/partner-offer";
import {
  clearDoorDeskBulkPdfSession,
  readDoorDeskBulkPdfSession,
  type DoorDeskBulkPdfSession,
} from "@/lib/organization-door-desk-lifecycle/bulk-pdf-session";
import { DoorOfferPage } from "./DoorOfferPage";
import "./door-offer.css";

type Props = {
  initialPartner: DoorOfferPartnerFields | null;
};

export function DoorOfferBulkPrintPage({ initialPartner }: Props) {
  const [session, setSession] = useState<DoorDeskBulkPdfSession | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const data = readDoorDeskBulkPdfSession();
    setSession(data);
    setLoaded(true);
    try {
      window.scrollTo({ top: 0, behavior: "auto" });
    } catch {
      /* some hosts (jsdom) reject scrollTo */
    }
    return () => clearDoorDeskBulkPdfSession();
  }, []);

  useEffect(() => {
    if (!session?.docs.length) return;
    const host = document.querySelector('[data-testid="door-offer-bulk-page"]');
    return bindDoorOfferBulkBrowserPrint(host instanceof HTMLElement ? host : null);
  }, [session]);

  const problems = session?.problems ?? [];
  const docs = session?.docs ?? [];

  const empty = loaded && !docs.length;

  const problemList = useMemo(
    () =>
      problems.length ? (
        <section className="door-offer-bulk__problems" data-testid="door-offer-bulk-problems">
          <h2>Не удалось собрать</h2>
          <ul>
            {problems.map((p) => (
              <li key={p.id} data-testid={`door-offer-bulk-problem-${p.id}`}>
                <strong>{p.title}</strong>
                <span>{p.message}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null,
    [problems],
  );

  if (!loaded) {
    return (
      <div className="door-offer-bulk door-offer ctx-lk" data-testid="door-offer-bulk-page">
        <p>Загрузка документов…</p>
      </div>
    );
  }

  if (empty) {
    return (
      <div className="door-offer-bulk door-offer ctx-lk" data-testid="door-offer-bulk-page">
        {problemList}
        <p data-testid="door-offer-bulk-empty">Документы для печати не найдены.</p>
        <Link href="/doors-calculator">← К калькулятору</Link>
      </div>
    );
  }

  return (
    <div className="door-offer-bulk door-offer ctx-lk" data-testid="door-offer-bulk-page">
      <div className="screen door-offer-bulk__bar">
        <div className="screen__bar">
          <Link href="/doors-calculator" className="back">
            ← К калькулятору
          </Link>
          <button
            type="button"
            className="btn"
            id="print"
            data-testid="door-offer-bulk-print"
            onClick={() => window.print()}
          >
            Печать / Сохранить PDF
          </button>
        </div>
      </div>
      {problemList}
      <div className="door-offer-bulk__docs" data-testid="door-offer-bulk-docs">
        {docs.map((doc) => (
          <section
            key={doc.id}
            className="door-offer-bulk__doc"
            data-testid={`door-offer-bulk-doc-${doc.id}`}
            aria-label={doc.title}
          >
            <DoorOfferPage
              context="lk"
              initialPartner={initialPartner}
              initialData={doc.payload}
              embedded
            />
          </section>
        ))}
      </div>
    </div>
  );
}