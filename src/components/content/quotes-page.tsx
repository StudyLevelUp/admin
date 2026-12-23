'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { unwrap, type BackofficeQuoteDto } from '@/api/core';
import { useApi } from '@/api/core/react';
import { FormAlert, FormField } from '@/shared/components/form-field';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { Badge } from '@/ui/components/badge';
import { Button } from '@/ui/components/button';
import { ConfirmDialog } from '@/ui/components/confirm-dialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from '@/ui/components/dialog';
import { Checkbox, Input, Select, Textarea } from '@/ui/components/form-controls';
import { toast } from '@/ui/components/toaster';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ImageIcon, Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { useQuotes } from '@/components/admin-queries';
import { EmptyLine, ListSkeleton, LoadError } from '@/components/common/query-states';
import { PageContainer, PageHeader } from '@/components/shell/page-header';
import { queryKeys } from '@/lib/query-keys';
import { ContentRow, movedIds } from './content-row';

const TEXT_MAX = 500;
const ATTRIBUTION_MAX = 120;
const PLACEMENTS = ['BOTH', 'HOME', 'EMPTY_STATE'] as const;

type Item = BackofficeQuoteDto;
/** `null`: closed; `'new'`: adding; an item: editing it. */
type Editing = Item | 'new' | null;

function QuoteForm({ item, onDone }: { item: Item | null; onDone: () => void }) {
  const t = useTranslations('admin.quotes');
  const tv = useTranslations('admin.content');
  const tc = useTranslations('common');
  const api = useApi();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const [formError, setFormError] = useState<string | null>(null);

  const schema = z.object({
    quoteText: z
      .string()
      .trim()
      .min(2, tv('required'))
      .max(TEXT_MAX, tv('tooLong', { max: TEXT_MAX })),
    attribution: z
      .string()
      .trim()
      .max(ATTRIBUTION_MAX, tv('tooLong', { max: ATTRIBUTION_MAX })),
    placement: z.enum(PLACEMENTS),
    isActive: z.boolean(),
  });
  type Values = z.infer<typeof schema>;
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      quoteText: item?.quoteText ?? '',
      attribution: item?.attribution ?? '',
      placement: item?.placement ?? 'BOTH',
      isActive: item?.isActive ?? true,
    },
  });
  const { errors, isSubmitting } = form.formState;
  const length = useWatch({ control: form.control, name: 'quoteText' }).length;

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    const body = { ...values, attribution: values.attribution || null };
    try {
      if (item) {
        unwrap(
          await api.PATCH('/api/v1/backoffice/quotes/{quoteId}', {
            params: { path: { quoteId: item.id } },
            body,
          }),
        );
      } else {
        unwrap(await api.POST('/api/v1/backoffice/quotes', { body }));
      }
      await queryClient.invalidateQueries({ queryKey: queryKeys.quotes });
      toast.success(item ? t('saved') : t('added'));
      onDone();
    } catch (error) {
      setFormError(errorMessage(error));
    }
  });

  return (
    <form
      noValidate
      onSubmit={(event) => void onSubmit(event)}
      className="mt-4 flex flex-col gap-4"
    >
      <FormAlert message={formError} />
      <FormField
        id="quote-text"
        label={t('fields.text')}
        hint={tv('counter', { count: length, max: TEXT_MAX })}
        error={errors.quoteText?.message}
      >
        {(field) => (
          <Textarea {...field} {...form.register('quoteText')} rows={3} maxLength={TEXT_MAX} />
        )}
      </FormField>
      <FormField
        id="quote-attribution"
        label={t('fields.attribution')}
        optional={tc('optional')}
        hint={t('fields.attributionHint')}
        error={errors.attribution?.message}
      >
        {(field) => (
          <Input {...field} {...form.register('attribution')} maxLength={ATTRIBUTION_MAX} />
        )}
      </FormField>
      <FormField id="quote-placement" label={t('fields.placement')}>
        {(field) => (
          <Select {...field} {...form.register('placement')}>
            {PLACEMENTS.map((placement) => (
              <option key={placement} value={placement}>
                {t(`placement.${placement}`)}
              </option>
            ))}
          </Select>
        )}
      </FormField>
      <label className="flex items-center gap-3">
        <Checkbox {...form.register('isActive')} />
        {tv('showToStudents')}
      </label>
      <DialogFooter className="mt-2">
        <Button type="button" variant="outline" onClick={onDone}>
          {tc('cancel')}
        </Button>
        <Button type="submit" loading={isSubmitting}>
          {item ? tc('save') : t('add')}
        </Button>
      </DialogFooter>
    </form>
  );
}

/**
 * Motivational quotes (S-CAT-06): short lines students see on the home page
 * and in empty lists, such as "Nothing in progress".
 */
