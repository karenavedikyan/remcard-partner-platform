import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const wizardCss = readFileSync(
  path.join(process.cwd(), 'src/components/doorCalculator/door-wizard.css'),
  'utf8'
);

describe('DoorCalculatorWizard — одно окно на широком экране', () => {
  it('is-fit: шаг 1 по центру, шаг 2 — сцена слева и «Для установки» справа', () => {
    expect(wizardCss).toContain('.door-wizard .door-calc-one-window.is-fit{height:var(--fit)');
    expect(wizardCss).toContain('.door-wizard .door-calc-one-window.is-fit .wz--1>.scr{max-width:560px;margin:0 auto;justify-content:center');
    expect(wizardCss).toMatch(
      /\.door-wizard \.door-calc-one-window\.is-fit \.s2__more>\.inst[\s\S]*grid-column:3/
    );
    expect(wizardCss).toContain('.door-wizard .door-calc-one-window.is-fit .wz--3{max-width:none}');
    expect(wizardCss).toContain('.door-wizard .door-calc-one-window.is-fit .wz--4{overflow:hidden');
    expect(wizardCss).toContain(
      '.door-wizard .door-calc-one-window.is-fit .wz--4 .res__tabs{display:flex',
    );
    expect(wizardCss).toContain('[data-step="4"]');
  });
});

describe('DoorCalculatorWizard — компактный и мобильный шаг 2', () => {
  it('включает is-compact2: скрывает крошки и переносит панель под правую колонку', () => {
    expect(wizardCss).toContain('.door-wizard.is-compact2 .crumbs{display:none}');
    expect(wizardCss).toMatch(
      /\.door-wizard\.is-compact2 \.bar\{[\s\S]*position:fixed/
    );
    expect(wizardCss).toContain('.door-wizard.is-compact2 .bar__in{max-width:none;margin:0}');
  });

  it('на невысоком экране сужает «Состав проёма» до двух колонок', () => {
    expect(wizardCss).toMatch(
      /@media \(min-width:861px\) and \(max-height:860px\)[\s\S]*\.door-wizard \.sumbox ul\{[^}]*grid-template-columns:1fr 1fr/
    );
  });

  it('шаг 3: фото модели и предупреждение каталога с кнопкой «Повторить»', () => {
    expect(wizardCss).toContain('.door-wizard .mcard__pic .mdoor-photo');
    expect(wizardCss).toContain('.door-wizard .flash--warn');
    expect(wizardCss).toContain('.door-wizard .flash');
  });

  it('пикер модели: btn--primary на карточке не перекрывается фоном surface', () => {
    expect(wizardCss).not.toMatch(
      /\.pc-section\.is-pick \.pc-card-foot \.btn\.pc-btn-sm\.primary\b/,
    );
    expect(wizardCss).toMatch(
      /\.door-wizard \.pc-section\.is-pick \.pc-card-foot \.btn\.pc-btn-sm:not\(\.btn--primary\)\{[^}]*background:var\(--surface\)/,
    );
    expect(wizardCss).toMatch(
      /\.door-wizard \.pc-section\.is-pick \.pc-card-foot \.btn\.pc-btn-sm\.btn--primary\{[^}]*background:var\(--primary\)[^}]*color:#fff/,
    );
    expect(wizardCss).toMatch(
      /\[data-theme=dark\] \.door-wizard \.pc-section\.is-pick \.pc-card-foot \.btn\.pc-btn-sm\.btn--primary\{[^}]*color:#1a0d0b/,
    );
  });

  it('на мобильном шаге 2 скрывает eyebrow и крошки', () => {
    expect(wizardCss).toMatch(
      /@media \(max-width:860px\)[\s\S]*\.door-wizard \.crumbs\{display:none\}/
    );
    expect(wizardCss).toContain('.door-wizard .s2__top .eyebrow{display:none}');
    expect(wizardCss).toMatch(
      /@media \(max-width:860px\)[\s\S]*\.door-wizard \.wtop \.iconbtn\{width:28px;height:28px/
    );
  });
});