import { describe, expect, it } from "vitest";
import {
  isPartnershipAlreadyExistsMessage,
  PARTNERSHIP_ALREADY_EXISTS_GUIDANCE,
  PARTNERSHIP_ALREADY_EXISTS_MESSAGE,
  programIncompleteMessage,
  programMissingLabels,
  resolveMiniOptionsBlocked,
  resolveNeedsBranchBlocked,
  resolveNoClientsBlocked,
  resolveNoProgramsBlocked,
} from "./mini-cert-blocked";

describe("mini-cert-blocked helpers", () => {
  it("needsBranch with catalog → select branch CTA", () => {
    const view = resolveNeedsBranchBlocked(true);
    expect(view.title).toMatch(/филиал/i);
    expect(view.body).toMatch(/главном экране/i);
    expect(view.actionLabel).toBe("Выбрать филиал");
    expect(view.actionKind).toBe("select_branch");
  });

  it("needsBranch without catalog → open cabinet branches", () => {
    const view = resolveNeedsBranchBlocked(false);
    expect(view.body).toMatch(/нет филиала/i);
    expect(view.actionLabel).toBe("Открыть полный кабинет");
    expect(view.actionKind).toBe("open_full_cabinet");
    expect(view.cabinetPath).toContain("section=branches");
  });

  it("maps no-clients and no-programs to cabinet CTAs", () => {
    expect(resolveNoClientsBlocked().actionKind).toBe("open_full_cabinet");
    expect(resolveNoProgramsBlocked().actionKind).toBe("open_partners");
  });

  it("maps opaque miniOptionsBlocked rights text to contact hint", () => {
    const view = resolveMiniOptionsBlocked("У вас нет прав на выпуск сертификатов.");
    expect(view.actionKind).toBe("none");
    expect(view.contactHint).toMatch(/руководител/i);
  });

  it("formats programMissing labels for the blocked list", () => {
    expect(programMissingLabels(["city", "categories", "publicName"])).toEqual([
      "город",
      "категории",
      "название",
    ]);
    expect(programIncompleteMessage("X", ["city", "categories"])).toBe(
      "Партнёр не заполнил: город/категории. Попросите его заполнить профиль",
    );
  });

  it("matches partnership-already-exists by backend text", () => {
    expect(isPartnershipAlreadyExistsMessage(PARTNERSHIP_ALREADY_EXISTS_MESSAGE)).toBe(true);
    expect(isPartnershipAlreadyExistsMessage("партнерство уже существует")).toBe(true);
    expect(isPartnershipAlreadyExistsMessage("Другая ошибка")).toBe(false);
    expect(PARTNERSHIP_ALREADY_EXISTS_GUIDANCE).toMatch(/Кто кого рекомендует/);
  });
});
