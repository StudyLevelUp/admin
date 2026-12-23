'use client';

import { unwrap, type BackofficeReportDto } from '@/api/core';
import { useApi } from '@/api/core/react';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { Link } from '@/i18n/navigation';
import { Badge } from '@/ui/components/badge';
import { Button } from '@/ui/components/button';
import { toast } from '@/ui/components/toaster';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { FileQuestion, ListChecks, PlayCircle } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { useReportList } from '@/components/admin-queries';
import { FilterTabs } from '@/components/common/filter-tabs';
import { Pager } from '@/components/common/pager';
import { EmptyLine, ListSkeleton, LoadError } from '@/components/common/query-states';
import { ReportStatusBadge } from '@/components/common/status-badges';
import { PageContainer, PageHeader } from '@/components/shell/page-header';
import { REPORT_FILTERS, type ReportFilter } from '@/lib/filters';
import { queryKeys } from '@/lib/query-keys';
import { routes } from '@/lib/routes';

type Status = BackofficeReportDto['status'];

const TARGET_ICON = {
  LESSON: PlayCircle,
  QUIZ_QUESTION: ListChecks,
  PAST_PAPER_QUESTION: FileQuestion,
} as const;

/** The next steps from each status: work through it, close it, or reopen it. */
const NEXT: Record<Status, Status[]> = {
  OPEN: ['IN_REVIEW', 'RESOLVED', 'DISMISSED'],
  IN_REVIEW: ['RESOLVED', 'DISMISSED', 'OPEN'],
  RESOLVED: ['OPEN'],
  DISMISSED: ['OPEN'],
};

function ReportCard({ report }: { report: BackofficeReportDto }) {
  const t = useTranslations('admin.reports');
  const tr = useTranslations('reports');
  const format = useFormatter();
  const api = useApi();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const Icon = TARGET_ICON[report.target.type];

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

  return (
    <article
      aria-label={`${report.course.title}: ${report.target.label}`}
      className="flex flex-col gap-3 rounded-card border border-border bg-surface p-5 shadow-soft"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 gap-3">
          <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" />
          <div className="flex min-w-0 flex-col gap-0.5">
            <Link
              href={routes.course(report.course.id)}
              className="text-sm text-text-muted underline-offset-4 hover:text-text hover:underline"
            >
              {report.course.title}
            </Link>
            <span className="font-semibold break-words">
              {tr(`target.${report.target.type}`)}: {report.target.label}
            </span>
          </div>
        </div>
        <ReportStatusBadge status={report.status} />
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm text-text-muted">
        <Badge>{tr(`category.${report.category}`)}</Badge>
        <span>{format.dateTime(new Date(report.createdAt), { dateStyle: 'medium' })}</span>
        {report.resolvedAt ? (
          <span>
            ·{' '}
            {t('closedOn', {
              date: format.dateTime(new Date(report.resolvedAt), { dateStyle: 'medium' }),
            })}
          </span>
        ) : null}
      </div>
      <p className="break-words whitespace-pre-line">{report.description}</p>
      <div className="flex flex-wrap gap-2 border-t border-border pt-3">
        {NEXT[report.status].map((status) => (
          <Button
            key={status}
            variant={status === 'RESOLVED' ? 'primary' : 'outline'}
            loading={change.isPending && change.variables === status}
            disabled={change.isPending}
            onClick={() => {
              change.mutate(status);
            }}
          >
            {t(`actions.${status}`)}
          </Button>
        ))}
      </div>
    </article>
  );
}

/** Problem reports across all courses, newest first; move each through its statuses. */
export function ReportsPage({ filter, page }: { filter: ReportFilter; page: number }) {
  const t = useTranslations('admin');
  const reports = useReportList(filter, page);

  return (
    <PageContainer size="narrow">
      <PageHeader title={t('reports.title')} description={t('reports.intro')} />
      <FilterTabs
        label={t('reports.filterLabel')}
        pathname={routes.reports}
        param="status"
        current={filter}
        tabs={REPORT_FILTERS.map((value) => ({ value, label: t(`reports.tabs.${value}`) }))}
      />
      {reports.isPending ? (
        <ListSkeleton height="h-40" />
      ) : reports.isError ? (
        <LoadError title={t('list.loadError')} onRetry={() => void reports.refetch()} />
      ) : reports.data.items.length === 0 ? (
        <EmptyLine>{t(`reports.empty.${filter}`)}</EmptyLine>
      ) : (
        <>
          <div aria-busy={reports.isFetching} className="flex flex-col gap-4">
            {reports.data.items.map((report) => (
              <ReportCard key={report.id} report={report} />
            ))}
          </div>
          <Pager
            pathname={routes.reports}
            query={{ status: filter }}
            page={page}
            totalPages={reports.data.meta.totalPages}
          />
        </>
      )}
    </PageContainer>
  );
}
