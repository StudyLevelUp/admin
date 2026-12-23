'use client';

import { Badge } from '@/ui/components/badge';
import { RatingStars } from '@/ui/components/rating';
import { useFormatter, useTranslations } from 'next-intl';
import { useFeedbackList } from '@/components/admin-queries';
import { FilterTabs } from '@/components/common/filter-tabs';
import { Pager } from '@/components/common/pager';
import { EmptyLine, ListSkeleton, LoadError } from '@/components/common/query-states';
import { PageContainer, PageHeader } from '@/components/shell/page-header';
import { FEEDBACK_FILTERS, type FeedbackFilter } from '@/lib/filters';
import { routes } from '@/lib/routes';

/** Pilot feedback from students and tutors, newest first. Read-only. */
export function FeedbackPage({ filter, page }: { filter: FeedbackFilter; page: number }) {
  const t = useTranslations('admin');
  const format = useFormatter();
  const feedback = useFeedbackList(filter, page);

  return (
    <PageContainer size="narrow">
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
        <EmptyLine>{t('feedback.empty')}</EmptyLine>
      ) : (
        <>
          <ul aria-busy={feedback.isFetching} className="flex flex-col gap-4">
            {feedback.data.items.map((item) => (
              <li
                key={item.id}
                className="flex flex-col gap-2.5 rounded-card border border-border bg-surface p-5 shadow-soft"
              >
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-text-muted">
                  <Badge tone={item.role === 'TUTOR' ? 'accent' : 'primary'}>
                    {t(`feedback.role.${item.role ?? 'unknown'}`)}
                  </Badge>
                  {item.rating !== null ? (
                    <RatingStars
                      size="sm"
                      value={item.rating}
                      label={t('feedback.rating', { rating: item.rating })}
                    />
                  ) : null}
                  <span>
                    {format.dateTime(new Date(item.createdAt), {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </span>
                </div>
                <p className="break-words whitespace-pre-line">{item.message}</p>
                {item.pageContext ? (
                  <p className="text-sm break-all text-text-muted">
                    {t('feedback.page', { page: item.pageContext })}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
          <Pager
            pathname={routes.feedback}
            query={{ from: filter }}
            page={page}
            totalPages={feedback.data.meta.totalPages}
          />
        </>
      )}
    </PageContainer>
  );
}
