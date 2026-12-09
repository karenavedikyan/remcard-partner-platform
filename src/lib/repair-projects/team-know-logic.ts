const KNOW_MODES: Record<string, string> = {
  own: "Только свои",
  peers: "Свои и опыт коллег",
  remcard: "Свои, опыт коллег и RemCard",
};

export function teamKnowModeLabel(know: string | null | undefined): string {
  if (!know) return KNOW_MODES.peers;
  return KNOW_MODES[know] ?? KNOW_MODES.peers;
}

export function teamKnowLeadNote(know: string): string {
  const base =
    "Вы создали проект и решаете, что видит команда в подэтапах этапов. Ваши подсказки исполнителям показываются всегда. Выбор действует только в этом проекте.";
  void know;
  return base;
}

export function teamKnowExecutorNote(leadName: string, know: string): string {
  const peers = know !== "own" ? ", «Опыт специалистов»" : "";
  const rc = know === "remcard" ? " и подсказки RemCard" : "";
  return `Источники выбрал ведущий проекта — ${leadName}. В подэтапах этапа вы видите его указания${peers}${rc}.`;
}