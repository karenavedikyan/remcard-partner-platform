import { describe, expect, it, vi } from 'vitest';

const remcardFetch = vi.fn(async (..._args: unknown[]) => ({ canEdit: true, items: [] }));
vi.mock('@/lib/api-client', () => ({ remcardFetch: (...args: unknown[]) => remcardFetch(...args) }));

import { savePartnerDoorRates } from './partner-door-rates';

describe('savePartnerDoorRates', () => {
  it('отправляет цены в том виде, который принимает бэкенд', async () => {
    await savePartnerDoorRates([
      { code: 'measure', price: 500 },
      { code: 'widen', price: null },
    ]);
    expect(remcardFetch).toHaveBeenCalledWith('/api/pro/organization/door-rates', {
      method: 'PUT',
      body: { prices: { measure: 500, widen: null } },
    });
  });
});
