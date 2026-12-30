'use client';

import { unwrap, type CourseDiscountDto } from '@/api/core';
import { useApi } from '@/api/core/react';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { FormField } from '@/shared/components/form-field';
import { Button } from '@/ui/components/button';
import { ConfirmDialog } from '@/ui/components/confirm-dialog';
import { DropdownMenuItem } from '@/ui/components/dropdown-menu';
import { Select } from '@/ui/components/form-controls';
import { toast } from '@/ui/components/toaster';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useCoursePricing, usePublishedCourses, useSales } from '@/components/admin-queries';
import { EmptyList, ListSkeleton, LoadError } from '@/components/common/query-states';
import { MENU_DANGER, RowMenu } from '@/components/common/row-menu';
import { ROWS, StatusDot, type DotTone } from '@/components/common/section';
import { priceAfter, saleState, type SaleState } from '@/lib/discounts';
import { queryKeys } from '@/lib/query-keys';
import { useDates } from '@/lib/use-dates';
import { useMoney } from '@/lib/use-money';
import { SaleDialog } from './sale-dialog';

const TONE: Record<SaleState, DotTone> = {
  running: 'success',
  later: 'waiting',
  ended: 'neutral',
};

function SaleRow({
  sale,
  price,
  onEdit,
  onDelete,
}: {
  sale: CourseDiscountDto;
  price: number | undefined;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const t = useTranslations('admin.discounts');
  const tv = useTranslations('admin.content');
  const money = useMoney();
  const { now, day } = useDates();
  const state = saleState(sale, now);
  const off = t('off', {
    amount: sale.discountType === 'PERCENT' ? `${String(sale.value)}%` : money(sale.value),
  });
  const name = sale.label ?? t('unnamedSale');
  return (
    <li className="flex items-center gap-4 px-5 py-3.5">
      <div className="flex min-w-0 flex-1 flex-col gap-x-4 gap-y-1 md:flex-row md:items-center">
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="font-medium break-words">{name}</span>
          <span className="text-sm text-text-muted">
            {off}
            {state === 'ended' || price === undefined
              ? null
              : `, ${t('salePrice', { price: money(priceAfter(price, sale)) })}`}
          </span>
        </span>
        <span className="text-sm">
          {t('fromTo', { from: day(sale.startsAt), to: day(sale.endsAt) })}
        </span>
        <StatusDot tone={TONE[state]} className="md:w-28">
          {t(`saleState.${state}`)}
        </StatusDot>
      </div>
      <RowMenu label={t('actionsFor', { name })}>
        <DropdownMenuItem onSelect={onEdit}>
          <Pencil aria-hidden="true" />
          {tv('edit')}
        </DropdownMenuItem>
        <DropdownMenuItem className={MENU_DANGER} onSelect={onDelete}>
          <Trash2 aria-hidden="true" />
          {tv('delete')}
        </DropdownMenuItem>
      </RowMenu>
    </li>
  );
}

/** Sales belong to one course: choose it, then see and add its sales. */
export function CourseSales() {
  const t = useTranslations('admin.discounts');
  const tl = useTranslations('admin.list');
  const tv = useTranslations('admin.content');
  const tc = useTranslations('common');
  const api = useApi();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const money = useMoney();
  const courses = usePublishedCourses();
  const [chosen, setChosen] = useState<string | null>(null);
  const [editing, setEditing] = useState<CourseDiscountDto | 'new' | null>(null);
  const [deleting, setDeleting] = useState<CourseDiscountDto | null>(null);
  const course = courses.data?.find((item) => item.id === chosen) ?? courses.data?.[0];
  const pricing = useCoursePricing(course?.id ?? null);
  const sales = useSales(course?.id ?? null);
  const price = pricing.data?.listPrice;

  const remove = useMutation({
    mutationFn: async (sale: CourseDiscountDto) => {
      unwrap(
        await api.DELETE('/api/v1/backoffice/discounts/{discountId}', {
          params: { path: { discountId: Number(sale.id) } },
        }),
      );
    },
    onSuccess: (_result, sale) => {
      toast.success(tv('deletedToast'));
      setDeleting(null);
      void queryClient.invalidateQueries({ queryKey: queryKeys.sales(sale.courseId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.pricing(sale.courseId) });
    },
    onError: (error) => {
      toast.error(errorMessage(error));
    },
  });

  if (courses.isPending) return <ListSkeleton rows={2} />;
  if (courses.isError) {
    return <LoadError title={tl('loadError')} onRetry={() => void courses.refetch()} />;
  }
  if (!course) return <EmptyList drawing="book" title={t('noCourses')} />;

  const isFree = pricing.data?.isFree === true;
  return (
    <>
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <FormField id="sale-course" label={t('course')} className="w-full sm:max-w-md">
            {(field) => (
              <Select
                {...field}
                value={course.id}
                onChange={(event) => {
                  setChosen(event.target.value);
                }}
              >
                {courses.data.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title}
                  </option>
                ))}
              </Select>
            )}
          </FormField>
          <Button
            variant="outline"
            disabled={isFree}
            onClick={() => {
              setEditing('new');
            }}
          >
            <Plus aria-hidden="true" className="size-4" />
            {t('addSale')}
          </Button>
        </div>
        {price === undefined ? null : (
          <p className="text-sm text-text-muted">
            {isFree ? t('courseIsFree') : t('normalPrice', { price: money(price) })}
          </p>
        )}
      </div>
      {sales.isPending ? (
        <ListSkeleton rows={2} />
      ) : sales.isError ? (
        <LoadError title={tl('loadError')} onRetry={() => void sales.refetch()} />
      ) : sales.data.length === 0 ? (
        <EmptyList title={t('noSales')} text={isFree ? undefined : t('noSalesText')} />
      ) : (
        <ul className={ROWS}>
          {sales.data.map((sale) => (
            <SaleRow
              key={sale.id}
              sale={sale}
              price={price}
              onEdit={() => {
                setEditing(sale);
              }}
              onDelete={() => {
                setDeleting(sale);
              }}
            />
          ))}
        </ul>
      )}
      <SaleDialog
        course={{ id: course.id, title: course.title, price }}
        editing={editing}
        onClose={() => {
          setEditing(null);
        }}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        title={t('deleteSaleTitle')}
        description={t('deleteSaleText')}
        confirmLabel={tv('delete')}
        cancelLabel={tc('cancel')}
        loading={remove.isPending}
        onConfirm={() => {
          if (deleting) remove.mutate(deleting);
        }}
      />
    </>
  );
}
