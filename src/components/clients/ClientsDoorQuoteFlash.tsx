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
    if (tab !== "quotes" && tab !== "orders") {
      setMessage(null);
      return;
    }
    const flash = readDoorQuoteClientsFlash();
    if (flash && flash.tab === tab) {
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