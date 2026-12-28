"use client";

import {
  PcIconGlobe,
  PcIconListChecks,
  PcIconPackage,
  PcIconPlug,
} from "./Partner1cIcons";
import { Partner1cCatalogOwnActions } from "./Partner1cCatalogOwnActions";

type Props = {
  onConnect1c: () => void;
  onUploadFile: () => void;
  onAddManual: () => void;
};

const STEPS = [
  {
    icon: PcIconPlug,
    title: "Подключите обмен с 1С",
    text: "Команда RemCard настраивает выгрузку номенклатуры, цен, остатков и фото из вашей 1С.",
  },
  {
    icon: PcIconListChecks,
    title: "Проверьте каталог",
    text: "Товары появятся здесь. Позиции без фото или цены на сайт не выходят.",
  },
  {
    icon: PcIconGlobe,
    title: "Опубликуйте на remcard.ru",
    text: "Клиенты собирают список покупок и отправляют заявки — они приходят в этот раздел.",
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
        Из 1С товары, цены и остатки обновляются каждый день. Нет 1С — загрузите файл или
        добавьте товары вручную.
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