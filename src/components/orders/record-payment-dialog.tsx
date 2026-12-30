'use client';

import { unwrap, type BackofficeOrderDto } from '@/api/core';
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
import { Input, RadioOption } from '@/ui/components/form-controls';
import { toast } from '@/ui/components/toaster';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { queryKeys } from '@/lib/query-keys';
import { useMoney } from '@/lib/use-money';

const PROVIDERS = ['BANK_TRANSFER', 'MANUAL', 'PAYHERE', 'CARD'] as const;
type Provider = (typeof PROVIDERS)[number];

function PaymentForm({ order, onDone }: { order: BackofficeOrderDto; onDone: () => void }) {
  const t = useTranslations('admin.orders.record');
  const tp = useTranslations('admin.orders.provider');
  const tc = useTranslations('common');
  const api = useApi();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const money = useMoney();
  const [provider, setProvider] = useState<Provider>('BANK_TRANSFER');
  const [amount, setAmount] = useState(String(order.total));
  const [reference, setReference] = useState('');
  const [amountError, setAmountError] = useState<string>();
  const [formError, setFormError] = useState<string | null>(null);
  const student = order.student.fullName;

  const record = useMutation({
    mutationFn: async () =>
      unwrap(
        await api.POST('/api/v1/backoffice/orders/{orderId}/payments', {
          params: { path: { orderId: Number(order.id) } },
          body: {
            provider,
            amount: order.total,
            ...(reference.trim() ? { providerReference: reference.trim() } : {}),
          },
        }),
      ),
    onSuccess: (next) => {
      queryClient.setQueryData(queryKeys.order(order.id), next);
      void queryClient.invalidateQueries({ queryKey: queryKeys.orders });
      toast.success(t('done', { name: student }));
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
        // The course opens only for the whole total; typing it is the check.
        if (Number(amount.replace(/,/g, '')) !== order.total) {
          setAmountError(t('amountError', { total: money(order.total) }));
          document.getElementById('pay-amount')?.focus();
          return;
        }
        record.mutate();
      }}
    >
      <FormAlert message={formError} />
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">{t('how')}</legend>
        <div className="grid grid-cols-2 gap-2">
          {PROVIDERS.map((value) => (
            <RadioOption
              key={value}
              name="provider"
              value={value}
              checked={provider === value}
              onChange={() => {
                setProvider(value);
              }}
              label={tp(value)}
              className="rounded-control border border-border px-3.5 py-3 has-[:checked]:border-text"
            />
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="pay-amount" label={t('amount')} error={amountError}>
          {(field) => (
            <Input
              {...field}
              inputMode="decimal"
              autoComplete="off"
              value={amount}
              onChange={(event) => {
                setAmount(event.target.value);
                setAmountError(undefined);
              }}
            />
          )}
        </FormField>
        <FormField id="pay-reference" label={t('reference')} optional={tc('optional')}>
          {(field) => (
            <Input
              {...field}
              autoComplete="off"
              maxLength={120}
              placeholder="BOC 88213"
              value={reference}
              onChange={(event) => {
                setReference(event.target.value);
              }}
            />
          )}
        </FormField>
      </div>
      <p className="text-sm">{t('note', { total: money(order.total), name: student })}</p>
      <DialogFooter className="mt-1">
        <Button type="button" variant="outline" disabled={record.isPending} onClick={onDone}>
          {tc('cancel')}
        </Button>
        <Button type="submit" loading={record.isPending}>
          {t('submit')}
        </Button>
      </DialogFooter>
    </form>
  );
}

/** Money that arrived outside a gateway. Recording it opens the course for the student. */
export function RecordPaymentDialog({
  order,
  onClose,
}: {
  /** The order to record for; `null` keeps the dialog closed. */
  order: BackofficeOrderDto | null;
  onClose: () => void;
}) {
  const t = useTranslations('admin.orders.record');
  const tc = useTranslations('common');
  return (
    <Dialog
      open={order !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      {order ? (
        <DialogContent closeLabel={tc('close')}>
          <DialogHeader>
            <DialogTitle>{t('title')}</DialogTitle>
            <DialogDescription>
              {t('for', { id: order.id, name: order.student.fullName })}
            </DialogDescription>
          </DialogHeader>
          <PaymentForm order={order} onDone={onClose} />
        </DialogContent>
      ) : null}
    </Dialog>
  );
}
