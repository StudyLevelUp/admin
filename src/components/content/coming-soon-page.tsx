'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { unwrap, type BackofficeComingSoonDto } from '@/api/core';
import { useApi } from '@/api/core/react';
import { FormAlert, FormField } from '@/shared/components/form-field';
import { subjectName } from '@/shared/lib/format';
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
import { CalendarClock, Plus } from 'lucide-react';
import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { useComingSoon, useSubjects } from '@/components/admin-queries';
import { EmptyLine, ListSkeleton, LoadError } from '@/components/common/query-states';
import { PageContainer, PageHeader } from '@/components/shell/page-header';
import { queryKeys } from '@/lib/query-keys';
import { ContentRow, movedIds } from './content-row';

const TITLE_MAX = 150;
const DESCRIPTION_MAX = 500;

type Item = BackofficeComingSoonDto;
/** `null`: closed; `'new'`: adding; an item: editing it. */
type Editing = Item | 'new' | null;

/** "2027-02-01" -> "2027-02" for the month field, and back. */
const toMonth = (date: string | null) => (date ? date.slice(0, 7) : '');
const fromMonth = (month: string) => (month ? `${month}-01` : null);

function ItemForm({ item, onDone }: { item: Item | null; onDone: () => void }) {
  const t = useTranslations('admin.comingSoon');
  const tv = useTranslations('admin.content');
  const tc = useTranslations('common');
  const locale = useLocale();
  const api = useApi();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const subjects = useSubjects();
  const [formError, setFormError] = useState<string | null>(null);

  const schema = z.object({
    subjectId: z.string(),
    title: z
      .string()
      .trim()
      .min(2, tv('required'))
      .max(TITLE_MAX, tv('tooLong', { max: TITLE_MAX })),
    description: z
      .string()
      .trim()
      .max(DESCRIPTION_MAX, tv('tooLong', { max: DESCRIPTION_MAX })),
    month: z.string(),
    isActive: z.boolean(),
  });
  type Values = z.infer<typeof schema>;
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      subjectId: item?.subject ? String(item.subject.id) : '',
      title: item?.title ?? '',
      description: item?.description ?? '',
      month: toMonth(item?.expectedLaunch ?? null),
      isActive: item?.isActive ?? true,
    },
  });
  const { errors, isSubmitting } = form.formState;
  const descriptionLength = useWatch({ control: form.control, name: 'description' }).length;

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    const body = {
      title: values.title,
      description: values.description || null,
      subjectId: values.subjectId ? Number(values.subjectId) : null,
      expectedLaunch: fromMonth(values.month),
      isActive: values.isActive,
    };
    try {
      if (item) {
        unwrap(
          await api.PATCH('/api/v1/backoffice/coming-soon/{itemId}', {
            params: { path: { itemId: item.id } },
            body,
          }),
        );
      } else {
        unwrap(await api.POST('/api/v1/backoffice/coming-soon', { body }));
      }
      await queryClient.invalidateQueries({ queryKey: queryKeys.comingSoon });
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
      <FormField id="cs-subject" label={t('fields.subject')} optional={tc('optional')}>
        {(field) => (
          <Select {...field} {...form.register('subjectId')} disabled={subjects.isPending}>
            <option value="">{t('noSubject')}</option>
            {/* Keep the current subject listed even if it was switched off since. */}
            {item?.subject && !subjects.data?.some((s) => s.id === item.subject?.id) ? (
              <option value={String(item.subject.id)}>{subjectName(item.subject, locale)}</option>
            ) : null}
            {subjects.data?.map((subject) => (
              <option key={subject.id} value={String(subject.id)}>
                {subjectName(subject, locale)}
              </option>
            ))}
          </Select>
        )}
      </FormField>
      <FormField
        id="cs-title"
        label={t('fields.title')}
        hint={t('fields.titleHint')}
        error={errors.title?.message}
      >
        {(field) => <Input {...field} {...form.register('title')} maxLength={TITLE_MAX} />}
      </FormField>
      <FormField
        id="cs-description"
        label={t('fields.description')}
        optional={tc('optional')}
        hint={tv('counter', { count: descriptionLength, max: DESCRIPTION_MAX })}
        error={errors.description?.message}
      >
        {(field) => (
          <Textarea
            {...field}
            {...form.register('description')}
            rows={3}
            maxLength={DESCRIPTION_MAX}
          />
        )}
      </FormField>
      <FormField
        id="cs-month"
        label={t('fields.month')}
        optional={tc('optional')}
        hint={t('fields.monthHint')}
      >
        {(field) => (
          <Input {...field} {...form.register('month')} type="month" className="sm:max-w-56" />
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
 * "Coming soon" (S-CAT-05): courses and subjects the team announces to
 * students on the home page and in the catalogue before they exist.
 */
export function ComingSoonPage() {
  const t = useTranslations('admin.comingSoon');
  const tv = useTranslations('admin.content');
  const tc = useTranslations('common');
  const locale = useLocale();
  const format = useFormatter();
  const api = useApi();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const items = useComingSoon();
  const [editing, setEditing] = useState<Editing>(null);
  const [deleting, setDeleting] = useState<Item | null>(null);

  const onError = (error: unknown) => {
    toast.error(errorMessage(error));
  };
  const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.comingSoon });

  const reorder = useMutation({
    mutationFn: async (ids: number[]) =>
      unwrap(
        await api.PUT('/api/v1/backoffice/coming-soon/order', {
          body: { orderedIds: ids.map(String) },
        }),
      ),
    onMutate: (ids) => {
      // Move it at once; the server's answer replaces this.
      queryClient.setQueryData<Item[]>(queryKeys.comingSoon, (old) =>
        old ? ids.flatMap((id) => old.filter((item) => item.id === id)) : old,
      );
    },
    onSuccess: (list) => {
      queryClient.setQueryData(queryKeys.comingSoon, list);
    },
    onError: (error) => {
      onError(error);
      void refresh();
    },
  });

  const toggle = useMutation({
    mutationFn: async (item: Item) =>
      unwrap(
        await api.PATCH('/api/v1/backoffice/coming-soon/{itemId}', {
          params: { path: { itemId: item.id } },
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
        await api.DELETE('/api/v1/backoffice/coming-soon/{itemId}', {
          params: { path: { itemId: item.id } },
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
      {items.isPending ? (
        <ListSkeleton height="h-36" />
      ) : items.isError ? (
        <LoadError title={t('loadError')} onRetry={() => void items.refetch()} />
      ) : items.data.length === 0 ? (
        <EmptyLine>{t('empty')}</EmptyLine>
      ) : (
        <>
          <p className="text-sm text-text-muted">{tv('orderHint')}</p>
          <ul aria-busy={busy} className="flex flex-col gap-3">
            {items.data.map((item, index) => (
              <ContentRow
                key={item.id}
                label={item.title}
                index={index}
                count={items.data.length}
                isActive={item.isActive}
                busy={busy}
                onMove={(to) => {
                  reorder.mutate(
                    movedIds(
                      items.data.map((row) => row.id),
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
                {item.subject ? (
                  <Badge className="self-start">{subjectName(item.subject, locale)}</Badge>
                ) : null}
                <p className="font-semibold break-words">{item.title}</p>
                {item.description ? (
                  <p className="text-sm break-words text-text-muted">{item.description}</p>
                ) : null}
                {item.expectedLaunch ? (
                  <p className="flex items-center gap-1.5 text-sm text-text-muted">
                    <CalendarClock aria-hidden="true" className="size-4" />
                    {t('expected', {
                      month: format.dateTime(new Date(`${item.expectedLaunch}T00:00:00Z`), {
                        month: 'long',
                        year: 'numeric',
                        timeZone: 'UTC',
                      }),
                    })}
                  </p>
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
            <ItemForm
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
        description={t('deleteText', { title: deleting?.title ?? '' })}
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
