import { useMemo, useState } from "react";
import { ProfileTeamPermissionMatrix } from "@/components/profile/ProfileTeamPermissionMatrix";
import { flagsFromActionIds } from "@/lib/prof-i-permissions";
import type { StaffRightsEmployer } from "@/lib/prof-i-staff-rights";
import teamStyles from "@/components/profile/ProfileTeamPermissions.module.css";

export function HarnessApp() {
  const params = useMemo(() => new URLSearchParams(window.location.search), []);
  const employer = (params.get("employer") === "store" ? "store" : "company") as StaffRightsEmployer;
  const theme = params.get("theme") === "dark" ? "dark" : "light";
  const [perms, setPerms] = useState(() =>
    flagsFromActionIds(["clients", "scan", "sale", "own", "ledger"]),
  );

  return (
    <div
      data-theme={theme}
      style={{
        background: "var(--bg, #f5f6f4)",
        color: "var(--text, #172017)",
        minHeight: "100vh",
        padding: 16,
      }}
    >
      <div
        className={teamStyles.wizardPanel}
        style={{ maxWidth: 640, margin: "0 auto" }}
        data-testid={`staff-rights-harness-${employer}-${theme}`}
      >
        <h2 style={{ margin: "0 0 8px", fontSize: 18 }}>
          Права сотрудника · {employer === "store" ? "магазин" : "компания"}
        </h2>
        <p style={{ margin: "0 0 12px", fontSize: 13, color: "var(--muted)" }}>
          Эталон staff-rights.js — общий чеклист для всех мест назначения.
        </p>
        <ProfileTeamPermissionMatrix value={perms} onChange={setPerms} employer={employer} />
      </div>
    </div>
  );
}