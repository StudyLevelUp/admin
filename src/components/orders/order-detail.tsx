'use client';

import {
  isApiError,
  type BackofficeOrderDto,
  type OrderLineDto,
  type PaymentDto,
} from '@/api/core';
import { TutorAvatar } from '@/shared/components/tutor-avatar';
import { Link } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { toast } from '@/ui/components/toaster';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useCourseReview, useOrder } from '@/components/admin-queries';
import { ListSkeleton, LoadError } from '@/components/common/query-states';
import {
  ActionBanner,
  EmptyCard,
  ROWS,
  Section,
  SideCard,
  TEXT_LINK,
} from '@/components/common/section';
import { OrderStatus } from '@/components/common/status';
import { PageContainer, PageHeader } from '@/components/shell/page-header';
import { EmptyState } from '@/ui/components/states';
import { routes } from '@/lib/routes';
import { useDates } from '@/lib/use-dates';
import { useMoney } from '@/lib/use-money';
import { RecordPaymentDialog } from './record-payment-dialog';
import { refundable, RefundDialog } from './refund-dialog';

function CourseRow({ line }: { line: OrderLineDto }) {
  const t = useTranslations('admin.orders');
  const tm = useTranslations('medium');
  const review = useCourseReview(line.courseId);
  const course = review.data?.course;
  const facts = [
    review.data?.tutor.displayName,
    course?.targetExamYear ? t('examYear', { year: course.targetExamYear }) : null,
    course ? tm(course.medium) : null,
  ].filter(Boolean);
  return (
    <li className="flex flex-wrap items-center gap-4 p-4">
      {course?.thumbnailUrl ? (
        <span className="relative aspect-video w-32 shrink-0 overflow-hidden rounded-inner bg-surface-muted">
          <Image
            src={course.thumbnailUrl}
            alt=""
            fill
            sizes="128px"
            unoptimized
            className="object-cover"
          />
        </span>
      ) : null}
      <span className="flex min-w-40 flex-1 flex-col gap-0.5">
        <span className="font-medium break-words">{line.title}</span>
        <span className="text-sm text-text-muted">{facts.join(', ')}</span>
      </span>
      <Link href={routes.course(line.courseId)} className={`${TEXT_LINK} text-sm`}>
        {t('openCourse')}
      </Link>
    </li>
  );
}

function PaymentRows({
  payment,
  onRefund,
}: {
  payment: PaymentDto;
  onRefund: (payment: PaymentDto) => void;
}) {
  const t = useTranslations('admin.orders');
  const tp = useTranslations('admin.orders.provider');
  const money = useMoney();
  const { dayAndTime } = useDates();
  const reference = (value: string | null) => (value ? t('withReference', { value }) : null);
  return (
    <>
      <li className="flex items-center justify-between gap-4 px-5 py-4">
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="font-medium">
            {t(`payment.${payment.status}`, { amount: money(payment.amount) })}
          </span>
          <span className="text-sm break-words text-text-muted">
            {[
              tp(payment.provider),
              reference(payment.providerReference),
              dayAndTime(payment.completedAt ?? payment.createdAt),
              payment.failureReason,
            ]
              .filter(Boolean)
              .join(', ')}
          </span>
        </span>
        {refundable(payment) > 0 ? (
          <Button
            variant="outline"
            onClick={() => {
              onRefund(payment);
            }}
          >
            {t('refundButton')}
          </Button>
        ) : null}
      </li>
      {payment.refunds.map((refund) => (
        <li key={refund.id} className="flex flex-col gap-0.5 px-5 py-4">
          <span className="font-medium">{t('refunded', { amount: money(refund.amount) })}</span>
          <span className="text-sm break-words text-text-muted">
            {t('refundReason', { reason: refund.reason })}
          </span>
          <span className="text-sm break-words text-text-muted">
            {[
              refund.refundedBy ? t('refundBy', { name: refund.refundedBy }) : null,
              dayAndTime(refund.createdAt),
              reference(refund.providerReference),
            ]
              .filter(Boolean)
              .join(', ')}
          </span>
        </li>
      ))}
    </>
  );
}

function Amount({ order }: { order: BackofficeOrderDto }) {
  const t = useTranslations('admin.orders');
  const money = useMoney();
  const row = 'flex items-baseline justify-between gap-4';
  return (
    <dl className="flex flex-col gap-3 text-ui" data-numeric>
      <div className={row}>
        <dt>{t('price')}</dt>
        <dd>{money(order.subtotal)}</dd>
      </div>
      {order.saleDiscount > 0 ? (
        <div className={row}>
          <dt>{t('sale')}</dt>
          <dd>− {money(order.saleDiscount)}</dd>
        </div>
      ) : null}
      {order.promoCode ? (
        <div className={row}>
          <dt>{t('promo', { code: order.promoCode })}</dt>
          <dd>− {money(order.promoDiscount)}</dd>
        </div>
      ) : null}
      <div className={`${row} border-t border-border pt-3 font-semibold`}>
        <dt>{t('columns.total')}</dt>
        <dd>{money(order.total)}</dd>
      </div>
    </dl>
  );
}

