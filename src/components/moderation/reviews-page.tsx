'use client';

import { unwrap, type BackofficeReviewDto } from '@/api/core';
import { useApi } from '@/api/core/react';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { Link } from '@/i18n/navigation';
import { Badge } from '@/ui/components/badge';
import { Button } from '@/ui/components/button';
import { ConfirmDialog } from '@/ui/components/confirm-dialog';
import { FieldMessage, Label, Textarea } from '@/ui/components/form-controls';
import { RatingStars } from '@/ui/components/rating';
import { toast } from '@/ui/components/toaster';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Eye, EyeOff, MessageSquareReply } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { useState } from 'react';
import { useReviewList } from '@/components/admin-queries';
import { FilterTabs } from '@/components/common/filter-tabs';
import { Pager } from '@/components/common/pager';
import { EmptyLine, ListSkeleton, LoadError } from '@/components/common/query-states';
import { PageContainer, PageHeader } from '@/components/shell/page-header';
import { REVIEW_FILTERS, type ReviewFilter } from '@/lib/filters';
import { queryKeys } from '@/lib/query-keys';
import { routes } from '@/lib/routes';

const REASON_MAX = 300;

function ReviewCard({
  review,
  onHide,
}: {
  review: BackofficeReviewDto;
  onHide: (review: BackofficeReviewDto) => void;
}) {
  const t = useTranslations('admin.reviews');
  const format = useFormatter();
  const api = useApi();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const date = (value: string) => format.dateTime(new Date(value), { dateStyle: 'medium' });
  const hidden = review.hiddenAt !== null;

  const show = useMutation({
    mutationFn: async () =>
      unwrap(
        await api.POST('/api/v1/backoffice/reviews/{reviewId}/unhide', {
          params: { path: { reviewId: Number(review.id) } },
        }),
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.reviews });
      toast.success(t('shown'));
    },
    onError: (error) => {
      toast.error(errorMessage(error));
    },
  });

  return (
    <article
      aria-label={`${review.courseTitle}: ${review.reviewerName}`}
      className="flex flex-col gap-3 rounded-card border border-border bg-surface p-5 shadow-soft"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <Link
            href={routes.course(review.courseId)}
            className="font-semibold break-words underline-offset-4 hover:underline"
          >
            {review.courseTitle}
          </Link>
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-text-muted">
            <RatingStars
              size="sm"
              value={review.rating}
              label={t('rating', { rating: review.rating })}
            />
            <span>{review.reviewerName}</span>
            <span>{date(review.createdAt)}</span>
          </span>
        </div>
        {hidden ? (
          <Button
            variant="outline"
            loading={show.isPending}
            onClick={() => {
              show.mutate();
            }}
          >
            <Eye aria-hidden="true" className="size-4" />
            {t('show')}
          </Button>
        ) : (
          <Button
            variant="outline"
            onClick={() => {
              onHide(review);
            }}
          >
            <EyeOff aria-hidden="true" className="size-4" />
            {t('hide')}
          </Button>
        )}
      </div>
      {review.comment ? (
        <p className="break-words whitespace-pre-line">{review.comment}</p>
      ) : (
        <p className="text-sm text-text-muted italic">{t('noComment')}</p>
      )}
      {review.replyBody ? (
        <div className="flex gap-2 rounded-control bg-surface-muted px-3 py-2">
          <MessageSquareReply
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-text-muted"
          />
          <div className="flex flex-col">
            <span className="text-sm font-medium">{t('tutorReply')}</span>
            <p className="text-sm break-words whitespace-pre-line">{review.replyBody}</p>
          </div>
        </div>
      ) : null}
      {hidden && review.hiddenAt ? (
        <p className="flex flex-wrap items-center gap-2 border-t border-border pt-3 text-sm">
          <Badge tone="warning">{t('hiddenOn', { date: date(review.hiddenAt) })}</Badge>
          {review.hiddenReason ? (
            <span className="text-text-muted">{t('reason', { reason: review.hiddenReason })}</span>
          ) : null}
        </p>
      ) : null}
    </article>
  );
}

/** Hiding needs a reason for the team's record. */
function HideDialog({
  review,
  onClose,
}: {
  review: BackofficeReviewDto | null;
  onClose: () => void;
}) {
  const t = useTranslations('admin.reviews');
  const tc = useTranslations('common');
  const api = useApi();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  const hide = useMutation({
    mutationFn: async (input: { id: string; reason: string }) =>
      unwrap(
        await api.POST('/api/v1/backoffice/reviews/{reviewId}/hide', {
          params: { path: { reviewId: Number(input.id) } },
          body: { reason: input.reason },
        }),
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.reviews });
      toast.success(t('hidden'));
      setReason('');
      onClose();
    },
    onError: (err) => {
      setError(errorMessage(err));
    },
  });

  return (
    <ConfirmDialog
      open={review !== null}
      onOpenChange={(open) => {
        if (!open) {
          setReason('');
          setError(null);
          onClose();
        }
      }}
      title={t('hideTitle')}
      description={t('hideText')}
      confirmLabel={t('hideConfirm')}
      cancelLabel={tc('cancel')}
      tone="danger"
      loading={hide.isPending}
      onConfirm={() => {
        const text = reason.trim();
        if (!text) {
          setError(t('reasonRequired'));
          return;
        }
        if (review) hide.mutate({ id: review.id, reason: text });
      }}
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="hide-reason">{t('reasonLabel')}</Label>
        <Textarea
          id="hide-reason"
          rows={3}
          maxLength={REASON_MAX}
          value={reason}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'hide-reason-error' : undefined}
          onChange={(event) => {
            setReason(event.target.value);
            if (error) setError(null);
          }}
        />
        {error ? (
          <FieldMessage id="hide-reason-error" tone="error">
            {error}
          </FieldMessage>
        ) : null}
      </div>
    </ConfirmDialog>
  );
}

/** Student reviews across all courses, newest first; hide or show them again. */
export function ReviewsPage({ filter, page }: { filter: ReviewFilter; page: number }) {
  const t = useTranslations('admin');
  const reviews = useReviewList(filter, page);
  const [hiding, setHiding] = useState<BackofficeReviewDto | null>(null);

  return (
    <PageContainer size="narrow">
      <PageHeader title={t('reviews.title')} description={t('reviews.intro')} />
      <FilterTabs
        label={t('reviews.filterLabel')}
        pathname={routes.reviews}
        param="show"
        current={filter}
        tabs={REVIEW_FILTERS.map((value) => ({ value, label: t(`reviews.tabs.${value}`) }))}
      />
      {reviews.isPending ? (
        <ListSkeleton height="h-36" />
      ) : reviews.isError ? (
        <LoadError title={t('list.loadError')} onRetry={() => void reviews.refetch()} />
      ) : reviews.data.items.length === 0 ? (
        <EmptyLine>{t(`reviews.empty.${filter}`)}</EmptyLine>
      ) : (
        <>
          <div aria-busy={reviews.isFetching} className="flex flex-col gap-4">
            {reviews.data.items.map((review) => (
              <ReviewCard key={review.id} review={review} onHide={setHiding} />
            ))}
          </div>
          <Pager
            pathname={routes.reviews}
            query={{ show: filter }}
            page={page}
            totalPages={reviews.data.meta.totalPages}
          />
        </>
      )}
      <HideDialog
        review={hiding}
        onClose={() => {
          setHiding(null);
        }}
      />
    </PageContainer>
  );
}
