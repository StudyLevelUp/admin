import type { PromoCodeDto } from '@/api/core';

export interface DiscountRule {
  discountType: 'PERCENT' | 'FIXED_AMOUNT';
  value: number;
}

/** The price after a sale: never below zero, rounded to cents like the API. */
export function priceAfter(price: number, rule: DiscountRule): number {
  const off = rule.discountType === 'PERCENT' ? (price * rule.value) / 100 : rule.value;
  return Math.max(0, price - Math.round(Math.min(off, price) * 100) / 100);
}

export type PromoState = 'on' | 'later' | 'ended' | 'used' | 'off';

/** What a promo code does right now; "off" wins over its dates. */
export function promoState(
  promo: Pick<
    PromoCodeDto,
    'isActive' | 'startsAt' | 'endsAt' | 'maxRedemptions' | 'redemptionCount'
  >,
  now: Date,
): PromoState {
  if (!promo.isActive) return 'off';
  if (promo.endsAt && new Date(promo.endsAt) <= now) return 'ended';
  if (promo.maxRedemptions !== null && promo.redemptionCount >= promo.maxRedemptions) return 'used';
  if (new Date(promo.startsAt) > now) return 'later';
  return 'on';
}

export type SaleState = 'running' | 'later' | 'ended';

export function saleState(sale: { startsAt: string; endsAt: string }, now: Date): SaleState {
  if (new Date(sale.endsAt) <= now) return 'ended';
  return new Date(sale.startsAt) > now ? 'later' : 'running';
}

const COLOMBO_DAY = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Colombo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** The day in Sri Lanka as a date field writes it, "2026-12-30". */
export function toDay(value: string | Date): string {
  return COLOMBO_DAY.format(new Date(value));
}

/** The first moment of a day in Sri Lanka. */
export function dayStart(day: string): string {
  return new Date(`${day}T00:00:00+05:30`).toISOString();
}

/** The last second of a day in Sri Lanka, so the end day itself still counts. */
export function dayEnd(day: string): string {
  return new Date(`${day}T23:59:59+05:30`).toISOString();
}
