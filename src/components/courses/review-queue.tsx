'use client';

import { Link } from '@/i18n/navigation';
import { Badge } from '@/ui/components/badge';
import { EmptyState } from '@/ui/components/states';
import { ChevronRight, TriangleAlert } from 'lucide-react';
import { useFormatter, useNow, useTranslations } from 'next-intl';
import { useSubmissions } from '@/components/admin-queries';
import { Pager } from '@/components/common/pager';
import { ListSkeleton, LoadError } from '@/components/common/query-states';
import { PageContainer, PageHeader } from '@/components/shell/page-header';
import { routes } from '@/lib/routes';

/** Courses waiting for a decision, oldest first (the API's order). */
export function ReviewQueue({ page }: { page: number }) {
  const t = useTranslations('admin');
  const format = useFormatter();
  // Tick each minute so "2 hours ago" stays true while the queue is open.
  const now = useNow({ updateInterval: 60_000 });
  const submissions = useSubmissions(page);

  return (
    <PageContainer>
      <PageHeader title={t('queue.title')} description={t('queue.intro')} />
      {submissions.isPending ? (
        <ListSkeleton />
      ) : submissions.isError ? (
        <LoadError title={t('list.loadError')} onRetry={() => void submissions.refetch()} />
      ) : submissions.data.items.length === 0 ? (
        <EmptyState title={t('queue.emptyTitle')} description={t('queue.emptyText')} />
      ) : (
        <>
          <ul
            aria-busy={submissions.isFetching}
            className="flex flex-col divide-y divide-border overflow-hidden rounded-card border border-border bg-surface shadow-soft"
          >
            {submissions.data.items.map((item) => {
              const submitted = new Date(item.submittedAt);
              return (
                <li key={item.submissionId}>
                  <Link
                    href={routes.course(item.courseId)}
                    aria-label={t('queue.review', { title: item.title })}
                    className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-surface-muted/60"
                  >
                    <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold break-words">{item.title}</span>
                        <Badge tone={item.wasPublished ? 'primary' : 'neutral'}>
                          {item.wasPublished ? t('queue.update') : t('queue.newCourse')}
                        </Badge>
                      </span>
                      <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-text-muted">
                        <span>{t('review.by', { name: item.tutorDisplayName })}</span>
                        <span>
                          {t('dashboard.waitingSince', {
                            date: format.dateTime(submitted, { dateStyle: 'medium' }),
                          })}{' '}
                          ({format.relativeTime(submitted, now)})
                        </span>
                        {item.tutorApprovalStatus !== 'APPROVED' ? (
                          <span className="inline-flex items-center gap-1 font-medium text-warning">
                            <TriangleAlert aria-hidden="true" className="size-4" />
                            {t('queue.tutorNotApproved')}
                          </span>
                        ) : null}
                      </span>
                    </span>
                    <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-text-muted" />
                  </Link>
                </li>
              );
            })}
          </ul>
          <Pager
            pathname={routes.courses}
            query={{}}
            page={page}
            totalPages={submissions.data.meta.totalPages}
          />
        </>
      )}
    </PageContainer>
  );
}
