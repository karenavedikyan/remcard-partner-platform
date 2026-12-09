import { describe, expect, it } from "vitest";
import {
  REPAIR_TEAM_REMIND_NO_CHANNEL,
  buildTeamRemindFallbackClipboardText,
  teamRemindNoChannelSayName,
  teamRemindProfSentSayName,
} from "@/lib/repair-projects/team-remind-logic";

describe("team-remind-logic", () => {
  it("exposes backend error code constant", () => {
    expect(REPAIR_TEAM_REMIND_NO_CHANNEL).toBe("repair_team_remind_no_channel");
  });

  it("builds clipboard with worker URL when token present", () => {
    const text = buildTeamRemindFallbackClipboardText("Иван", "tok-1");
    expect(text).toContain("Иван");
    expect(text).toContain("/w/tok-1");
  });

  it("builds cabinet fallback without worker token", () => {
    const text = buildTeamRemindFallbackClipboardText("Мария", null);
    expect(text).toContain("кабинете RemCard");
    expect(text).not.toContain("/w/");
  });

  it("matches prototype say strings", () => {
    expect(teamRemindProfSentSayName("Пётр")).toBe(
      "Напоминание отправлено в бот RemCard PROF: Пётр.",
    );
    expect(teamRemindNoChannelSayName("Анна")).toContain("нет бота RemCard PROF");
  });
});