// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { newOpening } from './calc';
import {
  bladeHeightMmForOpenings,
  bladeHeightMmFromOpeningHeight,
  formatInstallMeasureSummary,
  installWorksForOpening,
  openingHeightInstallSurchargePct,
  showInstallOpening,
} from './install';

describe('bladeHeightMmFromOpeningHeight', () => {
  it('проём до 2070 включительно — полотно 2000', () => {
    expect(bladeHeightMmFromOpeningHeight('2070')).toBe(2000);
    expect(bladeHeightMmFromOpeningHeight('2050')).toBe(2000);
  });

  it('проём выше 2070 — полотно проём − 70', () => {
    expect(bladeHeightMmFromOpeningHeight('2100')).toBe(2030);
  });
});

describe('bladeHeightMmForOpenings', () => {
  it('берёт максимум полотна по проёмам', () => {
    expect(
      bladeHeightMmForOpenings([
        { ...newOpening(1), h: '2050' },
        { ...newOpening(2), h: '2100' },
      ]),
    ).toBe(2030);
  });
});

describe('openingHeightInstallSurchargePct', () => {
  it('returns null at or below 2070', () => {
    expect(openingHeightInstallSurchargePct('2070')).toBeNull();
    expect(openingHeightInstallSurchargePct('')).toBeNull();
  });

  it('counts started centimeters above 2070', () => {
    expect(openingHeightInstallSurchargePct('2071')).toBe(1);
    expect(openingHeightInstallSurchargePct('2080')).toBe(1);
    expect(openingHeightInstallSurchargePct('2081')).toBe(2);
  });
});

describe('showInstallOpening', () => {
  it('hides for arch and sliding inter', () => {
    expect(showInstallOpening({ type: 'arch', interKind: 'swing' })).toBe(false);
    expect(showInstallOpening({ type: 'inter', interKind: 'sliding' })).toBe(false);
    expect(showInstallOpening({ type: 'entry', interKind: 'swing' })).toBe(true);
  });
});

describe('installWorksForOpening', () => {
  it('omits trim for arch', () => {
    expect(installWorksForOpening('arch')).not.toContain('trim_blade');
    expect(installWorksForOpening('inter')).toContain('trim_blade');
  });
});

describe('formatInstallMeasureSummary', () => {
  it('includes selected works and note', () => {
    const o = {
      ...newOpening(1),
      interKind: 'swing' as const,
      installWorks: ['widen' as const],
      note: '  газоблок  ',
    };
    const lines = formatInstallMeasureSummary(o);
    expect(lines).toContain('Распашная');
    expect(lines).toContain('Расширение проёма');
    expect(lines).toContain('Заметка: газоблок');
  });
});