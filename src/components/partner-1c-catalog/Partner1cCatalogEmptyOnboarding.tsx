"use client";

import { PcIconInfo, PcIconList, PcIconMonitor, PcIconPackage } from "./Partner1cIcons";
import { Partner1cCatalogOwnActions } from "./Partner1cCatalogOwnActions";

type Props = {
  onConnect1c: () => void;
  onUploadFile: () => void;
  onAddManual: () => void;
};

const STEPS = [
  {
    icon: PcIconMonitor,
    title: "Подключите обмен с 1С",
    text: "Команда RemCard настраивает выгрузку номенклатуры, цен, остатков и фото из вашей 1С.",
  },
  {
    icon: PcIconList,
    title: "Или добавьте товары сами",
    text: "Без 1С можно заполнить каталог вручную или загрузить таблицу по шаблону.",
  },
  {
    icon: PcIconInfo,
    title: "Опубликуйте на remcard.ru",
    text: "Клиенты собирают список покупок и отправляют заявки в этот раздел.",
  },
] as const;

export function Partner1cCatalogEmptyOnboarding({
  onConnect1c,
  onUploadFile,
  onAddManual,
}: Props) {
  return (
    <section className="panel stack pc-onboard" data-testid="pc-catalog-onboarding">
      <span className="care-badge care-badge--ink">
        <PcIconPackage />
        Каталог товаров
      </span>
      <h2>Разместите свои товары на сайте RemCard</h2>
      <p className="muted">
        Ассортимент можно загрузить из 1С или добавить без интеграции — вручную и из файла Excel.
      </p>
      <ol className="pc-steps">
        {STEPS.map((step, i) => {
          const Icon = step.icon;
          return (
            <li key={step.title}>
              <span className="pc-step-n">{i + 1}</span>
              <Icon />
              <strong>{step.title}</strong>
              <p className="small">{step.text}</p>
            </li>
          );
        })}
      </ol>
      <Partner1cCatalogOwnActions
        layout="onboarding"
        onConnect1c={onConnect1c}
        onUploadFile={onUploadFile}
        onAddManual={onAddManual}
      />
    </section>
  );
}