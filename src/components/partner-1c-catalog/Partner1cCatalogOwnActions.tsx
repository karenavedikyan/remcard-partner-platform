"use client";

import { PcIconPlug, PcIconPlus, PcIconUpload } from "./Partner1cIcons";

type Props = {
  layout: "onboarding" | "toolbar";
  onConnect1c?: () => void;
  onUploadFile: () => void;
  onAddManual: () => void;
};

export function Partner1cCatalogOwnActions({
  layout,
  onConnect1c,
  onUploadFile,
  onAddManual,
}: Props) {
  const upload = (
    <button
      type="button"
      className="btn"
      data-testid="pc-own-upload-file"
      onClick={onUploadFile}
    >
      <PcIconUpload />
      Загрузить из файла
    </button>
  );

  const manual = (
    <button
      type="button"
      className="btn"
      data-testid="pc-own-add-manual"
      onClick={onAddManual}
    >
      <PcIconPlus />
      Добавить вручную
    </button>
  );

  if (layout === "onboarding") {
    const connect1c =
      onConnect1c != null ? (
        <button
          type="button"
          className="btn primary"
          data-testid="pc-own-connect-1c"
          onClick={onConnect1c}
        >
          <PcIconPlug />
          Подключить каталог из 1С
        </button>
      ) : null;

    return (
      <div className="row pc-own-actions" data-testid="pc-own-actions">
        {connect1c}
        {upload}
        {manual}
      </div>
    );
  }

  return (
    <div className="row pc-own-actions pc-own-actions--toolbar" data-testid="pc-own-actions">
      {upload}
      {manual}
    </div>
  );
}