'use client';

import { unwrap, type BackofficeOrderDto, type PaymentDto } from '@/api/core';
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
import { Input, Textarea } from '@/ui/components/form-controls';
import { toast } from '@/ui/components/toaster';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { queryKeys } from '@/lib/query-keys';
import { useDates } from '@/lib/use-dates';
import { useMoney } from '@/lib/use-money';

/** What is left of a payment after its refunds. */
export function refundable(payment: PaymentDto): number {
  if (payment.status !== 'SUCCEEDED') return 0;
  const returned = payment.refunds.reduce((sum, refund) => sum + refund.amount, 0);
  return Math.round((payment.amount - returned) * 100) / 100;
}

function RefundForm({
  order,
  payment,
  onDone,
}: {
  order: BackofficeOrderDto;
  payment: PaymentDto;
  onDone: () => void;
}) {
  const t = useTranslations('admin.orders.refund');
  const tc = useTranslations('common');
  const api = useApi();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const money = useMoney();
  const left = refundable(payment);
  const [amount, setAmount] = useState(String(left));
  const [reference, setReference] = useState('');
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<{ amount?: string; reason?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const value = Number(amount.replace(/,/g, ''));
  const valid = value > 0 && value <= left && /^\d+(\.\d{1,2})?$/.test(String(value));

  const refund = useMutation({
    mutationFn: async () =>
      unwrap(
        await api.POST('/api/v1/backoffice/payments/{paymentId}/refunds', {
          params: { path: { paymentId: Number(payment.id) } },
          body: {
            amount: value,
            reason: reason.trim(),
            ...(reference.trim() ? { providerReference: reference.trim() } : {}),
          },
        }),
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.order(order.id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.orders });
      toast.success(t('done', { amount: money(value) }));
      onDone();
    },
    onError: (error) => {
      setFormError(errorMessage(error));
    },
  });

  return (
    <form
      noValidate
      className="mt-4 flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        setFormError(null);
        const next = {
          ...(valid ? {} : { amount: t('amountError', { max: money(left) }) }),
          ...(reason.trim().length >= 3 ? {} : { reason: t('reasonError') }),
        };
        setErrors(next);
        if (next.amount) document.getElementById('refund-amount')?.focus();
        else if (next.reason) document.getElementById('refund-reason')?.focus();
        else refund.mutate();
      }}
    >
      <FormAlert message={formError} />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="refund-amount" label={t('amount')} error={errors.amount}>
          {(field) => (
            <Input
              {...field}
              inputMode="decimal"
              autoComplete="off"
              value={amount}
              onChange={(event) => {
                setAmount(event.target.value);
                setErrors((old) => ({ ...old, amount: undefined }));
              }}
            />
          )}
        </FormField>
        <FormField id="refund-reference" label={t('reference')} optional={tc('optional')}>
          {(field) => (
            <Input
              {...field}
              autoComplete="off"
              maxLength={120}
              value={reference}
              onChange={(event) => {
                setReference(event.target.value);
              }}
            />
          )}
        </FormField>
      </div>
      <FormField
        id="refund-reason"
        label={t('reason')}
        hint={t('reasonHint')}
        error={errors.reason}
      >
        {(field) => (
          <Textarea
            {...field}
            rows={3}
            maxLength={500}
            placeholder={t('reasonExample')}
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
              setErrors((old) => ({ ...old, reason: undefined }));
            }}
          />
        )}
      </FormField>
      <p className="text-sm">
        {value === left ? t('closes', { name: order.student.fullName }) : t('keeps')}
      </p>
      <DialogFooter className="mt-1">
        <Button type="button" variant="outline" disabled={refund.isPending} onClick={onDone}>
          {tc('cancel')}
        </Button>
        <Button type="submit" variant="danger" loading={refund.isPending}>
          {valid ? t('submitAmount', { amount: money(value) }) : t('submit')}
        </Button>
      </DialogFooter>
    </form>
  );
}

/** Notes money given back. The whole amount back also closes the course for the student. */
export function RefundDialog({
  order,
  payment,
  onClose,
}: {
  order: BackofficeOrderDto;
  payment: PaymentDto | null;
  onClose: () => void;
}) {
  const t = useTranslations('admin.orders.refund');
  const tp = useTranslations('admin.orders.provider');
  const tc = useTranslations('common');
  const money = useMoney();
  const { day } = useDates();
  return (
    <Dialog
      open={payment !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      {payment ? (
        <DialogContent closeLabel={tc('close')}>
          <DialogHeader>
            <DialogTitle>{t('title')}</DialogTitle>
            <DialogDescription>
              {[
                money(payment.amount),
                tp(payment.provider),
                day(payment.completedAt ?? payment.createdAt),
              ].join(', ')}
            </DialogDescription>
          </DialogHeader>
          <RefundForm order={order} payment={payment} onDone={onClose} />
        </DialogContent>
      ) : null}
    </Dialog>
  );
}
