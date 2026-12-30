'use client';

import type { BackofficeOrderDto } from '@/api/core';
import { Link, useRouter } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { Input, Label } from '@/ui/components/form-controls';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useOrderList, useWaitingCounts } from '@/components/admin-queries';
import { FilterTabs } from '@/components/common/filter-tabs';
import { Pager } from '@/components/common/pager';
import { EmptyList, ListSkeleton, LoadError } from '@/components/common/query-states';
import { CARD, ROWS, TABLE_BODY, TABLE_HEAD, TEXT_LINK } from '@/components/common/section';
import { OrderStatus } from '@/components/common/status';
import { PageContainer, PageHeader } from '@/components/shell/page-header';
import { ORDER_FILTERS, type OrderFilter } from '@/lib/filters';
import { routes } from '@/lib/routes';
import { useDates } from '@/lib/use-dates';
import { useMoney } from '@/lib/use-money';
import { RecordPaymentDialog } from './record-payment-dialog';

/** Opens an order by its number (students quote it when they pay). */
function FindOrder() {
  const t = useTranslations('admin.orders');
  const router = useRouter();
  const [value, setValue] = useState('');
  const id = value.replace(/\D/g, '').replace(/^0+/, '');
  return (
    <form
      role="search"
      className="flex items-center gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (id) router.push(routes.order(id));
      }}
    >
      <Label htmlFor="find-order" className="whitespace-nowrap">
        {t('number')}
      </Label>
      <Input
        id="find-order"
        inputMode="numeric"
        autoComplete="off"
        maxLength={15}
        className="w-28"
        value={value}
        onChange={(event) => {
          setValue(event.target.value);
        }}
      />
      <Button type="submit" variant="outline">
        {t('find')}
      </Button>
    </form>
  );
}

/** The date that matters for each status. */
function useStatusNote() {
  const t = useTranslations('admin.orders');
  const { day } = useDates();
  return (order: BackofficeOrderDto) =>
    order.status === 'PENDING'
      ? t('payBy', { date: day(order.expiresAt) })
      : day(
          order.status === 'PAID'
            ? (order.paidAt ?? order.createdAt)
            : (order.closedAt ?? order.createdAt),
        );
}

function courseText(order: BackofficeOrderDto): string {
  return order.items.map((item) => item.title).join(', ');
}

/** Orders of one status, newest first, with the payment recorded from the row. */
export function OrdersPage({ filter, page }: { filter: OrderFilter; page: number }) {
  const t = useTranslations('admin');
  const orders = useOrderList(filter, page);
  const waiting = useWaitingCounts().orders.count;
  const money = useMoney();
  const note = useStatusNote();
  const [paying, setPaying] = useState<BackofficeOrderDto | null>(null);

  const action = (order: BackofficeOrderDto) =>
    order.status === 'PENDING' ? (
      <Button
        variant="outline"
        onClick={() => {
          setPaying(order);
        }}
      >
        {t('orders.recordPayment')}
      </Button>
    ) : (
      <Button asChild variant="outline">
        <Link href={routes.order(order.id)} aria-label={t('orders.openOrder', { id: order.id })}>
          {t('list.open')}
        </Link>
      </Button>
    );

  return (
    <PageContainer>
      <PageHeader
        title={t('orders.title')}
        description={t('orders.intro')}
        actions={<FindOrder />}
      />
      <FilterTabs
        label={t('orders.filterLabel')}
        pathname={routes.orders}
        param="status"
        current={filter}
        tabs={ORDER_FILTERS.map((value) => ({
          value,
          label: t(`orders.tabs.${value}`),
          count: value === 'PENDING' ? waiting : undefined,
        }))}
      />
      {orders.isPending ? (
        <ListSkeleton />
      ) : orders.isError ? (
        <LoadError title={t('list.loadError')} onRetry={() => void orders.refetch()} />
      ) : orders.data.items.length === 0 ? (
        <EmptyList
          drawing="order"
          title={t(`orders.empty.${filter}`)}
          text={filter === 'PENDING' ? t('orders.emptyText') : undefined}
        />
      ) : (
        <>
          <div className={`${CARD} hidden overflow-x-auto md:block`}>
            <table className="w-full text-left" aria-busy={orders.isFetching}>
              <thead className={TABLE_HEAD}>
                <tr>
                  <th scope="col">{t('orders.columns.order')}</th>
                  <th scope="col">{t('orders.columns.student')}</th>
                  <th scope="col">{t('orders.columns.course')}</th>
                  <th scope="col" className="text-right">
                    {t('orders.columns.total')}
                  </th>
                  <th scope="col">{t('orders.columns.status')}</th>
                  <th scope="col">
                    <span className="sr-only">{t('list.actions')}</span>
                  </th>
                </tr>
              </thead>
              <tbody className={TABLE_BODY}>
                {orders.data.items.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <Link
                        href={routes.order(order.id)}
                        className={`${TEXT_LINK} inline-flex min-h-10 items-center font-mono font-medium`}
                      >
                        #{order.id}
                      </Link>
                    </td>
                    <td>
                      <span className="block font-medium">{order.student.fullName}</span>
                      <span className="text-[0.8125rem] text-text-muted">
                        {order.student.phone}
                      </span>
                    </td>
                    <td>{courseText(order)}</td>
                    <td className="text-right whitespace-nowrap" data-numeric>
                      {money(order.total)}
                    </td>
                    <td>
                      <OrderStatus status={order.status} note={note(order)} />
                    </td>
                    <td className="text-right">{action(order)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className={`${ROWS} md:hidden`}>
            {orders.data.items.map((order) => (
              <li key={order.id} className="flex flex-col gap-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <Link
                    href={routes.order(order.id)}
                    className="flex min-w-0 flex-col gap-0.5 break-words"
                  >
                    <span className="font-medium">
                      <span className="underline underline-offset-4">#{order.id}</span>,{' '}
                      {order.student.fullName}
                    </span>
                    <span className="text-sm text-text-muted">{courseText(order)}</span>
                  </Link>
                  <span className="font-medium whitespace-nowrap" data-numeric>
                    {money(order.total)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <OrderStatus status={order.status} note={note(order)} />
                  {action(order)}
                </div>
              </li>
            ))}
          </ul>
          <Pager pathname={routes.orders} query={{ status: filter }} meta={orders.data.meta} />
        </>
      )}
      <RecordPaymentDialog
        order={paying}
        onClose={() => {
          setPaying(null);
        }}
      />
    </PageContainer>
  );
}
