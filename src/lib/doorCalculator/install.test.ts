// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { newOpening } from './calc';
import {
  formatInstallMeasureSummary,
  installWorksForOpening,
  openingHeightInstallSurchargePct,
  showInstallOpening,
} from './install';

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