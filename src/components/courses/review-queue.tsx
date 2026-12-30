'use client';

import { Link } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { TriangleAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useSubmissions } from '@/components/admin-queries';
import { Pager } from '@/components/common/pager';
import { EmptyList, ListSkeleton, LoadError } from '@/components/common/query-states';
import { ROWS } from '@/components/common/section';
import { PageContainer, PageHeader } from '@/components/shell/page-header';
import { routes } from '@/lib/routes';
import { useDates } from '@/lib/use-dates';

/** Courses waiting for a decision, oldest first (the API's order). */
export function ReviewQueue({ page }: { page: number }) {
  const t = useTranslations('admin');
  const { day, waited } = useDates();
  const submissions = useSubmissions(page);

  return (
    <PageContainer>
      <PageHeader title={t('queue.title')} description={t('queue.intro')} />
      {submissions.isPending ? (
        <ListSkeleton />
      ) : submissions.isError ? (
        <LoadError title={t('list.loadError')} onRetry={() => void submissions.refetch()} />
      ) : submissions.data.items.length === 0 ? (
        <EmptyList title={t('queue.emptyTitle')} text={t('queue.emptyText')} />
      ) : (
        <>
          <ul aria-busy={submissions.isFetching} className={ROWS}>
            {submissions.data.items.map((item, index) => (
              <li
                key={item.submissionId}
                className="flex flex-col gap-x-6 gap-y-3 px-5 py-4 md:flex-row md:items-center"
              >
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="font-medium break-words">{item.title}</span>
                  <span className="text-sm text-text-muted">{item.tutorDisplayName}</span>
                  {item.tutorApprovalStatus !== 'APPROVED' ? (
                    <span className="inline-flex items-center gap-1.5 text-sm text-warning">
                      <TriangleAlert aria-hidden="true" className="size-4 shrink-0" />
                      {t('queue.tutorNotApproved')}
                    </span>
                  ) : null}
                </div>
                <span className="text-sm md:w-48">
                  {item.wasPublished ? t('queue.update') : t('queue.newCourse')}
                </span>
                <div className="flex items-center justify-between gap-6">
                  <span className="flex flex-col md:w-36">
                    <span className="font-medium">{waited(item.submittedAt)}</span>
                    <span className="text-sm text-text-muted">
                      {t('queue.sent', { date: day(item.submittedAt) })}
                    </span>
                  </span>
                  {/* The oldest one first: it is the yellow button of the page. */}
                  <Button asChild variant={index === 0 && page === 1 ? 'highlight' : 'outline'}>
                    <Link
                      href={routes.course(item.courseId)}
                      aria-label={t('queue.review', { title: item.title })}
                    >
                      {t('queue.reviewShort')}
                    </Link>
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          <Pager pathname={routes.courses} query={{}} meta={submissions.data.meta} />
        </>
      )}
    </PageContainer>
  );
}
