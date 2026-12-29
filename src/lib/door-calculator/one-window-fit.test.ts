import { describe, expect, it } from 'vitest';
import {
  DOOR_CALC_ONE_WINDOW_MIN_VIEWPORT_WIDTH,
  measureDoorCalcOneWindowFitHeight,
  measureDoorCalcReserveBelowHost,
} from './one-window-fit';

describe('measureDoorCalcOneWindowFitHeight', () => {
  it('returns 0 below viewport threshold', () => {
    const prev = window.innerWidth;
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      value: DOOR_CALC_ONE_WINDOW_MIN_VIEWPORT_WIDTH - 1,
    });
    expect(measureDoorCalcOneWindowFitHeight(100)).toBe(0);
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: prev });
  });

  it('reserve below host includes main padding-bottom and footer', () => {
    const main = document.createElement('main');
    main.style.paddingBottom = '48px';
    const host = document.createElement('div');
    const footer = document.createElement('footer');
    footer.textContent = 'RemCard PROF';
    footer.style.cssText =
      'height:30px;margin:0;padding:0;box-sizing:border-box;line-height:30px;overflow:hidden';
    const column = document.createElement('div');
    column.append(main, footer);
    main.append(host);
    document.body.append(column);
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      value: 1400,
    });
    expect(measureDoorCalcReserveBelowHost(host)).toBeGreaterThanOrEqual(60);
    column.remove();
  });

  it('clamps height between min and max on wide viewport', () => {
    const prev = window.innerWidth;
    const prevH = window.innerHeight;
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      value: 1386,
    });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 900 });
    const h = measureDoorCalcOneWindowFitHeight(200, 40);
    expect(h).toBeGreaterThanOrEqual(420);
    expect(h).toBeLessThanOrEqual(760);
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: prev });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: prevH });
  });
});