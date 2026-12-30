'use client';

import { unwrap, type BackofficeReviewDto } from '@/api/core';
import { useApi } from '@/api/core/react';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { Link } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { ConfirmDialog } from '@/ui/components/confirm-dialog';
import { FieldMessage, Label, Textarea } from '@/ui/components/form-controls';
import { RatingStars } from '@/ui/components/rating';
import { toast } from '@/ui/components/toaster';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useReviewList } from '@/components/admin-queries';
import { FilterTabs } from '@/components/common/filter-tabs';
import { Pager } from '@/components/common/pager';
import { EmptyList, ListSkeleton, LoadError } from '@/components/common/query-states';
import { ROWS } from '@/components/common/section';
import { PageContainer, PageHeader } from '@/components/shell/page-header';
import { REVIEW_FILTERS, type ReviewFilter } from '@/lib/filters';
import { queryKeys } from '@/lib/query-keys';
import { routes } from '@/lib/routes';
import { useDates } from '@/lib/use-dates';

const REASON_MAX = 300;

function ReviewCard({
  review,
  onHide,
}: {
  review: BackofficeReviewDto;
  onHide: (review: BackofficeReviewDto) => void;
}) {
  const t = useTranslations('admin.reviews');
  const { day } = useDates();
  const api = useApi();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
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
      className="flex items-start justify-between gap-4 px-5 py-4"
    >
      <div className="flex min-w-0 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <RatingStars
            size="sm"
            value={review.rating}
            label={t('rating', { rating: review.rating })}
          />
          <span className="font-medium">{review.reviewerName}</span>
          <span className="text-text-muted">
            <Link
              href={routes.course(review.courseId)}
              className="underline-offset-4 hover:text-text hover:underline"
            >
              {review.courseTitle}
            </Link>
            , {day(review.createdAt)}
          </span>
        </div>
        {review.comment ? (
          <p className="text-ui break-words whitespace-pre-line">{review.comment}</p>
        ) : (
          <p className="text-ui text-text-muted">{t('noComment')}</p>
        )}
        {review.replyBody ? (
          <p className="border-l-2 border-border-strong pl-3 text-sm break-words whitespace-pre-line">
            <span className="font-medium">{t('tutorReply')}:</span> {review.replyBody}
          </p>
        ) : null}
        {review.hiddenAt ? (
          <p className="text-sm break-words text-text-muted">
            {t('hiddenOn', { date: day(review.hiddenAt) })}.{' '}
            {review.hiddenReason ? t('reason', { reason: review.hiddenReason }) : null}
          </p>
        ) : null}
      </div>
      {hidden ? (
        <Button
          variant="outline"
          loading={show.isPending}
          onClick={() => {
            show.mutate();
          }}
        >
          {t('show')}
        </Button>
      ) : (
        <Button
          variant="outline"
          onClick={() => {
            onHide(review);
          }}
        >
          {t('hide')}
        </Button>
      )}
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
      tone="primary"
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
      <div className="mt-4 flex flex-col gap-1.5">
        <Label htmlFor="hide-reason">{t('reasonLabel')}</Label>
        <Textarea
          id="hide-reason"
          rows={3}
          placeholder={t('reasonExample')}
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
        <FieldMessage>{t('reasonHint')}</FieldMessage>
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
    <PageContainer>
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
        <EmptyList title={t(`reviews.empty.${filter}`)} />
      ) : (
        <>
          <div aria-busy={reviews.isFetching} className={ROWS}>
            {reviews.data.items.map((review) => (
              <ReviewCard key={review.id} review={review} onHide={setHiding} />
            ))}
          </div>
          <Pager pathname={routes.reviews} query={{ show: filter }} meta={reviews.data.meta} />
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
