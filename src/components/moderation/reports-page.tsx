'use client';

import { unwrap, type BackofficeReportDto } from '@/api/core';
import { useApi } from '@/api/core/react';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { Link } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { toast } from '@/ui/components/toaster';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { DropdownMenuItem } from '@/ui/components/dropdown-menu';
import { useReportList, useWaitingCounts } from '@/components/admin-queries';
import { FilterTabs } from '@/components/common/filter-tabs';
import { Pager } from '@/components/common/pager';
import { EmptyList, ListSkeleton, LoadError } from '@/components/common/query-states';
import { RowMenu } from '@/components/common/row-menu';
import { ROWS, TEXT_LINK } from '@/components/common/section';
import { ReportStatus } from '@/components/common/status';
import { PageContainer, PageHeader } from '@/components/shell/page-header';
import { REPORT_FILTERS, type ReportFilter } from '@/lib/filters';
import { queryKeys } from '@/lib/query-keys';
import { routes } from '@/lib/routes';
import { useDates } from '@/lib/use-dates';

type Status = BackofficeReportDto['status'];

/** The buttons for each status, the main one last. */
const NEXT: Record<Status, Status[]> = {
  OPEN: ['DISMISSED', 'IN_REVIEW'],
  IN_REVIEW: ['DISMISSED', 'RESOLVED'],
  RESOLVED: ['OPEN'],
  DISMISSED: ['OPEN'],
};
/** The less usual step, in the row's menu. */
const MORE: Partial<Record<Status, Status>> = { OPEN: 'RESOLVED', IN_REVIEW: 'OPEN' };

function ReportCard({ report }: { report: BackofficeReportDto }) {
  const t = useTranslations('admin.reports');
  const tr = useTranslations('reports');
  const { day } = useDates();
  const api = useApi();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();

  const change = useMutation({
    mutationFn: async (status: Status) =>
      unwrap(
        await api.PATCH('/api/v1/backoffice/reports/{reportId}', {
          params: { path: { reportId: Number(report.id) } },
          body: { status },
        }),
      ),
    onSuccess: (next) => {
      // The report may leave this filter, and the open count changes.
      void queryClient.invalidateQueries({ queryKey: queryKeys.reports });
      toast.success(t('changed', { status: tr(`status.${next.status}`) }));
    },
    onError: (error) => {
      toast.error(errorMessage(error));
    },
  });

  const more = MORE[report.status];
  return (
    <article
      aria-label={`${report.course.title}: ${report.target.label}`}
      className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6"
    >
      <div className="flex min-w-0 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          <span className="font-medium">{tr(`category.${report.category}`)}</span>
          <ReportStatus status={report.status} />
        </div>
        <p className="text-ui break-words whitespace-pre-line">{report.description}</p>
        <p className="text-sm break-words text-text-muted">
          <Link href={routes.course(report.course.id)} className={TEXT_LINK}>
            {report.course.title}
          </Link>
          ,{' '}
          {report.target.type === 'LESSON'
            ? report.target.label
            : `${tr(`target.${report.target.type}`)}: ${report.target.label}`}
          , {day(report.createdAt)}
          {report.resolvedAt ? `. ${t('closedOn', { date: day(report.resolvedAt) })}` : null}
        </p>
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">
        {NEXT[report.status].map((status) => (
          <Button
            key={status}
            variant={status === 'RESOLVED' || status === 'IN_REVIEW' ? 'primary' : 'outline'}
            loading={change.isPending && change.variables === status}
            disabled={change.isPending}
            onClick={() => {
              change.mutate(status);
            }}
          >
            {t(`actions.${status}`)}
          </Button>
        ))}
        {more ? (
          <RowMenu label={t('more')} disabled={change.isPending}>
            <DropdownMenuItem
              onSelect={() => {
                change.mutate(more);
              }}
            >
              {more === 'RESOLVED' ? (
                <Check aria-hidden="true" />
              ) : (
                <RotateCcw aria-hidden="true" />
              )}
              {t(`actions.${more}`)}
            </DropdownMenuItem>
          </RowMenu>
        ) : null}
      </div>
    </article>
  );
}

/** Problem reports across all courses, newest first; move each through its statuses. */
export function ReportsPage({ filter, page }: { filter: ReportFilter; page: number }) {
  const t = useTranslations('admin');
  const reports = useReportList(filter, page);
  const open = useWaitingCounts().reports.count;

  return (
    <PageContainer>
      <PageHeader title={t('reports.title')} description={t('reports.intro')} />
      <FilterTabs
        label={t('reports.filterLabel')}
        pathname={routes.reports}
        param="status"
        current={filter}
        tabs={REPORT_FILTERS.map((value) => ({
          value,
          label: t(`reports.tabs.${value}`),
          count: value === 'OPEN' ? open : undefined,
        }))}
      />
      {reports.isPending ? (
        <ListSkeleton height="h-40" />
      ) : reports.isError ? (
        <LoadError title={t('list.loadError')} onRetry={() => void reports.refetch()} />
      ) : reports.data.items.length === 0 ? (
        <EmptyList title={t(`reports.empty.${filter}`)} />
      ) : (
        <>
          <div aria-busy={reports.isFetching} className={ROWS}>
            {reports.data.items.map((report) => (
              <ReportCard key={report.id} report={report} />
            ))}
          </div>
          <Pager pathname={routes.reports} query={{ status: filter }} meta={reports.data.meta} />
        </>
      )}
    </PageContainer>
  );
}
