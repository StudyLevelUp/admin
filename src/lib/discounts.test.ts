import { describe, expect, it } from 'vitest';
import { dayEnd, dayStart, priceAfter, promoState, saleState, toDay } from './discounts';

const now = new Date('2026-12-30T06:00:00Z');
const promo = {
  isActive: true,
  startsAt: '2026-12-01T00:00:00Z',
  endsAt: null,
  maxRedemptions: null,
  redemptionCount: 0,
};

describe('priceAfter', () => {
  it('takes off a percentage or an amount, never below zero', () => {
    expect(priceAfter(4500, { discountType: 'PERCENT', value: 10 })).toBe(4050);
    expect(priceAfter(4500, { discountType: 'FIXED_AMOUNT', value: 300 })).toBe(4200);
    expect(priceAfter(200, { discountType: 'FIXED_AMOUNT', value: 300 })).toBe(0);
  });
});

describe('promoState', () => {
  it('reads the dates, the limit and the switch', () => {
    expect(promoState(promo, now)).toBe('on');
    expect(promoState({ ...promo, startsAt: '2027-01-05T00:00:00Z' }, now)).toBe('later');
    expect(promoState({ ...promo, endsAt: '2026-12-20T00:00:00Z' }, now)).toBe('ended');
    expect(promoState({ ...promo, maxRedemptions: 5, redemptionCount: 5 }, now)).toBe('used');
    expect(promoState({ ...promo, isActive: false }, now)).toBe('off');
  });
});

describe('days in Sri Lanka', () => {
  it('starts and ends a day at midnight there', () => {
    expect(dayStart('2026-12-30')).toBe('2026-12-29T18:30:00.000Z');
    expect(dayEnd('2026-12-30')).toBe('2026-12-30T18:29:59.000Z');
    expect(toDay(dayStart('2026-12-30'))).toBe('2026-12-30');
    expect(toDay(dayEnd('2026-12-30'))).toBe('2026-12-30');
  });
  it('knows whether a sale is running', () => {
    expect(saleState({ startsAt: dayStart('2026-12-30'), endsAt: dayEnd('2026-12-30') }, now)).toBe(
      'running',
    );
    expect(saleState({ startsAt: dayStart('2026-12-31'), endsAt: dayEnd('2027-01-02') }, now)).toBe(
      'later',
    );
  });
});
