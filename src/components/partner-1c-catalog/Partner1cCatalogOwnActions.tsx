"use client";

import { PcIconPackage, PcIconUpload } from "./Partner1cIcons";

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
  const connect1c =
    onConnect1c != null ? (
      <button
        type="button"
        className={layout === "onboarding" ? "btn primary" : "btn"}
        data-testid="pc-own-connect-1c"
        onClick={onConnect1c}
      >
        {layout === "onboarding" ? "Подключить каталог из 1С" : "Обмен с 1С"}
      </button>
    ) : null;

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
      Добавить вручную
    </button>
  );

  if (layout === "onboarding") {
    return (
      <div className="row pc-own-actions" data-testid="pc-own-actions">
        {connect1c}
        {upload}
        {manual}
      </div>
    );
  }

  return (
    <section className="panel stack pc-own-bar" data-testid="pc-own-actions">
      <div className="row pc-own-bar-head">
        <span className="care-badge care-badge--ink">
          <PcIconPackage />
          Без 1С
        </span>
        <p className="small muted" style={{ margin: 0 }}>
          Добавьте позиции вручную или из файла — они появятся в каталоге рядом с товарами из 1С.
        </p>
      </div>
      <div className="row pc-own-actions">
        {connect1c}
        {upload}
        {manual}
      </div>
    </section>
  );
}