'use client';

import { unwrap, type CourseDiscountDto } from '@/api/core';
import { useApi } from '@/api/core/react';
import { FormAlert, FormField } from '@/shared/components/form-field';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { Button } from '@/ui/components/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/ui/components/dialog';
import { Input } from '@/ui/components/form-controls';
import { toast } from '@/ui/components/toaster';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { dayEnd, dayStart, priceAfter, toDay } from '@/lib/discounts';
import { queryKeys } from '@/lib/query-keys';
import { useMoney } from '@/lib/use-money';
import { DayFields, DiscountFields, readValue, type DiscountErrors } from './discount-fields';

const SALE_LABEL_MAX = 100;

export interface SaleCourse {
  id: string;
  title: string;
  /** The normal price; undefined while it loads. */
  price: number | undefined;
}

function SaleForm({
  course,
  sale,
  onDone,
}: {
  course: SaleCourse;
  sale: CourseDiscountDto | null;
  onDone: () => void;
}) {
  const t = useTranslations('admin.discounts');
  const tf = useTranslations('admin.discounts.fields');
  const tc = useTranslations('common');
  const api = useApi();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const money = useMoney();
  const firstDay = sale ? toDay(sale.startsAt) : '';
  const lastDay = sale ? toDay(sale.endsAt) : '';
  const [label, setLabel] = useState(sale?.label ?? '');
  const [type, setType] = useState(sale?.discountType ?? 'PERCENT');
  const [value, setValue] = useState(sale ? String(sale.value) : '');
  const [startsOn, setStartsOn] = useState(firstDay || toDay(new Date()));
  const [endsOn, setEndsOn] = useState(lastDay);
  const [errors, setErrors] = useState<DiscountErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const amount = readValue(value, type);

  const save = useMutation({
    mutationFn: async (rule: number) => {
      const body = { label: label.trim() || null, discountType: type, value: rule };
      return sale
        ? unwrap(
            await api.PATCH('/api/v1/backoffice/discounts/{discountId}', {
              params: { path: { discountId: Number(sale.id) } },
              body: {
                ...body,
                // Days left as they were keep their exact time.
                ...(startsOn === firstDay ? {} : { startsAt: dayStart(startsOn) }),
                ...(endsOn === lastDay ? {} : { endsAt: dayEnd(endsOn) }),
              },
            }),
          )
        : unwrap(
            await api.POST('/api/v1/backoffice/courses/{courseId}/discounts', {
              params: { path: { courseId: Number(course.id) } },
              body: { ...body, startsAt: dayStart(startsOn), endsAt: dayEnd(endsOn) },
            }),
          );
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.sales(course.id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.pricing(course.id) });
      toast.success(t(sale ? 'saleSaved' : 'saleAdded'));
      onDone();
    },
    onError: (error) => {
      setFormError(errorMessage(error));
    },
  });

  const change = <T,>(set: (value: T) => void, key: keyof DiscountErrors) => {
    return (next: T) => {
      set(next);
      setErrors((old) => ({ ...old, [key]: undefined }));
    };
  };

  return (
    <form
      id="sale-form"
      noValidate
      className="mt-4 flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        setFormError(null);
        const next: DiscountErrors = {
          ...(amount === null
            ? { value: tf(type === 'PERCENT' ? 'percentError' : 'fixedError') }
            : {}),
          ...(startsOn ? {} : { startsOn: tf('dateError') }),
          ...(!endsOn
            ? { endsOn: tf('dateError') }
            : endsOn < startsOn
              ? { endsOn: tf('endError') }
              : {}),
        };
        setErrors(next);
        if (Object.keys(next).length > 0 || amount === null) {
          requestAnimationFrame(() => {
            document.querySelector<HTMLElement>('#sale-form [aria-invalid=true]')?.focus();
          });
          return;
        }
        save.mutate(amount);
      }}
    >
      <FormAlert message={formError} />
      <FormField
        id="sale-name"
        label={tf('saleName')}
        optional={tc('optional')}
        hint={tf('saleNameHint')}
      >
        {(field) => (
          <Input
            {...field}
            autoComplete="off"
            maxLength={SALE_LABEL_MAX}
            value={label}
            onChange={(event) => {
              setLabel(event.target.value);
            }}
          />
        )}
      </FormField>
      <DiscountFields
        id="sale"
        type={type}
        value={value}
        error={errors.value}
        onType={change(setType, 'value')}
        onValue={change(setValue, 'value')}
      />
      <DayFields
        id="sale"
        startsOn={startsOn}
        endsOn={endsOn}
        errors={errors}
        onStarts={change(setStartsOn, 'startsOn')}
        onEnds={change(setEndsOn, 'endsOn')}
      />
      {amount !== null && course.price !== undefined ? (
        <p className="text-sm">
          {t.rich('willPay', {
            price: money(priceAfter(course.price, { discountType: type, value: amount })),
            strong: (chunks) => <strong className="font-semibold">{chunks}</strong>,
          })}
        </p>
      ) : null}
      <DialogFooter className="mt-1">
        <Button type="button" variant="outline" disabled={save.isPending} onClick={onDone}>
          {tc('cancel')}
        </Button>
        <Button type="submit" loading={save.isPending}>
          {sale ? tc('save') : t('addSaleSubmit')}
        </Button>
      </DialogFooter>
    </form>
  );
}

/** Put a course on sale for some days, or change a sale. */
export function SaleDialog({
  course,
  editing,
  onClose,
}: {
  course: SaleCourse;
  editing: CourseDiscountDto | 'new' | null;
  onClose: () => void;
}) {
  const t = useTranslations('admin.discounts');
  const tc = useTranslations('common');
  const money = useMoney();
  return (
    <Dialog
      open={editing !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      {editing !== null ? (
        <DialogContent closeLabel={tc('close')}>
          <DialogHeader>
            <DialogTitle>{editing === 'new' ? t('addSale') : t('editSale')}</DialogTitle>
            <DialogDescription>
              {course.price === undefined
                ? course.title
                : `${course.title}, ${money(course.price)}`}
            </DialogDescription>
          </DialogHeader>
          <SaleForm course={course} sale={editing === 'new' ? null : editing} onDone={onClose} />
        </DialogContent>
      ) : null}
    </Dialog>
  );
}