/** One order: what is bought, by whom, and every payment and refund. */
export function OrderDetail({ orderId }: { orderId: string }) {
  const t = useTranslations('admin.orders');
  const { now, day, dayAndTime } = useDates();
  const money = useMoney();
  const query = useOrder(orderId);
  const [paying, setPaying] = useState(false);
  const [refunding, setRefunding] = useState<PaymentDto | null>(null);
  const parent = { href: routes.orders, label: t('title') };

  if (query.isPending) {
    return (
      <PageContainer>
        <ListSkeleton rows={3} height="h-32" />
      </PageContainer>
    );
  }
  if (query.isError) {
    const missing = isApiError(query.error) && query.error.status === 404;
    return (
      <PageContainer>
        <PageHeader parent={parent} title={t('orderTitle', { id: orderId })} />
        {missing ? (
          <EmptyState drawing="lost" title={t('missingTitle')} description={t('missingText')} />
        ) : (
          <LoadError title={t('loadError')} onRetry={() => void query.refetch()} />
        )}
      </PageContainer>
    );
  }

  const order = query.data;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(order.id);
      toast.success(t('copied'));
    } catch {
      toast.error(t('copyFailed'));
    }
  };
  const openPayment = () => {
    setPaying(true);
  };

  return (
    <PageContainer>
      <PageHeader
        parent={parent}
        title={t('orderTitle', { id: order.id })}
        description={
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
            {t('placed', { date: dayAndTime(order.createdAt) })}
            {order.status === 'PENDING' ? null : <OrderStatus status={order.status} />}
          </span>
        }
        actions={
          <>
            {/* A failed card payment can still be paid another way. */}
            {order.status === 'FAILED' ? (
              <Button variant="outline" onClick={openPayment}>
                {t('recordPayment')}
              </Button>
            ) : null}
            <Button variant="outline" onClick={() => void copy()}>
              {t('copyNumber')}
            </Button>
          </>
        }
      />
      {order.status === 'PENDING' ? (
        <ActionBanner
          title={t('waitingFor', { total: money(order.total) })}
          text={t(new Date(order.expiresAt) > now ? 'closesOn' : 'paidLate', {
            date: day(order.expiresAt),
          })}
          action={<Button onClick={openPayment}>{t('recordPayment')}</Button>}
        />
      ) : null}
      <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_22.5rem]">
        <div className="flex min-w-0 flex-col gap-7">
          <Section id="order-course" title={t('columns.course')}>
            <ul className={ROWS}>
              {order.items.map((line) => (
                <CourseRow key={line.courseId} line={line} />
              ))}
            </ul>
          </Section>
          <Section id="order-payments" title={t('payments')}>
            {order.payments.length === 0 ? (
              <EmptyCard
                title={
                  order.status === 'PAID' && order.total === 0
                    ? t('nothingToPay')
                    : order.status === 'PENDING'
                      ? t('noPayments')
                      : t('nothingPaid')
                }
                text={order.status === 'PENDING' ? t('noPaymentsText') : undefined}
              />
            ) : (
              <ul className={ROWS}>
                {order.payments.map((payment) => (
                  <PaymentRows key={payment.id} payment={payment} onRefund={setRefunding} />
                ))}
              </ul>
            )}
          </Section>
        </div>
        <div className="flex flex-col gap-4">
          <SideCard id="order-student" title={t('columns.student')}>
            <div className="flex items-center gap-3">
              <TutorAvatar name={order.student.fullName} photoUrl={null} size="xsm" />
              <span className="flex min-w-0 flex-col">
                <span className="font-medium break-words">{order.student.fullName}</span>
                {order.student.phone ? (
                  <a href={`tel:${order.student.phone}`} className="text-sm text-text-muted">
                    {order.student.phone}
                  </a>
                ) : null}
              </span>
            </div>
          </SideCard>
          <SideCard id="order-amount" title={t('amountTitle')}>
            <Amount order={order} />
          </SideCard>
        </div>
      </div>
      <RecordPaymentDialog
        order={paying ? order : null}
        onClose={() => {
          setPaying(false);
        }}
      />
      <RefundDialog
        order={order}
        payment={refunding}
        onClose={() => {
          setRefunding(null);
        }}
      />
    </PageContainer>
  );
}
