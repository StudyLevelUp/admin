'use client';

import { RatingStars } from '@/ui/components/rating';
import { useTranslations } from 'next-intl';
import { useFeedbackList } from '@/components/admin-queries';
import { FilterTabs } from '@/components/common/filter-tabs';
import { Pager } from '@/components/common/pager';
import { EmptyList, ListSkeleton, LoadError } from '@/components/common/query-states';
import { ROWS } from '@/components/common/section';
import { PageContainer, PageHeader } from '@/components/shell/page-header';
import { FEEDBACK_FILTERS, type FeedbackFilter } from '@/lib/filters';
import { routes } from '@/lib/routes';
import { useDates } from '@/lib/use-dates';

/** Pilot feedback from students and tutors, newest first. Read-only. */
export function FeedbackPage({ filter, page }: { filter: FeedbackFilter; page: number }) {
  const t = useTranslations('admin');
  const { day } = useDates();
  const feedback = useFeedbackList(filter, page);

  return (
    <PageContainer>
      <PageHeader title={t('feedback.title')} description={t('feedback.intro')} />
      <FilterTabs
        label={t('feedback.filterLabel')}
        pathname={routes.feedback}
        param="from"
        current={filter}
        tabs={FEEDBACK_FILTERS.map((value) => ({ value, label: t(`feedback.tabs.${value}`) }))}
      />
      {feedback.isPending ? (
        <ListSkeleton height="h-28" />
      ) : feedback.isError ? (
        <LoadError title={t('list.loadError')} onRetry={() => void feedback.refetch()} />
      ) : feedback.data.items.length === 0 ? (
        <EmptyList title={t('feedback.empty')} />
      ) : (
        <>
          <ul aria-busy={feedback.isFetching} className={ROWS}>
            {feedback.data.items.map((item) => (
              <li key={item.id} className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:gap-6">
                <div className="flex shrink-0 flex-col sm:w-36">
                  <span className="font-medium">
                    {t(`feedback.role.${item.role ?? 'unknown'}`)}
                  </span>
                  <span className="text-sm text-text-muted">{day(item.createdAt)}</span>
                </div>
                <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
                  {item.rating !== null ? (
                    <RatingStars
                      size="sm"
                      value={item.rating}
                      label={t('feedback.rating', { rating: item.rating })}
                    />
                  ) : null}
                  <p className="text-ui break-words whitespace-pre-line">{item.message}</p>
                  {item.pageContext ? (
                    <p className="text-sm break-all text-text-muted">
                      {t('feedback.page', { page: item.pageContext })}
                    </p>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
          <Pager pathname={routes.feedback} query={{ from: filter }} meta={feedback.data.meta} />
        </>
      )}
    </PageContainer>
  );
}
