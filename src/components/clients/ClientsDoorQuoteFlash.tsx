"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  clearDoorQuoteClientsFlash,
  readDoorQuoteClientsFlash,
} from "@/lib/organization-door-quotes/copy";
import styles from "@/components/clients/new-partner-empty/clients-list-chrome.module.css";

export function ClientsDoorQuoteFlash() {
  const searchParams = useSearchParams();
  const tab = searchParams?.get("tab");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const flash = readDoorQuoteClientsFlash();
    if (!flash) {
      setMessage(null);
      return;
    }
    if (flash.tab === "calc") {
      setMessage(null);
      return;
    }
    if (tab !== "quotes" && tab !== "orders") {
      setMessage(null);
      return;
    }
    if (flash.tab === tab) {
      setMessage(flash.message);
      clearDoorQuoteClientsFlash();
    } else {
      setMessage(null);
    }
  }, [tab]);

  if (!message) return null;

  return (
    <p className={styles.deskFlash} role="status" data-testid="clients-door-quote-flash">
      {message}
    </p>
  );
}