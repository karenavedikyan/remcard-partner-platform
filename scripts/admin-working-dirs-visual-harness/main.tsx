import { StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import "@/app/globals.css";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { PartnerModerationDetailClient } from "@/app/admin/moderation/partners/[id]/PartnerModerationDetailClient";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
      <div style={{ minHeight: "100vh", background: "var(--offset, #f4f1ea)" }}>
        <Suspense fallback={<p>Загрузка…</p>}>
          <PartnerModerationDetailClient partnerId="u-pending" />
        </Suspense>
      </div>
    </ThemeProvider>
  </StrictMode>,
);
