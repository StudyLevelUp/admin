import { FormField } from '@/shared/components/form-field';
import { Input, Select } from '@/ui/components/form-controls';
import { useTranslations } from 'next-intl';
import type { DiscountRule } from '@/lib/discounts';

export interface DiscountErrors {
  value?: string;
  startsOn?: string;
  endsOn?: string;
}

/** Percent or rupees, and how much. */
export function DiscountFields({
  id,
  type,
  value,
  error,
  onType,
  onValue,
}: {
  id: string;
  type: DiscountRule['discountType'];
  value: string;
  error?: string;
  onType: (type: DiscountRule['discountType']) => void;
  onValue: (value: string) => void;
}) {
  const t = useTranslations('admin.discounts.fields');
  return (
    <div className="grid grid-cols-2 gap-4">
      <FormField id={`${id}-type`} label={t('discount')}>
        {(field) => (
          <Select
            {...field}
            value={type}
            onChange={(event) => {
              onType(event.target.value === 'PERCENT' ? 'PERCENT' : 'FIXED_AMOUNT');
            }}
          >
            <option value="PERCENT">{t('percent')}</option>
            <option value="FIXED_AMOUNT">{t('fixed')}</option>
          </Select>
        )}
      </FormField>
      <FormField
        id={`${id}-value`}
        label={type === 'PERCENT' ? t('muchPercent') : t('muchFixed')}
        error={error}
      >
        {(field) => (
          <Input
            {...field}
            inputMode="decimal"
            autoComplete="off"
            value={value}
            onChange={(event) => {
              onValue(event.target.value);
            }}
          />
        )}
      </FormField>
    </div>
  );
}

/** First and last day; both days count. */
export function DayFields({
  id,
  startsOn,
  endsOn,
  errors,
  endHint,
  onStarts,
  onEnds,
}: {
  id: string;
  startsOn: string;
  endsOn: string;
  errors: DiscountErrors;
  endHint?: string;
  onStarts: (day: string) => void;
  onEnds: (day: string) => void;
}) {
  const t = useTranslations('admin.discounts.fields');
  return (
    <div className="grid grid-cols-2 gap-4">
      <FormField id={`${id}-starts`} label={t('starts')} error={errors.startsOn}>
        {(field) => (
          <Input
            {...field}
            type="date"
            value={startsOn}
            onChange={(event) => {
              onStarts(event.target.value);
            }}
          />
        )}
      </FormField>
      <FormField id={`${id}-ends`} label={t('ends')} hint={endHint} error={errors.endsOn}>
        {(field) => (
          <Input
            {...field}
            type="date"
            min={startsOn || undefined}
            value={endsOn}
            onChange={(event) => {
              onEnds(event.target.value);
            }}
          />
        )}
      </FormField>
    </div>
  );
}

/** A discount value the API accepts, or null. */
export function readValue(raw: string, type: DiscountRule['discountType']): number | null {
  const text = raw.replace(/,/g, '').trim();
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return null;
  const value = Number(text);
  const max = type === 'PERCENT' ? 100 : 1_000_000;
  const min = type === 'PERCENT' ? 1 : 0.01;
  return value >= min && value <= max ? value : null;
}