export function QuotesPage() {
  const t = useTranslations('admin.quotes');
  const tv = useTranslations('admin.content');
  const tc = useTranslations('common');
  const api = useApi();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const quotes = useQuotes();
  const [editing, setEditing] = useState<Editing>(null);
  const [deleting, setDeleting] = useState<Item | null>(null);

  const onError = (error: unknown) => {
    toast.error(errorMessage(error));
  };
  const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.quotes });

  const reorder = useMutation({
    mutationFn: async (ids: number[]) =>
      unwrap(
        await api.PUT('/api/v1/backoffice/quotes/order', {
          body: { orderedIds: ids.map(String) },
        }),
      ),
    onMutate: (ids) => {
      queryClient.setQueryData<Item[]>(queryKeys.quotes, (old) =>
        old ? ids.flatMap((id) => old.filter((item) => item.id === id)) : old,
      );
    },
    onSuccess: (list) => {
      queryClient.setQueryData(queryKeys.quotes, list);
    },
    onError: (error) => {
      onError(error);
      void refresh();
    },
  });

  const toggle = useMutation({
    mutationFn: async (item: Item) =>
      unwrap(
        await api.PATCH('/api/v1/backoffice/quotes/{quoteId}', {
          params: { path: { quoteId: item.id } },
          body: { isActive: !item.isActive },
        }),
      ),
    onSuccess: (item) => {
      toast.success(item.isActive ? tv('shownToast') : tv('hiddenToast'));
      void refresh();
    },
    onError,
  });

  const remove = useMutation({
    mutationFn: async (item: Item) => {
      unwrap(
        await api.DELETE('/api/v1/backoffice/quotes/{quoteId}', {
          params: { path: { quoteId: item.id } },
        }),
      );
    },
    onSuccess: () => {
      toast.success(tv('deletedToast'));
      setDeleting(null);
      void refresh();
    },
    onError,
  });

  const busy = reorder.isPending || toggle.isPending || remove.isPending;
  const add = (
    <Button
      onClick={() => {
        setEditing('new');
      }}
    >
      <Plus aria-hidden="true" className="size-4" />
      {t('add')}
    </Button>
  );

  return (
    <PageContainer size="narrow">
      <PageHeader title={t('title')} description={t('intro')} actions={add} />
      {quotes.isPending ? (
        <ListSkeleton height="h-32" />
      ) : quotes.isError ? (
        <LoadError title={t('loadError')} onRetry={() => void quotes.refetch()} />
      ) : quotes.data.length === 0 ? (
        <EmptyLine>{t('empty')}</EmptyLine>
      ) : (
        <>
          <p className="text-sm text-text-muted">{tv('orderHint')}</p>
          <ul aria-busy={busy} className="flex flex-col gap-3">
            {quotes.data.map((item, index) => (
              <ContentRow
                key={item.id}
                label={item.quoteText ?? t('imageOnly')}
                index={index}
                count={quotes.data.length}
                isActive={item.isActive}
                busy={busy}
                onMove={(to) => {
                  reorder.mutate(
                    movedIds(
                      quotes.data.map((row) => row.id),
                      index,
                      to,
                    ),
                  );
                }}
                onToggle={() => {
                  toggle.mutate(item);
                }}
                onEdit={() => {
                  setEditing(item);
                }}
                onDelete={() => {
                  setDeleting(item);
                }}
              >
                <div className="flex flex-wrap gap-2">
                  <Badge tone="primary">{t(`placement.${item.placement}`)}</Badge>
                  {item.hasImage ? (
                    <Badge>
                      <ImageIcon aria-hidden="true" className="size-3.5" />
                      {t('hasImage')}
                    </Badge>
                  ) : null}
                </div>
                <blockquote className="text-lg break-words">
                  {item.quoteText ? `“${item.quoteText}”` : t('imageOnly')}
                </blockquote>
                {item.attribution ? (
                  <p className="text-sm text-text-muted">— {item.attribution}</p>
                ) : null}
              </ContentRow>
            ))}
          </ul>
        </>
      )}

      <Dialog
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
      >
        <DialogContent closeLabel={tc('close')}>
          <DialogTitle className="pr-10">
            {editing === 'new' ? t('addTitle') : t('editTitle')}
          </DialogTitle>
          <DialogDescription className="mt-1">{tv('reachNote')}</DialogDescription>
          {editing !== null ? (
            <QuoteForm
              item={editing === 'new' ? null : editing}
              onDone={() => {
                setEditing(null);
              }}
            />
          ) : null}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        title={t('deleteTitle')}
        description={t('deleteText')}
        confirmLabel={tv('delete')}
        cancelLabel={tc('cancel')}
        loading={remove.isPending}
        onConfirm={() => {
          if (deleting) remove.mutate(deleting);
        }}
      />
    </PageContainer>
  );
}
