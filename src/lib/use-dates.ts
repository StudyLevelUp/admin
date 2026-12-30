'use client';

import { useLocale, useNow, useTranslations } from 'next-intl';
import { useCallback } from 'react';
import { toDay } from './discounts';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Many browsers have no Sinhala dates and would show English months. */
const SINHALA_MONTHS = [
  'ජනවාරි',
  'පෙබරවාරි',
  'මාර්තු',
  'අප්‍රේල්',
  'මැයි',
  'ජූනි',
  'ජූලි',
  'අගෝස්තු',
  'සැප්තැම්බර්',
  'ඔක්තෝබර්',
  'නොවැම්බර්',
  'දෙසැම්බර්',
];

/** "30 December 2026"; in Sinhala "2026 දෙසැම්බර් 30". */
function writeDay(date: Date, sinhala: boolean, withYear: boolean): string {
  if (sinhala) {
    const [year, month, day] = toDay(date).split('-');
    const text = `${SINHALA_MONTHS[Number(month) - 1] ?? ''} ${String(Number(day))}`;
    return withYear ? `${year ?? ''} ${text}` : text;
  }
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Colombo',
    day: 'numeric',
    month: 'long',
    ...(withYear ? { year: 'numeric' } : {}),
  }).format(date);
}

/**
 * Dates the way the team reads them: "30 December" (with the year when it is
 * not this year), and how long something has been waiting.
 */
export function useDates() {
  const t = useTranslations('admin.dates');
  const sinhala = useLocale() === 'si';
  // Moves on each minute, so "Today" stays true on a page left open.
  const now = useNow({ updateInterval: 60_000 });

  const day = useCallback(
    (value: string | Date) => {
      const date = new Date(value);
      return writeDay(date, sinhala, toDay(date).slice(0, 4) !== toDay(now).slice(0, 4));
    },
    [sinhala, now],
  );
  const dayAndTime = useCallback(
    (value: string) => {
      const date = new Date(value);
      const time = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Colombo',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      }).format(date);
      return `${writeDay(date, sinhala, true)}, ${time}`;
    },
    [sinhala],
  );
  /** Whole calendar days since a moment; 0 is today. */
  const daysSince = useCallback(
    (value: string) =>
      Math.max(0, Math.round((Date.parse(toDay(now)) - Date.parse(toDay(value))) / DAY_MS)),
    [now],
  );
  const waited = useCallback(
    (value: string) => {
      const days = daysSince(value);
      return days === 0 ? t('today') : t('days', { count: days });
    },
    [daysSince, t],
  );
  return { now, day, dayAndTime, daysSince, waited };
}
